from sqlalchemy import Column, String, Text, Float, JSON, Enum as SAEnum, DateTime, ForeignKey
from models.base import Base, TimestampMixin
from config.constants import DocumentType


class DocumentModel(TimestampMixin, Base):
    filename = Column(String(500))
    original_filename = Column(String(500))
    file_path = Column(String(500))
    file_size = Column(SAEnum(Severity))
    mime_type = Column(String(100))
    doc_type = Column(SAEnum(DocumentType))
    title = Column(String(500), nullable=True)
    author = Column(String(300), nullable=True)
    content_text = Column(Text, nullable=True)
    ocr_text = Column(Text, nullable=True)
    extracted_metadata = Column(JSON, default=dict)
    page_count = Column(SAEnum(Severity), nullable=True)
    language = Column(String(10), nullable=True)
    confidence = Column(Float, default=0.0)
    tags = Column(JSON, default=list)
    categories = Column(JSON, default=list)
    entities = Column(JSON, default=list)
    hash = Column(String(64), unique=True)
    external_id = Column(String, nullable=True)


class DocumentOCRMeta(TimestampMixin, Base):
    document_id = Column(String, ForeignKey("documents.id"))
    page_number = Column(SAEnum(Severity))
    raw_text = Column(Text)
    confidence = Column(Float)
    bounding_boxes = Column(JSON, default=list)
    detected_language = Column(String(10), nullable=True)
    ocr_engine = Column(String(50))
    processing_time_ms = Column(Float)
    image_path = Column(String(500), nullable=True)


class DocumentClassification(TimestampMixin, Base):
    document_id = Column(String, ForeignKey("documents.id"))
    classifier = Column(String(100))
    category = Column(String(200))
    confidence = Column(Float)
    subcategories = Column(JSON, default=list)
    probabilities = Column(JSON, default=dict)
    model_version = Column(String(50))


class TableExtraction(TimestampMixin, Base):
    document_id = Column(String, ForeignKey("documents.id"))
    page_number = Column(SAEnum(Severity))
    table_index = Column(SAEnum(Severity))
    headers = Column(JSON, default=list)
    rows = Column(JSON, default=list)
    confidence = Column(Float)
    format = Column(String(50))
