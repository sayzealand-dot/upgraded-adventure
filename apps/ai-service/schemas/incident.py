from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
from datetime import datetime
from config.constants import Severity, IncidentStatus


class IncidentAnalyzeRequest(BaseModel):
    title: str = Field(..., max_length=500)
    description: str = Field(..., max_length=10000)
    incident_type: Optional[str] = None
    category: Optional[str] = None
    location_lat: Optional[float] = None
    location_lng: Optional[float] = None
    region: Optional[str] = None
    district: Optional[str] = None
    occurred_at: Optional[datetime] = None
    source_type: Optional[str] = None
    tags: Optional[List[str]] = None
    incident_id: Optional[str] = None


class IncidentDetectionResult(BaseModel):
    is_incident: bool
    confidence: float
    incident_type: Optional[str] = None
    severity: Optional[Severity] = None
    priority_score: Optional[float] = None
    explanation: Optional[str] = None
    risk_level: Optional[str] = None


class IncidentClassificationResult(BaseModel):
    category: str
    subcategory: Optional[str] = None
    confidence: float
    probabilities: Dict[str, float]
    model_version: str


class SeverityPredictionResult(BaseModel):
    severity: Severity
    confidence: float
    factors: List[Dict[str, Any]]
    recommended_action: Optional[str] = None


class CorrelationResult(BaseModel):
    related_incidents: List[Dict[str, Any]]
    correlation_score: float
    correlation_type: str
    evidence: List[str]


class DeduplicationResult(BaseModel):
    is_duplicate: bool
    duplicate_of: Optional[str] = None
    similarity_score: float
    matching_fields: List[str]


class TimelineEvent(BaseModel):
    timestamp: datetime
    event_type: str
    description: str
    confidence: float
    source: Optional[str] = None


class RootCauseResult(BaseModel):
    root_causes: List[str]
    contributing_factors: List[Dict[str, Any]]
    confidence: float
    recommendations: List[str]


class VerificationResult(BaseModel):
    is_verified: bool
    confidence: float
    verification_method: str
    evidence: List[str]
    sources_checked: List[str]


class TrendResult(BaseModel):
    trend_direction: str
    change_percentage: float
    period: Dict[str, datetime]
    significance: float
    contributing_factors: List[str]


class IncidentRecommendation(BaseModel):
    recommendation: str
    priority: str
    rationale: str
    expected_impact: Optional[str] = None
    actions: List[str]


class IncidentIntelligenceResponse(BaseModel):
    incident_id: str
    detection: Optional[IncidentDetectionResult] = None
    classification: Optional[IncidentClassificationResult] = None
    severity_prediction: Optional[SeverityPredictionResult] = None
    correlation: Optional[List[CorrelationResult]] = None
    deduplication: Optional[DeduplicationResult] = None
    timeline: Optional[List[TimelineEvent]] = None
    root_cause: Optional[RootCauseResult] = None
    verification: Optional[VerificationResult] = None
    trend: Optional[TrendResult] = None
    recommendations: Optional[List[IncidentRecommendation]] = None
    processing_time_ms: float
    model_used: str
    analysis_timestamp: Optional[str] = None
