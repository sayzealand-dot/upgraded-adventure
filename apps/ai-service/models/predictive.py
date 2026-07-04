from sqlalchemy import Column, String, Text, Float, JSON, Enum as SAEnum, DateTime
from models.base import Base, TimestampMixin
from config.constants import RiskLevel


class PredictionModel(TimestampMixin, Base):
    prediction_type = Column(String(100))
    entity_id = Column(String, nullable=True)
    entity_type = Column(String(50))
    predicted_value = Column(JSON)
    confidence = Column(Float)
    probability = Column(Float)
    risk_level = Column(SAEnum(RiskLevel), nullable=True)
    time_horizon = Column(String(50))
    prediction_date = Column(DateTime(timezone=True))
    valid_from = Column(DateTime(timezone=True))
    valid_until = Column(DateTime(timezone=True), nullable=True)
    features_used = Column(JSON, default=list)
    feature_importance = Column(JSON, default=dict)
    model_name = Column(String(100))
    model_version = Column(String(50))
    region = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    scenario_analysis = Column(JSON, default=dict)
    alternatives = Column(JSON, default=list)
    recommendations = Column(JSON, default=list)
    actual_outcome = Column(JSON, nullable=True)
    accuracy_score = Column(Float, nullable=True)


class ForecastModel(TimestampMixin, Base):
    forecast_type = Column(String(100))
    region = Column(String(100), nullable=True)
    time_series = Column(JSON, default=list)
    predicted_trend = Column(String(50))
    confidence_interval = Column(JSON, default=dict)
    seasonality = Column(JSON, nullable=True)
    anomalies = Column(JSON, default=list)
    model_name = Column(String(100))
    model_version = Column(String(50))
    horizon_days = Column(SAEnum(Severity))
    data_points_used = Column(SAEnum(Severity))
    mape = Column(Float, nullable=True)
    rmse = Column(Float, nullable=True)
    parameters = Column(JSON, default=dict)


class AlertPredictionModel(TimestampMixin, Base):
    alert_type = Column(String(100))
    region = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    predicted_risk = Column(SAEnum(RiskLevel))
    probability = Column(Float)
    time_to_event_hours = Column(Float, nullable=True)
    expected_impact = Column(JSON, default=dict)
    triggers = Column(JSON, default=list)
    recommended_actions = Column(JSON, default=list)
    model_name = Column(String(100))
    is_triggered = Column(SAEnum(Severity), default=False)
    triggered_at = Column(DateTime(timezone=True), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
