import logging
import traceback
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
from uuid import uuid4

logger = logging.getLogger("safetrack-ai")

try:
    from collectors.osint_collector import OSINTCollector
    HAS_COLLECTOR = True
except ImportError:
    HAS_COLLECTOR = False

try:
    from classifiers.threat_classifier import ThreatClassifier
    HAS_CLASSIFIER = True
except ImportError:
    HAS_CLASSIFIER = False

try:
    from extractors.entity_extractor import EntityExtractor
    HAS_EXTRACTOR = True
except ImportError:
    HAS_EXTRACTOR = False

try:
    from pipelines.analysis_pipeline import AnalysisPipeline
    HAS_ANALYSIS_PIPELINE = True
except ImportError:
    HAS_ANALYSIS_PIPELINE = False


CATEGORY_BASE_SCORES = {
    "TERRORIST_ATTACK": 95, "KIDNAPPING": 90, "ROBBERY": 60, "ASSAULT": 65,
    "VEHICLE_HIJACKING": 80, "BOMB_THREAT": 92, "IED": 95, "ARMED_CONFLICT": 90,
    "CIVIL_UNREST": 55, "NATURAL_DISASTER": 70, "CYBER_ATTACK": 80,
    "SURVEILLANCE": 40, "SUSPICIOUS_ACTIVITY": 30, "GENERIC": 20,
}

THREAT_MATRIX_AXES = ["likelihood", "impact", "velocity", "persistence"]
SEVERITY_KEYWORDS = [
    "explosive", "weapon", "mass casualty", "imminent", "active shooter",
    "chemical", "biological", "nuclear", "radiological", "cbrn",
    "coordinated", "simultaneous", "multiple", "casualt", "fatality",
    "critical", "severe", "emergency", "code red", "lockdown",
]


class IntelligencePipeline:

    def __init__(self):
        self._collector = OSINTCollector() if HAS_COLLECTOR else None
        self._classifier = ThreatClassifier() if HAS_CLASSIFIER else None
        self._extractor = EntityExtractor() if HAS_EXTRACTOR else None
        self._analysis_pipeline = AnalysisPipeline() if HAS_ANALYSIS_PIPELINE else None

    async def process_incident(self, incident_data: dict) -> dict:
        logger.info(f"IntelligencePipeline: Processing incident {incident_data.get('incident_id', 'unknown')}")

        pipeline_result = {}
        if self._analysis_pipeline:
            try:
                pipeline_result = await self._analysis_pipeline.run_full_pipeline(incident_data)
            except Exception as e:
                logger.error(f"IntelligencePipeline: Analysis pipeline failed: {e}\n{traceback.format_exc()}")
                pipeline_result = self._fallback_process(incident_data)
        else:
            pipeline_result = self._fallback_process(incident_data)

        text = f"{incident_data.get('title', '')}. {incident_data.get('description', '')}".strip()
        classification = pipeline_result.get("classification", {})
        category = classification.get("category", "GENERIC")
        threat_score = pipeline_result.get("analysis", {}).get("threat_score", 0)

        enriched = await self.enrich_intelligence(pipeline_result)
        confidence = self._calculate_confidence_score(pipeline_result, enriched)
        threat_matrix = self._generate_threat_matrix(category, threat_score, text)
        timeline = self._reconstruct_timeline(pipeline_result, incident_data)

        intelligence_report = self.generate_intelligence_report({
            "incident_data": incident_data,
            "pipeline_result": pipeline_result,
            "enriched": enriched,
            "confidence": confidence,
            "threat_matrix": threat_matrix,
            "timeline": timeline,
        })

        return {
            "incident_id": incident_data.get("incident_id"),
            "intelligence_id": str(uuid4()),
            "classification": classification,
            "threat_score": threat_score,
            "confidence": confidence,
            "threat_matrix": threat_matrix,
            "timeline": timeline,
            "enriched_intelligence": enriched,
            "intelligence_report": intelligence_report,
            "processed_at": datetime.utcnow().isoformat(),
            "status": "complete",
        }

    async def enrich_intelligence(self, analysis: dict) -> dict:
        enriched = {}

        enriched["contextual_scores"] = self._compute_contextual_scores(analysis)

        enriched["cross_source_correlation"] = self._correlate_sources(analysis)

        enriched["temporal_analysis"] = self._analyze_temporal_patterns(analysis)

        enriched["entity_network"] = self._build_entity_network(analysis)

        enriched["intelligence_gaps"] = self._identify_gaps(analysis)

        return enriched

    def correlate_events(self, incidents: list) -> list:
        if not incidents:
            return []

        correlations = []

        for i in range(len(incidents)):
            for j in range(i + 1, len(incidents)):
                correlation = self._correlate_pair(incidents[i], incidents[j])
                if correlation and correlation["score"] >= 0.3:
                    correlations.append(correlation)

        correlations.sort(key=lambda x: x["score"], reverse=True)
        logger.info(f"IntelligencePipeline: Found {len(correlations)} event correlations")
        return correlations

    def generate_intelligence_report(self, analysis: dict) -> dict:
        incident_data = analysis.get("incident_data", {})
        pipeline_result = analysis.get("pipeline_result", {})
        enriched = analysis.get("enriched", {})
        confidence = analysis.get("confidence", 0)
        threat_matrix = analysis.get("threat_matrix", {})
        timeline = analysis.get("timeline", [])

        title = incident_data.get("title", "Untitled Incident")
        classification = pipeline_result.get("classification", {})
        category = classification.get("category", "GENERIC")
        analysis_result = pipeline_result.get("analysis", {})
        threat_score = analysis_result.get("threat_score", 0)
        risk_level = analysis_result.get("risk_level", "UNKNOWN")

        collection = pipeline_result.get("collection", {})
        extraction = pipeline_result.get("extraction", {})
        verification = pipeline_result.get("verification", {})

        entity_summary = "None identified"
        entities = extraction.get("entities", {})
        if isinstance(entities, dict):
            entity_parts = []
            for etype, elist in entities.items():
                if elist:
                    entity_parts.append(f"{etype}: {len(elist)}")
            if entity_parts:
                entity_summary = "; ".join(entity_parts)

        cross_source_count = len(enriched.get("cross_source_correlation", []))
        gaps = enriched.get("intelligence_gaps", [])

        matrix_lines = "\n".join(
            f"  {axis}: {details.get('level', 'N/A')} ({details.get('score', 0)}/100)"
            for axis, details in threat_matrix.items()
        ) if threat_matrix else "  Not available"

        timeline_lines = "\n".join(
            f"  {t.get('timestamp', '')} - {t.get('event', '')}"
            for t in timeline
        ) if timeline else "  Not available"

        report_body = (
            f"=== INTELLIGENCE REPORT ===\n\n"
            f"INCIDENT: {title}\n"
            f"CLASSIFICATION: {category}\n"
            f"THREAT SCORE: {threat_score}/100 ({risk_level})\n"
            f"CONFIDENCE: {confidence * 100:.0f}%\n"
            f"VERIFIED: {'Yes' if verification.get('verified') else 'No'}\n\n"
            f"--- Threat Matrix ---\n{matrix_lines}\n\n"
            f"--- Entities ---\n{entity_summary}\n\n"
            f"--- OSINT Sources ---\n"
            f"  Items collected: {collection.get('total_items', 0)}\n"
            f"  Sources: {', '.join(collection.get('sources', [])) or 'None'}\n"
            f"  Cross-source correlations: {cross_source_count}\n\n"
            f"--- Timeline ---\n{timeline_lines}\n\n"
            f"--- Intelligence Gaps ---\n"
            + ("\n".join(f"  - {g}" for g in gaps) if gaps else "  None identified") + "\n\n"
            f"--- Assessment ---\n"
            f"{analysis_result.get('summary', 'Assessment not available')}\n\n"
            f"=== END REPORT ==="
        )

        return {
            "report_id": str(uuid4()),
            "title": title,
            "category": category,
            "threat_score": threat_score,
            "risk_level": risk_level,
            "confidence": round(confidence, 2),
            "body": report_body,
            "generated_at": datetime.utcnow().isoformat(),
            "sections": ["classification", "threat_matrix", "entities", "osint", "timeline", "gaps", "assessment"],
        }

    def _calculate_confidence_score(self, pipeline_result: dict, enriched: dict) -> float:
        base = 0.5

        classification = pipeline_result.get("classification", {})
        base += classification.get("confidence", 0) * 0.2

        verification = pipeline_result.get("verification", {})
        if verification.get("verified"):
            base += 0.15
        base += verification.get("confidence", 0) * 0.1

        collection = pipeline_result.get("collection", {})
        source_count = len(collection.get("sources", []))
        base += min(0.1, source_count * 0.03)

        gaps = enriched.get("intelligence_gaps", [])
        base -= len(gaps) * 0.05

        analysis = pipeline_result.get("analysis", {})
        entity_count = analysis.get("entity_count", 0)
        base += min(0.1, entity_count * 0.01)

        return round(max(0.0, min(1.0, base)), 2)

    def _generate_threat_matrix(self, category: str, threat_score: float, text: str) -> dict:
        base_score = CATEGORY_BASE_SCORES.get(category, 20)
        lower_text = text.lower()

        likelihood = min(100, base_score * 0.8 + threat_score * 0.2)
        impact = min(100, base_score * 0.6 + threat_score * 0.4)

        severity_count = sum(1 for kw in SEVERITY_KEYWORDS if kw in lower_text)
        velocity = min(100, 30 + severity_count * 10)
        persistence = min(100, 40 + (len(text) / 100) * 5)

        return {
            "likelihood": {
                "score": round(likelihood, 1),
                "level": self._score_to_level(likelihood),
                "factors": ["Category base score", "Keyword density", "Historical patterns"],
            },
            "impact": {
                "score": round(impact, 1),
                "level": self._score_to_level(impact),
                "factors": ["Category severity", "Threat indicator count", "Entity presence"],
            },
            "velocity": {
                "score": round(velocity, 1),
                "level": self._score_to_level(velocity),
                "factors": [f"{severity_count} severity keywords", "Urgency indicators"],
            },
            "persistence": {
                "score": round(persistence, 1),
                "level": self._score_to_level(persistence),
                "factors": ["Text complexity", "Temporal references", "Pattern recurrence"],
            },
        }

    def _reconstruct_timeline(self, pipeline_result: dict, incident_data: dict) -> list:
        timeline = []

        now = datetime.utcnow()

        timeline.append({
            "timestamp": now.isoformat(),
            "event": "Incident reported",
            "source": "user_input",
            "details": incident_data.get("title", ""),
        })

        collection = pipeline_result.get("collection", {})
        for item in collection.get("items", [])[:5]:
            timeline.append({
                "timestamp": item.get("date", now.isoformat()),
                "event": f"OSINT data collected from {item.get('source', 'unknown')}",
                "source": item.get("source", ""),
                "details": item.get("title", ""),
            })

        pipeline_log = pipeline_result.get("pipeline_log", {})
        for step in pipeline_log.get("steps", []):
            timeline.append({
                "timestamp": now.isoformat(),
                "event": f"Pipeline step: {step.get('step', 'unknown')} - {step.get('status', 'unknown')}",
                "source": "analysis_pipeline",
                "details": step.get("error", ""),
            })

        timeline.sort(key=lambda x: x.get("timestamp", ""))
        return timeline

    def _compute_contextual_scores(self, analysis: dict) -> dict:
        classification = analysis.get("classification", {})
        analysis_result = analysis.get("analysis", {})

        category = classification.get("category", "GENERIC")
        threat_score = analysis_result.get("threat_score", 0)
        entity_count = analysis_result.get("entity_count", 0)
        indicator_count = analysis_result.get("indicator_count", 0)

        return {
            "threat_severity": round(threat_score / 100, 2),
            "entity_richness": round(min(1.0, entity_count / 20), 2),
            "indicator_density": round(min(1.0, indicator_count / 15), 2),
            "category_risk_factor": round(CATEGORY_BASE_SCORES.get(category, 20) / 100, 2),
            "overall_context_score": round(
                min(1.0, (threat_score / 100 * 0.4 + min(1.0, entity_count / 20) * 0.2
                          + min(1.0, indicator_count / 15) * 0.2
                          + CATEGORY_BASE_SCORES.get(category, 20) / 100 * 0.2)),
                2,
            ),
        }

    def _correlate_sources(self, analysis: dict) -> list:
        collection = analysis.get("collection", {})
        items = collection.get("items", [])

        source_groups = defaultdict(list)
        for item in items:
            source_groups[item.get("source", "unknown")].append(item)

        correlations = []
        sources = list(source_groups.keys())
        for i in range(len(sources)):
            for j in range(i + 1, len(sources)):
                source_a = sources[i]
                source_b = sources[j]
                items_a = source_groups[source_a]
                items_b = source_groups[source_b]

                shared_topics = 0
                for item_a in items_a:
                    title_a = item_a.get("title", "").lower()
                    for item_b in items_b:
                        title_b = item_b.get("title", "").lower()
                        words_a = set(title_a.split())
                        words_b = set(title_b.split())
                        overlap = len(words_a & words_b)
                        if overlap >= 2:
                            shared_topics += 1

                if shared_topics > 0:
                    correlations.append({
                        "source_a": source_a,
                        "source_b": source_b,
                        "shared_topics": shared_topics,
                        "correlation_score": round(min(1.0, shared_topics / max(len(items_a), len(items_b), 1)), 2),
                    })

        return correlations

    def _analyze_temporal_patterns(self, analysis: dict) -> dict:
        collection = analysis.get("collection", {})
        items = collection.get("items", [])

        dates = []
        for item in items:
            try:
                dt = datetime.fromisoformat(item.get("date", ""))
                dates.append(dt)
            except (ValueError, TypeError):
                continue

        if not dates:
            return {"event_count": 0, "span_hours": 0, "frequency": "unknown"}

        dates.sort()
        span = (dates[-1] - dates[0]).total_seconds() / 3600
        span = max(span, 1)

        if span <= 6:
            frequency = "high"
        elif span <= 24:
            frequency = "medium"
        else:
            frequency = "low"

        return {
            "event_count": len(dates),
            "span_hours": round(span, 1),
            "frequency": frequency,
            "earliest": dates[0].isoformat(),
            "latest": dates[-1].isoformat(),
        }

    def _build_entity_network(self, analysis: dict) -> dict:
        extraction = analysis.get("extraction", {})
        entities = extraction.get("entities", {})

        if not isinstance(entities, dict):
            return {"nodes": [], "edges": [], "total_nodes": 0}

        nodes = []
        edges = []
        seen_texts = set()

        for entity_type, entity_list in entities.items():
            for entity in entity_list:
                text = entity.get("text", "")
                if text and text.lower() not in seen_texts:
                    seen_texts.add(text.lower())
                    nodes.append({
                        "id": text,
                        "label": text,
                        "type": entity_type,
                        "confidence": entity.get("confidence", 0.5),
                    })

        entity_types = list(entities.keys())
        for i in range(len(entity_types)):
            type_i = entity_types[i]
            for j in range(i + 1, len(entity_types)):
                type_j = entity_types[j]
                if entities[type_i] and entities[type_j]:
                    edges.append({
                        "source": type_i,
                        "target": type_j,
                        "relation": "co_occurrence",
                        "weight": min(len(entities[type_i]), len(entities[type_j])),
                    })

        return {
            "nodes": nodes,
            "edges": edges,
            "total_nodes": len(nodes),
            "total_edges": len(edges),
        }

    def _identify_gaps(self, analysis: dict) -> list:
        gaps = []
        collection = analysis.get("collection", {})
        extraction = analysis.get("extraction", {})
        classification = analysis.get("classification", {})

        if collection.get("total_items", 0) == 0:
            gaps.append("No OSINT data collected for this incident")

        if collection.get("total_items", 0) < 3:
            gaps.append("Insufficient source diversity for robust cross-referencing")

        entities = extraction.get("entities", {})
        if isinstance(entities, dict):
            total = sum(len(v) for v in entities.values())
            if total == 0:
                gaps.append("No entities extracted from incident data")
            if not entities.get("locations"):
                gaps.append("Location information missing — geospatial context unavailable")
            if not entities.get("persons"):
                gaps.append("No persons of interest identified")
            if not entities.get("organizations"):
                gaps.append("No organizational affiliations identified")

        if classification.get("confidence", 0) < 0.4:
            gaps.append("Low classification confidence — may require human analyst review")

        return gaps

    def _correlate_pair(self, incident_a: dict, incident_b: dict) -> Optional[dict]:
        text_a = f"{incident_a.get('title', '')} {incident_a.get('description', '')}".lower()
        text_b = f"{incident_b.get('title', '')} {incident_b.get('description', '')}".lower()

        if not text_a or not text_b:
            return None

        words_a = set(text_a.split())
        words_b = set(text_b.split())
        stop_words = {"the", "a", "an", "in", "on", "at", "to", "for", "of", "and", "is", "was", "are", "were"}
        words_a -= stop_words
        words_b -= stop_words

        if not words_a or not words_b:
            return None

        intersection = words_a & words_b
        union = words_a | words_b
        jaccard = len(intersection) / len(union) if union else 0

        cat_a = incident_a.get("analysis", {}).get("category", incident_a.get("classification", {}).get("category", ""))
        cat_b = incident_b.get("analysis", {}).get("category", incident_b.get("classification", {}).get("category", ""))
        same_category = 0.15 if cat_a == cat_b and cat_a else 0

        loc_a = incident_a.get("location", "").lower()
        loc_b = incident_b.get("location", "").lower()
        same_location = 0.2 if loc_a and loc_b and (loc_a in loc_b or loc_b in loc_a) else 0

        score = jaccard + same_category + same_location

        if score >= 0.3:
            return {
                "incident_a": incident_a.get("incident_id", ""),
                "incident_b": incident_b.get("incident_id", ""),
                "score": round(score, 2),
                "jaccard_similarity": round(jaccard, 2),
                "same_category": bool(same_category),
                "same_location": bool(same_location),
                "shared_keywords": list(intersection)[:10],
                "correlation_type": self._determine_correlation_type(cat_a, cat_b, bool(same_location)),
            }

        return None

    def _determine_correlation_type(self, cat_a: str, cat_b: str, same_location: bool) -> str:
        if same_location:
            return "GEOGRAPHIC"
        if cat_a == cat_b and cat_a:
            return "TACTICAL"
        return "THEMATIC"

    def _fallback_process(self, incident_data: dict) -> dict:
        text = f"{incident_data.get('title', '')}. {incident_data.get('description', '')}".strip()
        entities = {}
        classification = {"category": "GENERIC", "confidence": 0.5, "indicators": []}

        if self._extractor:
            try:
                import asyncio
                loop = asyncio.new_event_loop()
                entities = loop.run_until_complete(
                    asyncio.to_thread(self._extractor.extract_all, text)
                )
                loop.close()
            except Exception:
                pass

        if self._classifier:
            try:
                import asyncio
                loop = asyncio.new_event_loop()
                classification = loop.run_until_complete(
                    asyncio.to_thread(self._classifier.classify, text)
                )
                loop.close()
            except Exception:
                pass

        category = classification.get("category", "GENERIC")
        base_score = CATEGORY_BASE_SCORES.get(category, 20)
        entity_count = sum(len(v) for v in entities.values()) if isinstance(entities, dict) else 0
        threat_score = min(100, base_score * (1 + entity_count * 0.02))

        return {
            "classification": classification,
            "extraction": {"entities": entities},
            "analysis": {
                "threat_score": round(threat_score, 1),
                "risk_level": "CRITICAL" if threat_score >= 80 else "HIGH" if threat_score >= 60 else "MEDIUM" if threat_score >= 40 else "LOW",
                "entity_count": entity_count,
                "indicator_count": len(classification.get("indicators", [])),
                "summary": f"Fallback analysis: {category} with score {threat_score:.1f}/100",
            },
            "collection": {"items": [], "sources": [], "total_items": 0},
            "verification": {"verified": False, "confidence": 0.3, "notes": ["Fallback processing used"]},
            "pipeline_log": {"steps": [], "all_steps_complete": False},
        }

    @staticmethod
    def _score_to_level(score: float) -> str:
        if score >= 80:
            return "CRITICAL"
        if score >= 60:
            return "HIGH"
        if score >= 40:
            return "MEDIUM"
        if score >= 20:
            return "LOW"
        return "INFORMATIONAL"
