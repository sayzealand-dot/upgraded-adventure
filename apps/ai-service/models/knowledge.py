from sqlalchemy import Column, String, Text, Float, JSON, Enum as SAEnum, DateTime, ForeignKey
from models.base import Base, TimestampMixin


class EmbeddingModel(TimestampMixin, Base):
    content_id = Column(String)
    content_type = Column(String(50))
    embedding_model = Column(String(100))
    vector_dimension = Column(SAEnum(Severity))
    chunk_index = Column(SAEnum(Severity), default=0)
    chunk_text = Column(Text, nullable=True)
    metadata_json = Column(JSON, default=dict)
    is_active = Column(SAEnum(Severity), default=True)


class KnowledgeGraphModel(TimestampMixin, Base):
    name = Column(String(300))
    graph_type = Column(String(100))
    description = Column(Text, nullable=True)
    nodes = Column(JSON, default=list)
    edges = Column(JSON, default=list)
    node_count = Column(SAEnum(Severity), default=0)
    edge_count = Column(SAEnum(Severity), default=0)
    domain = Column(String(100))
    version = Column(String(50))
    metadata_json = Column(JSON, default=dict)


class CitationModel(TimestampMixin, Base):
    content_id = Column(String)
    content_type = Column(String(50))
    cited_text = Column(Text)
    source_title = Column(String(500))
    source_url = Column(String(500), nullable=True)
    source_type = Column(String(100))
    relevance_score = Column(Float)
    confidence = Column(Float)
    page_number = Column(SAEnum(Severity), nullable=True)
    citation_text = Column(Text, nullable=True)
    metadata_json = Column(JSON, default=dict)


class QARecord(TimestampMixin, Base):
    question = Column(Text)
    answer = Column(Text)
    confidence = Column(Float)
    context_used = Column(Text, nullable=True)
    sources = Column(JSON, default=list)
    citations = Column(JSON, default=list)
    question_type = Column(String(100))
    domain = Column(String(100), nullable=True)
    feedback_score = Column(Float, nullable=True)
    user_id = Column(String, nullable=True)
    session_id = Column(String, nullable=True)
    model_used = Column(String(100))
    processing_time_ms = Column(Float)
