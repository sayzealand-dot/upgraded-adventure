from sqlalchemy import Column, String, Text, Float, JSON, Enum as SAEnum, DateTime, ForeignKey
from models.base import Base, TimestampMixin
from config.constants import Severity, IncidentStatus


class IncidentModel(TimestampMixin, Base):
    title = Column(String(500))
    description = Column(Text)
    incident_type = Column(String(100))
    category = Column(String(100))
    subcategory = Column(String(100))
    severity = Column(SAEnum(Severity))
    status = Column(SAEnum(IncidentStatus), default=IncidentStatus.DETECTED)
    confidence_score = Column(Float, default=0.0)
    priority_score = Column(Float, default=0.0)
    location_lat = Column(Float, nullable=True)
    location_lng = Column(Float, nullable=True)
    location_address = Column(Text, nullable=True)
    region = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    city = Column(String(100), nullable=True)
    country = Column(String(100), default="Somalia")
    occurred_at = Column(DateTime(timezone=True), nullable=True)
    detected_at = Column(DateTime(timezone=True))
    verified_at = Column(DateTime(timezone=True), nullable=True)
    source_type = Column(String(50))
    source_id = Column(String, nullable=True)
    tags = Column(JSON, default=list)
    related_incident_ids = Column(JSON, default=list)
    parent_incident_id = Column(String, nullable=True)
    verification_status = Column(String(50), default="unverified")
    escalation_level = Column(String(50), default="none")
    impact_level = Column(String(50), nullable=True)
    affected_entities = Column(JSON, default=list)
    intelligence_gaps = Column(JSON, default=list)
    recommendations = Column(JSON, default=list)
    external_references = Column(JSON, default=list)
    raw_data = Column(JSON, nullable=True)
    hash = Column(String(64), unique=True, nullable=True)


class IncidentClassification(TimestampMixin, Base):
    incident_id = Column(String, ForeignKey("incidents.id"))
    classifier_name = Column(String(100))
    classification_type = Column(String(100))
    label = Column(String(200))
    confidence = Column(Float)
    probabilities = Column(JSON, default=dict)
    model_version = Column(String(50))
    features_used = Column(JSON, default=list)


class IncidentTimeline(TimestampMixin, Base):
    incident_id = Column(String, ForeignKey("incidents.id"))
    event_type = Column(String(100))
    description = Column(Text)
    timestamp = Column(DateTime(timezone=True))
    actor = Column(String(200), nullable=True)
    details = Column(JSON, default=dict)
    severity = Column(String(50), nullable=True)
