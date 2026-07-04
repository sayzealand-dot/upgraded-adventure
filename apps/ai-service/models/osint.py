from sqlalchemy import Column, String, Text, Float, JSON, Enum as SAEnum, DateTime, ForeignKey
from models.base import Base, TimestampMixin
from config.constants import SourceType, Severity


class OSINTSourceModel(TimestampMixin, Base):
    name = Column(String(200))
    source_type = Column(SAEnum(SourceType))
    url = Column(String(500), nullable=True)
    username = Column(String(200), nullable=True)
    platform = Column(String(100))
    reliability = Column(Float, default=0.5)
    credibility = Column(Float, default=0.5)
    last_collected = Column(DateTime(timezone=True), nullable=True)
    collection_frequency = Column(String(50), default="hourly")
    is_active = Column(SAEnum(Severity), default=True)
    config = Column(JSON, default=dict)
    tags = Column(JSON, default=list)


class OSINTCollection(TimestampMixin, Base):
    source_id = Column(String, ForeignKey("osint_sources.id"))
    source_type = Column(SAEnum(SourceType))
    platform = Column(String(100))
    author = Column(String(300), nullable=True)
    author_username = Column(String(200), nullable=True)
    content = Column(Text)
    content_type = Column(String(50))
    url = Column(String(500), nullable=True)
    published_at = Column(DateTime(timezone=True), nullable=True)
    collected_at = Column(DateTime(timezone=True))
    language = Column(String(10))
    region = Column(String(100), nullable=True)
    location = Column(JSON, nullable=True)
    sentiment = Column(Float, default=0.0)
    relevance_score = Column(Float, default=0.0)
    severity = Column(SAEnum(Severity), nullable=True)
    entities = Column(JSON, default=list)
    hashtags = Column(JSON, default=list)
    mentions = Column(JSON, default=list)
    media_urls = Column(JSON, default=list)
    engagement = Column(JSON, default=dict)
    classification = Column(JSON, default=dict)
    is_relevant = Column(SAEnum(Severity), default=True)
    hash = Column(String(64), unique=True)
    raw_data = Column(JSON, nullable=True)


class SourceReliabilityModel(TimestampMixin, Base):
    source_id = Column(String, ForeignKey("osint_sources.id"))
    source_name = Column(String(200))
    overall_score = Column(Float, default=0.5)
    accuracy_score = Column(Float, default=0.5)
    timeliness_score = Column(Float, default=0.5)
    completeness_score = Column(Float, default=0.5)
    objectivity_score = Column(Float, default=0.5)
    historical_accuracy = Column(Float, default=0.5)
    total_reports = Column(SAEnum(Severity), default=0)
    verified_reports = Column(SAEnum(Severity), default=0)
    false_reports = Column(SAEnum(Severity), default=0)
    factors = Column(JSON, default=dict)
    trend = Column(String(20), default="stable")
