from typing import Optional, Dict, Any, List
from services.base import BaseService
from config.constants import Language
from ml.prompts import sentiment_analysis_prompt, summarization_prompt, translation_prompt, entity_extraction_prompt
from repositories.nlp import NLPAnalysisRepository, EntityRepository, RelationRepository, TranslationRepository, SummaryRepository


class NLPService(BaseService):
    def __init__(self, session=None):
        super().__init__(session)
        self.analysis_repo = NLPAnalysisRepository(session) if session else None
        self.entity_repo = EntityRepository(session) if session else None
        self.relation_repo = RelationRepository(session) if session else None
        self.translation_repo = TranslationRepository(session) if session else None
        self.summary_repo = SummaryRepository(session) if session else None

    # 61. Language Detection
    async def detect_language(self, text: str) -> Dict[str, Any]:
        start = self._start_timer()
        result = await self.llm.analyze(text, "detect the language of this text. Return JSON with detected_language (ISO code), language_name, confidence, and alternatives.")
        return {"detected_language": result.get("detected_language", "en"), "language_name": result.get("language_name", "English"), "confidence": result.get("confidence", 0.9), "alternatives": result.get("alternatives", []), "processing_time_ms": self._end_timer(start), "model_used": self._get_model_name()}

    # 62. Somali NLP
    async def analyze_somali(self, text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(text, "you are a Somali language NLP expert. Analyze this Somali text for: entities, topics, sentiment, and key events. Return JSON.")
        return {"language": "so", "entities": result.get("entities", []), "topics": result.get("topics", []), "sentiment": result.get("sentiment", 0.0), "key_events": result.get("events", []), "confidence": result.get("confidence", 0.7)}

    # 63. English NLP
    async def analyze_english(self, text: str) -> Dict[str, Any]:
        return await self.analyze_text(text)

    # 64. Arabic NLP
    async def analyze_arabic(self, text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(text, "analyze this Arabic text for entities, topics, sentiment, and key security-related information. Return JSON.")
        return {"language": "ar", "entities": result.get("entities", []), "topics": result.get("topics", []), "sentiment": result.get("sentiment", 0.0), "confidence": result.get("confidence", 0.7)}

    # 65. Named Entity Recognition
    async def extract_entities(self, text: str) -> Dict[str, Any]:
        start = self._start_timer()
        from ml.models.ner_model import NERModel
        ner = NERModel()
        entities = ner.extract(text)
        llm_result = await self.llm.analyze(text, "extract all named entities. Categories: PERSON, ORGANIZATION, LOCATION, DATE, EVENT, THREAT_ACTOR, WEAPON. Return JSON with entities list.")
        all_entities = entities["entities"]
        for e in llm_result.get("entities", []):
            if not any(existing["text"].lower() == e.get("text", "").lower() for existing in all_entities):
                all_entities.append({"text": e.get("text", ""), "label": e.get("label", "OTHER"), "confidence": e.get("confidence", 0.6)})
        return {"entities": all_entities, "entity_count": len(all_entities), "types_found": list(set(e["label"] for e in all_entities)), "processing_time_ms": self._end_timer(start), "model_used": "safetrack-ner"}

    # 66. Event Extraction
    async def extract_events(self, text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(text, "extract all security-related events from this text. For each event provide: type, description, timestamp, location, actors involved, and confidence. Return JSON.")
        return {"events": result.get("events", []), "event_count": len(result.get("events", [])), "confidence": result.get("confidence", 0.7)}

    # 67. Relation Extraction
    async def extract_relations(self, text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(text, "extract semantic relations between entities. For each relation provide: subject, relation_type, object, confidence, and evidence. Return JSON.")
        return {"relations": result.get("relations", []), "relation_count": len(result.get("relations", [])), "confidence": result.get("confidence", 0.6)}

    # 68. Topic Detection
    async def detect_topics(self, text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(text, "detect the main topics in this text. Return JSON with topics (list of {topic, confidence, keywords}) and dominant_topic.")
        return {"topics": result.get("topics", []), "dominant_topic": result.get("dominant_topic", "general"), "topic_distribution": {t.get("topic", "unknown"): t.get("confidence", 0) for t in result.get("topics", [])}}

    # 69. Keyword Extraction
    async def extract_keywords(self, text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(text, "extract the most important keywords and key phrases from this text. Return JSON with keywords (list of {keyword, score, frequency}).")
        return {"keywords": result.get("keywords", []), "keyword_count": len(result.get("keywords", []))}

    # 70. Text Classification
    async def classify_text(self, text: str, categories: List[str]) -> Dict[str, Any]:
        result = await self.llm.analyze(text, f"classify this text into one of these categories: {', '.join(categories)}. Return JSON with category, confidence, and probabilities.")
        return {"category": result.get("category", "unknown"), "confidence": result.get("confidence", 0.5), "probabilities": result.get("probabilities", {})}

    # 71. Sentiment Analysis
    async def analyze_sentiment(self, text: str) -> Dict[str, Any]:
        start = self._start_timer()
        result = await self.llm.analyze(text, "analyze the sentiment of this text. Return JSON with score (-1 to 1), label (positive/negative/neutral), confidence (0-1), and emotions dict.")
        return {"score": result.get("score", 0.0), "label": result.get("label", "neutral"), "confidence": result.get("confidence", 0.8), "emotions": result.get("emotions", {}), "processing_time_ms": self._end_timer(start), "model_used": self._get_model_name()}

    # 72. Intent Detection
    async def detect_intent(self, text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(text, "detect the intent behind this communication. Categories: REPORT_THREAT, REQUEST_HELP, PROVIDE_INFO, WARNING, MISINFORMATION, OTHER. Return JSON with intent, confidence, alternatives.")
        return {"intent": result.get("intent", "OTHER"), "confidence": result.get("confidence", 0.6), "alternatives": result.get("alternatives", [])}

    # 73. Translation
    async def translate(self, text: str, target_language: str, source_language: Optional[str] = None) -> Dict[str, Any]:
        start = self._start_timer()
        prompt = translation_prompt(text, target_language)
        result = await self.llm.analyze(f"Translate to {target_language}: {text}", "translation")
        return {"translated_text": result.get("translated_text", text), "source_language": source_language or "auto", "target_language": target_language, "confidence": result.get("confidence", 0.8), "model_used": self._get_model_name(), "processing_time_ms": self._end_timer(start)}

    # 74. Summarization
    async def summarize(self, text: str, max_length: int = 200, summary_type: str = "extractive") -> Dict[str, Any]:
        start = self._start_timer()
        prompt = summarization_prompt(text, max_length)
        result = await self.llm.analyze(text, f"summarize this text in max {max_length} words. Return JSON with summary, key_points list, entities_mentioned list.")
        summary = result.get("summary", text[:max_length])
        return {"summary": summary, "compression_ratio": round(len(summary) / max(len(text), 1), 2), "original_length": len(text), "summary_length": len(summary), "key_sentences": result.get("key_points", []), "model_used": self._get_model_name(), "processing_time_ms": self._end_timer(start)}

    # 75. Prompt Optimization
    async def optimize_prompt(self, task_description: str) -> Dict[str, Any]:
        result = await self.llm.analyze(task_description, "optimize this task description into an effective LLM prompt. Return JSON with optimized_prompt, suggested_temperature, and expected_improvement.")
        return {"optimized_prompt": result.get("optimized_prompt", task_description), "suggested_temperature": result.get("temperature", 0.3), "expected_improvement": result.get("improvement", "enhanced clarity and specificity")}

    async def analyze_text(self, text: str) -> Dict[str, Any]:
        start = self._start_timer()
        result = await self.llm.analyze(text, "perform full NLP analysis. Return JSON with language, entities, topics, sentiment, keywords, and intent.")
        return {"text": text[:200], "language": result.get("language", "en"), "entities": result.get("entities", []), "topics": result.get("topics", []), "sentiment": result.get("sentiment", 0.0), "keywords": result.get("keywords", []), "intent": result.get("intent"), "processing_time_ms": self._end_timer(start), "model_used": self._get_model_name()}
