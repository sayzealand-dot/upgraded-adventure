import asyncio
import logging
import re
import uuid
from collections import Counter
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

logger = logging.getLogger("safetrack-ai")

try:
    import spacy
    HAS_SPACY = True
except ImportError:
    HAS_SPACY = False

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
    HAS_SKLEARN = True
except ImportError:
    HAS_SKLEARN = False

try:
    import nltk
    from nltk.corpus import stopwords
    from nltk.tokenize import sent_tokenize, word_tokenize
    NLTK_AVAILABLE = True
except ImportError:
    NLTK_AVAILABLE = False

try:
    from textblob import TextBlob
    HAS_TEXTBLOB = True
except ImportError:
    HAS_TEXTBLOB = False

NLTK_DOWNLOADED = False


def _ensure_nltk():
    global NLTK_DOWNLOADED
    if NLTK_AVAILABLE and not NLTK_DOWNLOADED:
        try:
            nltk.data.find("tokenizers/punkt")
        except LookupError:
            nltk.download("punkt", quiet=True)
        try:
            nltk.data.find("corpora/stopwords")
        except LookupError:
            nltk.download("stopwords", quiet=True)
        NLTK_DOWNLOADED = True


THREAT_CATEGORIES = {
    "TERRORIST_ATTACK": {"base_score": 90, "keywords": ["bomb", "explos", "terror", "attack", "jihad", "isis", "al-qaeda", "ied", "suicide"]},
    "KIDNAPPING": {"base_score": 85, "keywords": ["kidnap", "hostage", "abduct", "ransom", "captive"]},
    "ARMED_ASSAULT": {"base_score": 80, "keywords": ["shooting", "gun", "armed", "assault", "weapon", "rifle", "pistol", "firearm"]},
    "CYBER_ATTACK": {"base_score": 75, "keywords": ["cyber", "hack", "breach", "malware", "ransomware", "phishing", "ddos", "data leak"]},
    "SECURITY_BREACH": {"base_score": 70, "keywords": ["breach", "intrusion", "unauthorized", "trespass", "infiltrat"]},
    "NATURAL_DISASTER": {"base_score": 65, "keywords": ["earthquake", "flood", "hurricane", "tsunami", "wildfire", "tornado", "natural disaster"]},
    "PROTEST": {"base_score": 50, "keywords": ["protest", "riot", "demonstration", "rally", "civil unrest", "protesters"]},
    "ACCIDENT": {"base_score": 40, "keywords": ["accident", "crash", "collision", "derail", "explosion"]},
    "FRAUD": {"base_score": 35, "keywords": ["fraud", "scam", "embezzle", "forgery", "counterfeit"]},
    "SUSPICIOUS_ACTIVITY": {"base_score": 30, "keywords": ["suspicious", "unusual", "unidentified", "unknown"]},
    "GENERIC": {"base_score": 20, "keywords": []},
}

SENTIMENT_KEYWORDS = {
    "fear": ["fear", "afraid", "terrified", "scared", "panic", "alarming", "threat", "dangerous", "horror"],
    "anger": ["angry", "outrage", "furious", "hostile", "rage", "violent", "attack", "destroy"],
    "negative": ["death", "injury", "casualty", "victim", "tragic", "terrible", "worst", "severe"],
    "positive": ["safe", "rescue", "secure", "protected", "successful", "contained", "stable", "peaceful"],
    "neutral": [],
}

GEO_PATTERNS = [
    re.compile(r"(?:lat|latitude)\s*[:=]\s*([+-]?\d+\.?\d*)", re.IGNORECASE),
    re.compile(r"(?:lng|lon|longitude)\s*[:=]\s*([+-]?\d+\.?\d*)", re.IGNORECASE),
    re.compile(r"([+-]?\d{1,2}\.\d+)\s*[,;]\s*([+-]?\d{1,3}\.\d+)"),
    re.compile(r"(\d{1,2}°\s*\d{1,2}['′]\s*\d{1,2}[.°]?\d*[\s]*[NS])\s*[,;]\s*(\d{1,3}°\s*\d{1,2}['′]\s*\d{1,2}[.°]?\d*[\s]*[EW])"),
]

DATE_PATTERNS = [
    re.compile(r"\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b"),
    re.compile(r"\b(\d{1,2})[-/](\d{1,2})[-/](\d{4})\b"),
    re.compile(r"\b(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(\d{4})\b", re.IGNORECASE),
    re.compile(r"\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(\d{1,2}),?\s*(\d{4})\b", re.IGNORECASE),
]

MONTH_MAP = {
    "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
    "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
}

REGEX_ENTITY_PATTERNS = {
    "PERSON": [
        re.compile(r"(?:Mr|Mrs|Ms|Dr|Prof)\.\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)"),
        re.compile(r"([A-Z][a-z]+(?:\s+[A-Z][a-z]+){2,})"),
        re.compile(r"([A-Z][a-z]+(?:\s+[A-Z]\.)+)"),
    ],
    "ORG": [
        re.compile(r"(?:the\s+)?([A-Z][a-z]*(?:\s+[A-Z][a-z]*){1,5})\s+(?:Inc|Corp|LLC|Ltd|Group|Organization|Authority|Agency|Bureau|Force|Party|Front|Army|Group)"),
        re.compile(r"([A-Z]{2,}(?:\s+[A-Z]{2,})*)"),
    ],
    "GPE": [
        re.compile(r"(?:in|at|near|from|to)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})"),
        re.compile(r"\b(?:the\s+)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(?:City|Town|Village|State|Province|County|Region|Country)\b"),
    ],
    "DATE": [
        re.compile(r"\b(?:today|yesterday|tomorrow|last\s+\w+|next\s+\w+|this\s+\w+|tonight|now)\b", re.IGNORECASE),
        re.compile(r"\b\d{1,2}[-/]\d{1,2}[-/]\d{2,4}\b"),
        re.compile(r"\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b", re.IGNORECASE),
    ],
    "EVENT": [
        re.compile(r"(?:the\s+)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+){2,})\s+(?:Attack|Bombing|Massacre|Incident|Operation|Summit|Conference|Convention|Festival)"),
    ],
    "LOC": [
        re.compile(r"(?:the\s+)?([A-Z][a-z]*(?:\s+[A-Z][a-z]*){1,3})\s+(?:Street|Avenue|Road|Boulevard|Building|Airport|Port|Station|Bridge|Tunnel|Square|Park)"),
    ],
}


class AnalysisService:

    def __init__(self):
        self._spacy_model = None
        _ensure_nltk()

    # ------------------------------------------------------------------
    # Public API (async — used by app.py routes)
    # ------------------------------------------------------------------

    async def analyze(self, data: dict) -> dict:
        incident_id = data.get("incident_id", str(uuid.uuid4()))
        title = data.get("title", "")
        description = data.get("description", "")
        full_text = f"{title}. {description}".strip()
        category = data.get("category")

        entities_task = self.extract_entities(full_text)
        classification_task = self.classify_text(full_text, [category] if category else None)
        summary_task = self.summarize(full_text)
        sentiment_task = asyncio.to_thread(self._detect_sentiment, full_text)
        geo_task = asyncio.to_thread(self._extract_geolocation, full_text)
        timeline_task = asyncio.to_thread(self._build_timeline, full_text)

        entities = await entities_task
        classification = await classification_task
        summary = await summary_task
        sentiment = await sentiment_task
        geolocation = await geo_task
        timeline = await timeline_task

        category_name = classification.get("category", "GENERIC")
        threat_score = await asyncio.to_thread(self._calculate_threat_score, full_text, category_name, sentiment)
        confidence_score = await asyncio.to_thread(self._calculate_confidence, classification, entities)

        recommendations = await asyncio.to_thread(self._generate_recommendations, category_name, threat_score, sentiment)

        duplicates = []
        related_incidents = []

        if "existing_incidents" in data:
            duplicates = await self.detect_duplicates(data, data["existing_incidents"])

        return {
            "analysis_id": str(uuid.uuid4()),
            "incident_id": incident_id,
            "summary": summary,
            "entities": entities,
            "threat_score": round(threat_score, 1),
            "confidence_score": round(confidence_score, 1),
            "classification": classification.get("category"),
            "sentiment": sentiment,
            "geolocation": geolocation,
            "timeline": timeline,
            "duplicates": [d["incident_id"] for d in duplicates],
            "related_incidents": related_incidents,
            "recommendations": recommendations,
            "processed_at": datetime.utcnow().isoformat(),
        }

    async def extract_entities(self, text: str) -> list:
        return await asyncio.to_thread(self._extract_entities_sync, text)

    async def classify_text(self, text: str, categories: list = None) -> dict:
        return await asyncio.to_thread(self._classify_text_sync, text, categories)

    async def summarize(self, text: str, max_length: int = 200) -> str:
        return await asyncio.to_thread(self._summarize_sync, text, max_length)

    async def detect_duplicates(self, incident: dict, existing: list) -> list:
        return await asyncio.to_thread(self._detect_duplicates_sync, incident, existing)

    # ------------------------------------------------------------------
    # Entity extraction
    # ------------------------------------------------------------------

    def _extract_entities_sync(self, text: str) -> list:
        entities = []
        seen_texts = set()

        if HAS_SPACY:
            try:
                entities = self._spacy_extract(text)
                if entities:
                    return entities
            except Exception as e:
                logger.warning(f"spaCy NER failed, falling back to regex: {e}")

        return self._regex_extract(text)

    def _spacy_extract(self, text: str) -> list:
        if self._spacy_model is None:
            try:
                self._spacy_model = spacy.load("en_core_web_sm")
            except OSError:
                logger.warning("spaCy model not found, downloading...")
                spacy.cli.download("en_core_web_sm")
                self._spacy_model = spacy.load("en_core_web_sm")

        doc = self._spacy_model(text)
        results = []
        seen = set()

        for ent in doc.ents:
            if ent.label_ in ("PERSON", "ORG", "GPE", "DATE", "EVENT", "LOC", "NORP", "FAC", "LAW", "PRODUCT"):
                normalized = ent.text.strip()
                if normalized.lower() in seen:
                    continue
                seen.add(normalized.lower())

                mapped_label = ent.label_
                if mapped_label == "NORP":
                    mapped_label = "GPE"
                elif mapped_label in ("FAC", "LAW", "PRODUCT"):
                    mapped_label = "ORG"

                results.append({
                    "type": mapped_label,
                    "text": normalized,
                    "confidence": round(ent.ents[0]._score if hasattr(ent.ents[0], "_score") else 0.85, 2)
                    if hasattr(ent, "ents") and ent.ents else 0.85,
                })

        return results

    def _regex_extract(self, text: str) -> list:
        results = []
        seen = set()
        lower_text = text.lower()

        for entity_type, patterns in REGEX_ENTITY_PATTERNS.items():
            for pattern in patterns:
                for match in pattern.finditer(text):
                    groups = match.groups()
                    entity_text = None
                    for g in groups:
                        if g:
                            entity_text = g.strip()
                            break
                    if not entity_text:
                        entity_text = match.group(0).strip()
                    normalized = entity_text.strip()
                    if normalized.lower() in seen:
                        continue

                    if entity_type == "PERSON" and len(normalized.split()) < 2:
                        continue

                    seen.add(normalized.lower())
                    results.append({
                        "type": entity_type,
                        "text": normalized,
                        "confidence": round(0.6 + (len(normalized) / 50), 2),
                    })

        return results

    # ------------------------------------------------------------------
    # Classification
    # ------------------------------------------------------------------

    def _classify_text_sync(self, text: str, categories: list = None) -> dict:
        if categories:
            best_category = categories[0] if categories else "GENERIC"
        else:
            best_category = "GENERIC"

        lower_text = text.lower()
        category_scores = {}

        for cat_name, cat_info in THREAT_CATEGORIES.items():
            score = 0
            for kw in cat_info["keywords"]:
                count = lower_text.count(kw)
                if count > 0:
                    score += count * 10
            if score > 0:
                category_scores[cat_name] = score

        if category_scores:
            best_category = max(category_scores, key=category_scores.get)

        matched_keywords = []
        for kw in THREAT_CATEGORIES.get(best_category, {}).get("keywords", []):
            if kw in lower_text:
                matched_keywords.append(kw)

        confidence = 0.5
        if matched_keywords:
            coverage = sum(len(kw) for kw in matched_keywords) / max(len(text), 1)
            confidence = min(0.95, 0.5 + coverage)

        return {
            "category": best_category,
            "confidence": round(confidence, 2),
            "subcategories": matched_keywords,
        }

    # ------------------------------------------------------------------
    # Summarization
    # ------------------------------------------------------------------

    def _summarize_sync(self, text: str, max_length: int = 200) -> str:
        if not text:
            return ""

        if NLTK_AVAILABLE:
            try:
                _ensure_nltk()
                sentences = sent_tokenize(text)
            except Exception:
                sentences = text.split(". ")
        else:
            sentences = text.split(". ")

        sentences = [s.strip() for s in sentences if s.strip()]

        if not sentences:
            return text[:max_length]

        if len(text) <= max_length:
            return text

        word_scores = self._score_words(text)
        sentence_scores = []

        for i, sent in enumerate(sentences):
            words = sent.lower().split()
            score = sum(word_scores.get(w.strip(".,!?;:"), 0) for w in words)
            position_bonus = 1.5 if i == 0 else (1.2 if i <= 2 else 1.0)
            length_penalty = min(1.0, len(sent.split()) / 20)
            sentence_scores.append((i, sent, score * position_bonus * length_penalty))

        sentence_scores.sort(key=lambda x: x[2], reverse=True)
        sentence_scores.sort(key=lambda x: x[0])

        summary_sentences = []
        current_length = 0

        for _, sent, _ in sentence_scores:
            sent_len = len(sent)
            if current_length + sent_len <= max_length:
                summary_sentences.append(sent)
                current_length += sent_len
            if current_length >= max_length:
                break

        if not summary_sentences:
            return text[:max_length]

        return ". ".join(summary_sentences) + ("." if not summary_sentences[-1].endswith(".") else "")

    @staticmethod
    def _score_words(text: str) -> Dict[str, float]:
        lower = text.lower()
        words = re.findall(r"\b[a-z]{3,}\b", lower)
        word_freq = Counter(words)
        max_freq = max(word_freq.values()) if word_freq else 1

        stop_words = set()
        if NLTK_AVAILABLE:
            try:
                _ensure_nltk()
                stop_words = set(stopwords.words("english"))
            except Exception:
                pass

        scores = {}
        for word, freq in word_freq.items():
            if word in stop_words:
                continue
            scores[word] = freq / max_freq

        return scores

    # ------------------------------------------------------------------
    # Duplicate detection
    # ------------------------------------------------------------------

    def _detect_duplicates_sync(self, incident: dict, existing: list) -> list:
        incident_text = f"{incident.get('title', '')} {incident.get('description', '')}"
        duplicates = []

        if HAS_SKLEARN and existing:
            existing_texts = []
            existing_ids = []
            for item in existing:
                existing_texts.append(f"{item.get('title', '')} {item.get('description', '')}")
                existing_ids.append(item.get("incident_id", ""))

            all_texts = [incident_text] + existing_texts
            try:
                vectorizer = TfidfVectorizer(stop_words="english").fit_transform(all_texts)
                vectors = vectorizer.toarray()
                sims = cosine_similarity([vectors[0]], vectors[1:])[0]
            except Exception:
                sims = [self._word_overlap_similarity(incident_text, et) for et in existing_texts]

            for idx, sim in enumerate(sims):
                if sim >= 0.3:
                    duplicates.append({
                        "incident_id": existing_ids[idx],
                        "similarity_score": round(float(sim), 3),
                    })

            duplicates.sort(key=lambda x: x["similarity_score"], reverse=True)

        elif existing:
            for item in existing:
                other_text = f"{item.get('title', '')} {item.get('description', '')}"
                sim = self._word_overlap_similarity(incident_text, other_text)
                if sim >= 0.3:
                    duplicates.append({
                        "incident_id": item.get("incident_id", ""),
                        "similarity_score": round(sim, 3),
                    })

        return duplicates

    @staticmethod
    def _word_overlap_similarity(text1: str, text2: str) -> float:
        words1 = set(re.findall(r"\b\w+\b", text1.lower()))
        words2 = set(re.findall(r"\b\w+\b", text2.lower()))
        if not words1 or not words2:
            return 0.0
        intersection = words1 & words2
        union = words1 | words2
        if not union:
            return 0.0

        jaccard = len(intersection) / len(union)
        containment = len(intersection) / min(len(words1), len(words2)) if min(len(words1), len(words2)) > 0 else 0
        return (jaccard + containment) / 2

    # ------------------------------------------------------------------
    # Threat score (internal)
    # ------------------------------------------------------------------

    def _calculate_threat_score(self, text: str, category: str, sentiment: Optional[str] = None) -> float:
        cat_info = THREAT_CATEGORIES.get(category, THREAT_CATEGORIES["GENERIC"])
        base_score = cat_info["base_score"]
        lower_text = text.lower()

        multiplier = 1.0

        if sentiment == "fear":
            multiplier += 0.15
        elif sentiment == "anger":
            multiplier += 0.10
        elif sentiment == "positive":
            multiplier -= 0.10

        threat_keywords = [
            "explosive", "weapon", "mass casualty", "imminent", "active shooter",
            "chemical", "biological", "nuclear", "radiological", "cbrn",
            "coordinated", "simultaneous", "multiple", "casualt", "fatality",
            "critical", "severe", "emergency", "code red", "lockdown",
        ]

        for kw in threat_keywords:
            if kw in lower_text:
                multiplier += 0.05

        score = base_score * multiplier
        return min(100.0, max(0.0, score))

    # ------------------------------------------------------------------
    # Confidence score
    # ------------------------------------------------------------------

    def _calculate_confidence(self, classification: dict, entities: list) -> float:
        class_conf = classification.get("confidence", 0.5)
        entity_bonus = min(0.2, len(entities) * 0.03)
        confidence = class_conf + entity_bonus
        return min(100.0, max(0.0, confidence * 100))

    # ------------------------------------------------------------------
    # Sentiment
    # ------------------------------------------------------------------

    @staticmethod
    def _detect_sentiment(text: str) -> str:
        lower_text = text.lower()

        for sentiment_type, keywords in SENTIMENT_KEYWORDS.items():
            if sentiment_type in ("positive", "neutral"):
                continue
            for kw in keywords:
                if kw in lower_text:
                    return sentiment_type

        if HAS_TEXTBLOB:
            try:
                blob = TextBlob(text)
                polarity = blob.sentiment.polarity
                if polarity > 0.2:
                    return "positive"
                elif polarity < -0.2:
                    return "negative"
                else:
                    return "neutral"
            except Exception:
                pass

        positive_count = sum(1 for kw in SENTIMENT_KEYWORDS["positive"] if kw in lower_text)
        negative_count = sum(1 for kw in SENTIMENT_KEYWORDS["negative"] if kw in lower_text)
        fear_count = sum(1 for kw in SENTIMENT_KEYWORDS["fear"] if kw in lower_text)
        anger_count = sum(1 for kw in SENTIMENT_KEYWORDS["anger"] if kw in lower_text)

        if fear_count > 0:
            return "fear"
        if anger_count > 0:
            return "anger"
        if negative_count > positive_count:
            return "negative"
        if positive_count > negative_count:
            return "positive"
        return "neutral"

    # ------------------------------------------------------------------
    # Geolocation
    # ------------------------------------------------------------------

    @staticmethod
    def _extract_geolocation(text: str) -> Optional[Dict[str, Any]]:
        lat = None
        lng = None

        for pattern in GEO_PATTERNS:
            match = pattern.search(text)
            if match:
                groups = match.groups()
                if len(groups) >= 2:
                    try:
                        lat = float(groups[0].split("°")[0].strip())
                        lng = float(groups[-1].split("°")[0].strip())
                    except (ValueError, IndexError):
                        continue
                    break

        if lat is not None and lng is not None:
            return {"lat": lat, "lng": lng, "source": "extracted"}
        return None

    # ------------------------------------------------------------------
    # Timeline
    # ------------------------------------------------------------------

    @staticmethod
    def _build_timeline(text: str) -> list:
        events = []
        for pattern in DATE_PATTERNS:
            for match in pattern.finditer(text):
                groups = match.groups()
                try:
                    if len(groups) == 3:
                        potential_date = _parse_date_groups(groups)
                        if potential_date:
                            events.append({
                                "date": potential_date.isoformat(),
                                "description": _extract_surrounding_text(text, match.start(), match.end()),
                                "source": match.group(0),
                            })
                except (ValueError, IndexError):
                    continue

        events.sort(key=lambda x: x["date"])
        return events

    # ------------------------------------------------------------------
    # Recommendations
    # ------------------------------------------------------------------

    @staticmethod
    def _generate_recommendations(category: str, threat_score: float, sentiment: str) -> list:
        recommendations = []

        if threat_score >= 80:
            recommendations.append("Escalate to senior intelligence analysts for immediate review")
            recommendations.append("Notify appropriate law enforcement and security agencies")
            recommendations.append("Initiate emergency response protocol")
        elif threat_score >= 60:
            recommendations.append("Flag for priority review by intelligence team")
            recommendations.append("Cross-reference with existing threat databases")
        elif threat_score >= 40:
            recommendations.append("Monitor for additional related incidents")
            recommendations.append("Add to watchlist for pattern detection")
        else:
            recommendations.append("Log for routine record keeping")
            recommendations.append("No immediate action required")

        cat_recs = {
            "TERRORIST_ATTACK": [
                "Coordinate with counter-terrorism units",
                "Check for claims of responsibility",
            ],
            "KIDNAPPING": [
                "Alert hostage negotiation team",
                "Preserve communication channels",
            ],
            "CYBER_ATTACK": [
                "Engage cybersecurity incident response team",
                "Isolate affected systems",
            ],
            "NATURAL_DISASTER": [
                "Alert emergency management services",
                "Coordinate evacuation plans if needed",
            ],
        }

        recommendations.extend(cat_recs.get(category, []))

        if sentiment in ("fear", "anger"):
            recommendations.append("Monitor public sentiment and social media for escalation")

        return recommendations


def _parse_date_groups(groups: Tuple[str, ...]) -> Optional[datetime]:
    try:
        if len(groups) == 3:
            a, b, c = groups

            if a.isdigit() and b.isdigit() and c.isdigit():
                a_n, b_n, c_n = int(a), int(b), int(c)
                if a_n > 31:
                    return datetime(a_n, b_n, c_n)
                elif c_n > 31:
                    return datetime(c_n, b_n, a_n)
                else:
                    return datetime(c_n, b_n, a_n)

            b_lower = b[:3].lower() if isinstance(b, str) else ""
            if b_lower in MONTH_MAP:
                month = MONTH_MAP[b_lower]
                day = int(a) if a.isdigit() else 1
                year = int(c) if c.isdigit() else datetime.utcnow().year
                return datetime(year, month, day)

            a_lower = a[:3].lower() if isinstance(a, str) else ""
            if a_lower in MONTH_MAP:
                month = MONTH_MAP[a_lower]
                day = int(b) if b.isdigit() else 1
                year = int(c) if c.isdigit() else datetime.utcnow().year
                return datetime(year, month, day)

    except (ValueError, IndexError):
        pass
    return None


def _extract_surrounding_text(text: str, start: int, end: int, window: int = 60) -> str:
    left = max(0, start - window)
    right = min(len(text), end + window)
    snippet = text[left:right].strip()
    if left > 0:
        snippet = "..." + snippet
    if right < len(text):
        snippet = snippet + "..."
    return snippet
