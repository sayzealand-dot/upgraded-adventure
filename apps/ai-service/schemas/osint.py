from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
from datetime import datetime
from config.constants import SourceType, Severity, Language


class OSINTCollectRequest(BaseModel):
    source_type: SourceType
    query: Optional[str] = None
    keywords: Optional[List[str]] = None
    region: Optional[str] = None
    limit: int = 50
    since: Optional[datetime] = None
    until: Optional[datetime] = None
    config: Optional[Dict[str, Any]] = None


class OSINTSourceConfigureRequest(BaseModel):
    name: str
    source_type: SourceType
    url: Optional[str] = None
    username: Optional[str] = None
    platform: str
    config: Optional[Dict[str, Any]] = None
    tags: Optional[List[str]] = None


class OSINTCollectionResult(BaseModel):
    id: str
    source_type: SourceType
    platform: str
    author: Optional[str] = None
    content: str
    url: Optional[str] = None
    published_at: Optional[datetime] = None
    language: Optional[str] = None
    sentiment: float
    relevance_score: float
    severity: Optional[Severity] = None
    entities: List[str]
    hashtags: List[str]
    is_relevant: bool


class SourceReliabilityResult(BaseModel):
    source_id: str
    source_name: str
    overall_score: float
    accuracy_score: float
    timeliness_score: float
    completeness_score: float
    objectivity_score: float
    historical_accuracy: float
    trend: str
    factors: Dict[str, Any]


class MultiSourceFusionResult(BaseModel):
    fused_intelligence: Dict[str, Any]
    source_count: int
    confidence: float
    consensus_level: str
    discrepancies: List[Dict[str, Any]]
    supporting_evidence: List[Dict[str, Any]]
    contradicting_evidence: List[Dict[str, Any]]


class OSINTIntelligenceResponse(BaseModel):
    collection_id: str
    items: Optional[List[OSINTCollectionResult]] = None
    source_reliability: Optional[SourceReliabilityResult] = None
    fusion: Optional[MultiSourceFusionResult] = None
    processing_time_ms: float
    model_used: str
