from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
from datetime import datetime
from config.constants import Severity, ThreatActorType


class ThreatAnalyzeRequest(BaseModel):
    text: str = Field(..., max_length=10000)
    source: Optional[str] = None
    region: Optional[str] = None
    context: Optional[Dict[str, Any]] = None


class ThreatDetectionResult(BaseModel):
    is_threat: bool
    confidence: float
    threat_type: Optional[str] = None
    severity: Optional[Severity] = None
    indicators: List[str]
    explanation: Optional[str] = None


class ThreatActorResult(BaseModel):
    name: str
    aliases: List[str]
    actor_type: ThreatActorType
    confidence: float
    motivation: Optional[str] = None
    capabilities: List[str]
    tools: List[str]
    techniques: List[str]
    profile: Dict[str, Any]


class CampaignResult(BaseModel):
    name: str
    description: Optional[str] = None
    campaign_type: str
    confidence: float
    objectives: List[str]
    tactics: List[str]
    associated_incidents: List[str]
    time_period: Dict[str, Optional[datetime]]


class IOCResult(BaseModel):
    value: str
    ioc_type: str
    confidence: float
    severity: Severity
    first_seen: Optional[datetime] = None
    last_seen: Optional[datetime] = None
    tags: List[str]


class MITREMappingResult(BaseModel):
    tactic: str
    technique_id: str
    technique_name: str
    confidence: float
    mitigations: List[str]


class ThreatCorrelationResult(BaseModel):
    related_threats: List[Dict[str, Any]]
    correlation_score: float
    shared_indicators: List[str]
    relationship_type: str


class ThreatForecastResult(BaseModel):
    predicted_activity: str
    confidence: float
    time_horizon: str
    indicators: List[str]
    regions_affected: List[str]


class ThreatRecommendation(BaseModel):
    recommendation: str
    priority: str
    rationale: str
    implementation_steps: List[str]


class ThreatIntelligenceResponse(BaseModel):
    threat_id: str
    detection: Optional[ThreatDetectionResult] = None
    actor: Optional[ThreatActorResult] = None
    campaign: Optional[CampaignResult] = None
    iocs: Optional[List[IOCResult]] = None
    mitre_mappings: Optional[List[MITREMappingResult]] = None
    correlations: Optional[List[ThreatCorrelationResult]] = None
    forecast: Optional[ThreatForecastResult] = None
    recommendations: Optional[List[ThreatRecommendation]] = None
    processing_time_ms: float
    model_used: str
