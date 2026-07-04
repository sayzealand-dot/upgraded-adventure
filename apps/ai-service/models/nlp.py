from sqlalchemy import Column, String, Text, Float, JSON, Enum as SAEnum, DateTime, ForeignKey
from models.base import Base, TimestampMixin
from config.constants import Language


class NLPAnalysisModel(TimestampMixin, Base):
    content_id = Column(String)
    content_type = Column(String(50))
    title = Column(String(500), nullable=True)
    content = Column(Text)
    language = Column(SAEnum(Language))
    detected_language = Column(String(10))
    language_confidence = Column(Float)
    tokens = Column(JSON, default=list)
    sentences = Column(JSON, default=list)
    entities = Column(JSON, default=list)
    relations = Column(JSON, default=list)
    topics = Column(JSON, default=list)
    keywords = Column(JSON, default=list)
    summary = Column(Text, nullable=True)
    sentiment_score = Column(Float, default=0.0)
    sentiment_label = Column(String(20), default="neutral")
    emotion_scores = Column(JSON, default=dict)
    intent = Column(String(100), nullable=True)
    intent_confidence = Column(Float, default=0.0)
    categories = Column(JSON, default=list)
    tags = Column(JSON, default=list)
    model_version = Column(String(50))
    processing_time_ms = Column(Float)
    raw_output = Column(JSON, nullable=True)


class EntityModel(TimestampMixin, Base):
    analysis_id = Column(String, ForeignKey("nlp_analysis.id"))
    text = Column(String(500))
    label = Column(String(100))
    entity_type = Column(String(100))
    confidence = Column(Float)
    start_pos = Column(SAEnum(Severity))
    end_pos = Column(SAEnum(Severity))
    normalized = Column(String(500), nullable=True)
    wikidata_id = Column(String(100), nullable=True)
    metadata_json = Column(JSON, default=dict)
    source_text = Column(Text, nullable=True)


class RelationModel(TimestampMixin, Base):
    analysis_id = Column(String, ForeignKey("nlp_analysis.id"))
    subject = Column(String(300))
    subject_type = Column(String(100))
    relation = Column(String(100))
    object = Column(String(300))
    object_type = Column(String(100))
    confidence = Column(Float)
    evidence = Column(Text, nullable=True)
    metadata_json = Column(JSON, default=dict)


class TranslationModel(TimestampMixin, Base):
    source_text = Column(Text)
    translated_text = Column(Text)
    source_language = Column(String(10))
    target_language = Column(String(10))
    confidence = Column(Float)
    model_used = Column(String(100))
    processing_time_ms = Column(Float)
    content_id = Column(String, nullable=True)
    content_type = Column(String(50), nullable=True)


class SummaryModel(TimestampMixin, Base):
    content_id = Column(String)
    content_type = Column(String(50))
    original_text = Column(Text)
    summary_text = Column(Text)
    summary_type = Column(String(50))
    compression_ratio = Column(Float)
    word_count_original = Column(SAEnum(Severity))
    word_count_summary = Column(SAEnum(Severity))
    key_sentences = Column(JSON, default=list)
    model_used = Column(String(100))
    processing_time_ms = Column(Float)
