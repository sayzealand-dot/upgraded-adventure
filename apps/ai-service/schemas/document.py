from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
from config.constants import DocumentType


class DocumentProcessRequest(BaseModel):
    filename: str
    file_url: Optional[str] = None
    file_content: Optional[str] = None
    doc_type: Optional[DocumentType] = None
    options: Optional[Dict[str, Any]] = None


class OCRResult(BaseModel):
    text: str
    confidence: float
    pages: List[Dict[str, Any]]
    detected_language: Optional[str] = None
    ocr_engine: str
    processing_time_ms: float


class DocumentMetadata(BaseModel):
    title: Optional[str] = None
    author: Optional[str] = None
    created_date: Optional[str] = None
    page_count: Optional[int] = None
    language: Optional[str] = None
    keywords: List[str] = []
    additional: Dict[str, Any] = {}


class FormExtractionResult(BaseModel):
    fields: List[Dict[str, Any]]
    confidence: float
    form_type: Optional[str] = None


class TableExtractionResult(BaseModel):
    tables: List[Dict[str, Any]]
    table_count: int
    confidence: float


class DocumentComparisonResult(BaseModel):
    similarity_score: float
    differences: List[Dict[str, Any]]
    common_sections: List[str]
    unique_sections: List[Dict[str, str]]


class SmartSearchResult(BaseModel):
    document_id: str
    title: str
    snippet: str
    relevance_score: float
    page_number: Optional[int] = None
    highlights: List[str]


class DocumentIntelligenceResponse(BaseModel):
    document_id: str
    ocr: Optional[OCRResult] = None
    metadata: Optional[DocumentMetadata] = None
    classification: Optional[Dict[str, Any]] = None
    form_extraction: Optional[FormExtractionResult] = None
    tables: Optional[TableExtractionResult] = None
    text_content: Optional[str] = None
    entities: Optional[List[Dict[str, Any]]] = None
    summary: Optional[str] = None
    tags: Optional[List[str]] = None
    processing_time_ms: float
    model_used: str
