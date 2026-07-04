from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
from datetime import datetime
from config.constants import RiskLevel


class PredictRequest(BaseModel):
    prediction_type: str
    entity_id: Optional[str] = None
    entity_type: Optional[str] = None
    region: Optional[str] = None
    district: Optional[str] = None
    features: Optional[Dict[str, Any]] = None
    time_horizon: str = "30d"
    options: Optional[Dict[str, Any]] = None


class ForecastRequest(BaseModel):
    forecast_type: str
    region: Optional[str] = None
    metric: Optional[str] = None
    horizon_days: int = 30
    historical_days: int = 365
    options: Optional[Dict[str, Any]] = None


class PredictionResult(BaseModel):
    predicted_value: Any
    confidence: float
    probability: float
    risk_level: Optional[RiskLevel] = None
    time_horizon: str
    valid_from: datetime
    valid_until: Optional[datetime] = None
    feature_importance: Dict[str, float]
    scenarios: List[Dict[str, Any]]
    recommendations: List[str]


class ForecastResult(BaseModel):
    forecast_type: str
    region: Optional[str] = None
    predictions: List[Dict[str, Any]]
    trend: str
    confidence_interval: Dict[str, List[float]]
    anomalies: List[Dict[str, Any]]
    seasonality: Optional[Dict[str, Any]] = None
    model_metrics: Optional[Dict[str, float]] = None


class AlertPredictionResult(BaseModel):
    alert_type: str
    predicted_risk: RiskLevel
    probability: float
    time_to_event_hours: Optional[float] = None
    expected_impact: Dict[str, Any]
    triggers: List[str]
    recommended_actions: List[str]


class IncidentForecastRequest(BaseModel):
    region: Optional[str] = None
    district: Optional[str] = None
    incident_types: Optional[List[str]] = None
    horizon_days: int = 30
    include_seasonality: bool = True


class ViolencePredictionRequest(BaseModel):
    region: Optional[str] = None
    district: Optional[str] = None
    lookahead_days: int = 7
    risk_factors: Optional[Dict[str, Any]] = None


class ProtestPredictionRequest(BaseModel):
    region: Optional[str] = None
    city: Optional[str] = None
    lookahead_days: int = 3
    social_indicators: Optional[Dict[str, Any]] = None


class ConflictPredictionRequest(BaseModel):
    region: Optional[str] = None
    actors: Optional[List[str]] = None
    lookahead_days: int = 14
    escalation_factors: Optional[List[str]] = None


class MissionSuccessRequest(BaseModel):
    mission_type: str
    region: str
    personnel_count: int
    duration_days: int
    objectives: List[str]
    risk_factors: Optional[Dict[str, Any]] = None


class PredictiveIntelligenceResponse(BaseModel):
    prediction_id: str
    prediction: Optional[PredictionResult] = None
    forecast: Optional[ForecastResult] = None
    alert_prediction: Optional[AlertPredictionResult] = None
    scenarios: Optional[List[Dict[str, Any]]] = None
    processing_time_ms: float
    model_used: str
