from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
from datetime import datetime


class BaseResponse(BaseModel):
    status: str = "success"
    message: str = ""


class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    page_size: int
    total_pages: int


class ErrorResponse(BaseModel):
    status: str = "error"
    message: str
    details: Optional[Dict[str, Any]] = None


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    model: str


class AnalysisRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=100000)
    language: Optional[str] = None
    context: Optional[Dict[str, Any]] = None
    options: Optional[Dict[str, Any]] = None


class AnalysisResponse(BaseModel):
    analysis_id: str
    results: Dict[str, Any]
    confidence: float
    processing_time_ms: float
    model_used: str


class BatchAnalysisRequest(BaseModel):
    texts: List[str] = Field(..., max_length=100)
    language: Optional[str] = None
    options: Optional[Dict[str, Any]] = None


class BatchAnalysisResponse(BaseModel):
    results: List[AnalysisResponse]
    total_processing_time_ms: float
