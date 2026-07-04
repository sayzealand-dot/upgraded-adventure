from sqlalchemy import Column, String, Text, Float, JSON, Enum as SAEnum, DateTime
from models.base import Base, TimestampMixin


class AssistantSession(TimestampMixin, Base):
    user_id = Column(String)
    title = Column(String(300), nullable=True)
    session_type = Column(String(100))
    context = Column(JSON, default=dict)
    messages_count = Column(SAEnum(Severity), default=0)
    is_active = Column(SAEnum(Severity), default=True)
    metadata_json = Column(JSON, default=dict)
    expires_at = Column(DateTime(timezone=True), nullable=True)


class AssistantMessage(TimestampMixin, Base):
    session_id = Column(String, ForeignKey("assistant_sessions.id"))
    role = Column(String(50))
    content = Column(Text)
    content_type = Column(String(50), default="text")
    confidence = Column(Float, nullable=True)
    sources = Column(JSON, default=list)
    citations = Column(JSON, default=list)
    actions = Column(JSON, default=list)
    metadata_json = Column(JSON, default=dict)
    token_count = Column(SAEnum(Severity), nullable=True)
    processing_time_ms = Column(Float, nullable=True)


class BriefModel(TimestampMixin, Base):
    brief_type = Column(String(50))
    title = Column(String(500))
    summary = Column(Text)
    content = Column(JSON, default=dict)
    sections = Column(JSON, default=list)
    period_start = Column(DateTime(timezone=True))
    period_end = Column(DateTime(timezone=True))
    generated_by = Column(String(100))
    model_used = Column(String(100))
    status = Column(String(50), default="draft")
    reviewed_by = Column(String, nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    audience = Column(String(100), nullable=True)
    classification = Column(String(50), nullable=True)
    tags = Column(JSON, default=list)
    related_incidents = Column(JSON, default=list)
    related_threats = Column(JSON, default=list)
    key_findings = Column(JSON, default=list)
    recommendations = Column(JSON, default=list)


class ReportModel(TimestampMixin, Base):
    report_type = Column(String(100))
    title = Column(String(500))
    subtitle = Column(String(500), nullable=True)
    content = Column(JSON, default=dict)
    sections = Column(JSON, default=list)
    format = Column(String(50), default="markdown")
    generated_by = Column(String(100))
    model_used = Column(String(100))
    status = Column(String(50), default="draft")
    language = Column(String(10), default="en")
    tags = Column(JSON, default=list)
    sources = Column(JSON, default=list)
    citations = Column(JSON, default=list)
    data_visualizations = Column(JSON, default=list)
    target_audience = Column(String(200), nullable=True)
    classification = Column(String(50), nullable=True)
    reviewed_by = Column(String, nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    published_at = Column(DateTime(timezone=True), nullable=True)
