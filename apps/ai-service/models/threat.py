from sqlalchemy import Column, String, Text, Float, JSON, Enum as SAEnum, DateTime, ForeignKey
from models.base import Base, TimestampMixin
from config.constants import Severity, ThreatActorType


class ThreatModel(TimestampMixin, Base):
    name = Column(String(300))
    description = Column(Text)
    threat_type = Column(String(100))
    category = Column(String(100))
    severity = Column(SAEnum(Severity))
    confidence = Column(Float, default=0.0)
    status = Column(String(50), default="active")
    region = Column(String(100), nullable=True)
    country = Column(String(100), default="Somalia")
    first_observed = Column(DateTime(timezone=True))
    last_observed = Column(DateTime(timezone=True))
    indicators = Column(JSON, default=list)
    targets = Column(JSON, default=list)
    tactics = Column(JSON, default=list)
    techniques = Column(JSON, default=list)
    actor_id = Column(String, ForeignKey("threat_actors.id"), nullable=True)
    campaign_id = Column(String, ForeignKey("campaigns.id"), nullable=True)
    related_threat_ids = Column(JSON, default=list)
    mitre_mappings = Column(JSON, default=list)
    intelligence_gaps = Column(JSON, default=list)
    recommendations = Column(JSON, default=list)
    source = Column(String(200), nullable=True)
    hash = Column(String(64), unique=True, nullable=True)


class ThreatActorModel(TimestampMixin, Base):
    name = Column(String(300), unique=True)
    aliases = Column(JSON, default=list)
    actor_type = Column(SAEnum(ThreatActorType))
    description = Column(Text)
    motivation = Column(Text, nullable=True)
    capabilities = Column(JSON, default=list)
    tools = Column(JSON, default=list)
    techniques = Column(JSON, default=list)
    targets = Column(JSON, default=list)
    regions = Column(JSON, default=list)
    first_seen = Column(DateTime(timezone=True), nullable=True)
    last_seen = Column(DateTime(timezone=True), nullable=True)
    confidence = Column(Float, default=0.0)
    attributed_to = Column(String(200), nullable=True)
    associated_actor_ids = Column(JSON, default=list)
    profile = Column(JSON, default=dict)


class CampaignModel(TimestampMixin, Base):
    name = Column(String(300))
    description = Column(Text)
    campaign_type = Column(String(100))
    status = Column(String(50), default="active")
    start_date = Column(DateTime(timezone=True))
    end_date = Column(DateTime(timezone=True), nullable=True)
    region = Column(String(100), nullable=True)
    actor_id = Column(String, ForeignKey("threat_actors.id"), nullable=True)
    objectives = Column(JSON, default=list)
    tactics = Column(JSON, default=list)
    incidents = Column(JSON, default=list)
    confidence = Column(Float, default=0.0)
    intelligence_gaps = Column(JSON, default=list)


class IOCModel(TimestampMixin, Base):
    value = Column(String(500))
    ioc_type = Column(String(50))
    threat_type = Column(String(100), nullable=True)
    severity = Column(SAEnum(Severity))
    confidence = Column(Float, default=0.0)
    first_seen = Column(DateTime(timezone=True))
    last_seen = Column(DateTime(timezone=True))
    source = Column(String(200))
    tags = Column(JSON, default=list)
    related_threat_ids = Column(JSON, default=list)
    is_active = Column(SAEnum(Severity), default=True)
    hash = Column(String(64), unique=True)


class MITREMapping(TimestampMixin, Base):
    threat_id = Column(String, ForeignKey("threats.id"))
    tactic = Column(String(100))
    technique_id = Column(String(50))
    technique_name = Column(String(200))
    sub_technique = Column(String(200), nullable=True)
    confidence = Column(Float, default=1.0)
    description = Column(Text, nullable=True)
    mitigations = Column(JSON, default=list)
