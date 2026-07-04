from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
from config.constants import Language


class NLPAnalyzeRequest(BaseModel):
    text: str = Field(..., max_length=100000)
    language: Optional[str] = None
    tasks: List[str] = Field(default=["language_detection", "entities", "sentiment"])
    options: Optional[Dict[str, Any]] = None


class LanguageDetectionResult(BaseModel):
    detected_language: str
    language_name: str
    confidence: float
    alternatives: List[Dict[str, Any]]


class EntityExtractionResult(BaseModel):
    entities: List[Dict[str, Any]]
    entity_count: int
    types_found: List[str]


class RelationExtractionResult(BaseModel):
    relations: List[Dict[str, Any]]
    relation_count: int


class TopicDetectionResult(BaseModel):
    topics: List[Dict[str, Any]]
    dominant_topic: str
    topic_distribution: Dict[str, float]


class KeywordExtractionResult(BaseModel):
    keywords: List[Dict[str, Any]]
    keyword_count: int


class SentimentAnalysisResult(BaseModel):
    score: float
    label: str
    confidence: float
    emotions: Dict[str, float]


class IntentDetectionResult(BaseModel):
    intent: str
    confidence: float
    alternatives: List[Dict[str, Any]]


class TranslationRequest(BaseModel):
    text: str = Field(..., max_length=50000)
    source_language: Optional[str] = None
    target_language: str
    preserve_formatting: bool = True


class TranslationResult(BaseModel):
    translated_text: str
    source_language: str
    target_language: str
    confidence: float
    model_used: str


class SummarizationRequest(BaseModel):
    text: str = Field(..., max_length=100000)
    max_length: Optional[int] = None
    min_length: Optional[int] = None
    summary_type: str = "extractive"


class SummarizationResult(BaseModel):
    summary: str
    compression_ratio: float
    original_length: int
    summary_length: int
    key_sentences: List[str]
    model_used: str


class NLPAnalysisResponse(BaseModel):
    analysis_id: str
    language: Optional[LanguageDetectionResult] = None
    entities: Optional[EntityExtractionResult] = None
    relations: Optional[RelationExtractionResult] = None
    topics: Optional[TopicDetectionResult] = None
    keywords: Optional[KeywordExtractionResult] = None
    sentiment: Optional[SentimentAnalysisResult] = None
    intent: Optional[IntentDetectionResult] = None
    processing_time_ms: float
    model_used: str
