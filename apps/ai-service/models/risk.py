from sqlalchemy import Column, String, Text, Float, JSON, Enum as SAEnum, DateTime, ForeignKey
from models.base import Base, TimestampMixin
from config.constants import RiskLevel


class RiskScoreModel(TimestampMixin, Base):
    entity_id = Column(String, nullable=True)
    entity_type = Column(String(50))
    risk_type = Column(String(100))
    risk_level = Column(SAEnum(RiskLevel))
    score = Column(Float)
    confidence = Column(Float, default=0.0)
    factors = Column(JSON, default=dict)
    components = Column(JSON, default=dict)
    trend = Column(String(20), default="stable")
    previous_score = Column(Float, nullable=True)
    score_change = Column(Float, default=0.0)
    region = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    recommended_actions = Column(JSON, default=list)


class RegionalRiskModel(TimestampMixin, Base):
    region = Column(String(100))
    district = Column(String(100), nullable=True)
    overall_risk = Column(SAEnum(RiskLevel))
    security_score = Column(Float)
    political_score = Column(Float)
    humanitarian_score = Column(Float)
    economic_score = Column(Float)
    components = Column(JSON, default=dict)
    trend = Column(String(20), default="stable")
    incident_density = Column(Float, default=0.0)
    recent_incidents = Column(JSON, default=list)
    active_threats = Column(JSON, default=list)
    population_impact = Column(JSON, default=dict)
    infrastructure_status = Column(JSON, default=dict)
    recommendations = Column(JSON, default=list)


class TravelRiskModel(TimestampMixin, Base):
    origin = Column(String(200))
    destination = Column(String(200))
    route = Column(JSON, default=list)
    transport_mode = Column(String(50))
    departure_time = Column(DateTime(timezone=True), nullable=True)
    arrival_time = Column(DateTime(timezone=True), nullable=True)
    overall_risk = Column(SAEnum(RiskLevel))
    risk_breakdown = Column(JSON, default=dict)
    incidents_along_route = Column(JSON, default=list)
    safe_alternatives = Column(JSON, default=list)
    recommendations = Column(JSON, default=list)
    score = Column(Float)


class RiskAlert(TimestampMixin, Base):
    risk_score_id = Column(String, ForeignKey("risk_scores.id"), nullable=True)
    region = Column(String(100), nullable=True)
    alert_type = Column(String(100))
    risk_level = Column(SAEnum(RiskLevel))
    title = Column(String(300))
    description = Column(Text)
    affected_areas = Column(JSON, default=list)
    affected_population = Column(JSON, default=dict)
    severity = Column(Float)
    is_active = Column(SAEnum(Severity), default=True)
    acknowledged = Column(SAEnum(Severity), default=False)
    acknowledged_by = Column(String, nullable=True)
    acknowledged_at = Column(DateTime(timezone=True), nullable=True)
    actions_taken = Column(JSON, default=list)
