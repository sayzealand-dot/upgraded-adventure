from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
from datetime import datetime
from config.constants import RiskLevel


class RiskScoreRequest(BaseModel):
    entity_id: Optional[str] = None
    entity_type: Optional[str] = None
    region: Optional[str] = None
    district: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    factors: Optional[Dict[str, Any]] = None


class RiskScoreResult(BaseModel):
    score: float
    risk_level: RiskLevel
    confidence: float
    components: Dict[str, float]
    factors: List[Dict[str, Any]]
    trend: str
    previous_score: Optional[float] = None


class RegionalRiskResult(BaseModel):
    region: str
    district: Optional[str] = None
    overall_risk: RiskLevel
    security_score: float
    political_score: float
    humanitarian_score: float
    economic_score: float
    trend: str
    incident_density: float
    active_threats: List[Dict[str, Any]]
    recommendations: List[str]


class TravelRiskRequest(BaseModel):
    origin: str
    destination: str
    waypoints: Optional[List[str]] = None
    transport_mode: str = "road"
    departure_time: Optional[datetime] = None


class TravelRiskResult(BaseModel):
    overall_risk: RiskLevel
    score: float
    risk_breakdown: Dict[str, Any]
    segments: List[Dict[str, Any]]
    incidents_along_route: List[Dict[str, Any]]
    safe_alternatives: List[Dict[str, Any]]
    recommendations: List[str]


class RiskHeatmapRequest(BaseModel):
    region: Optional[str] = None
    risk_type: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    resolution: str = "district"


class RiskForecastResult(BaseModel):
    predicted_risk: RiskLevel
    confidence: float
    time_horizon: str
    trend_direction: str
    key_drivers: List[str]
    scenarios: List[Dict[str, Any]]
    recommendations: List[str]


class RiskAlertResult(BaseModel):
    alert_type: str
    risk_level: RiskLevel
    title: str
    description: str
    affected_areas: List[str]
    severity: float
    recommended_actions: List[str]


class RiskRecommendation(BaseModel):
    recommendation: str
    priority: str
    risk_type: str
    rationale: str
    expected_impact: str
    implementation: List[str]


class RiskIntelligenceResponse(BaseModel):
    risk_id: str
    score: Optional[RiskScoreResult] = None
    regional: Optional[RegionalRiskResult] = None
    travel: Optional[TravelRiskResult] = None
    forecast: Optional[RiskForecastResult] = None
    alerts: Optional[List[RiskAlertResult]] = None
    recommendations: Optional[List[RiskRecommendation]] = None
    processing_time_ms: float
    model_used: str
