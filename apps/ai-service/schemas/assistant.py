from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
from datetime import datetime


class ChatRequest(BaseModel):
    message: str = Field(..., max_length=10000)
    session_id: Optional[str] = None
    context: Optional[Dict[str, Any]] = None
    temperature: float = 0.7
    max_tokens: int = 2000


class ChatResponse(BaseModel):
    reply: str
    session_id: str
    confidence: float
    sources: List[Dict[str, Any]]
    citations: List[Dict[str, Any]]
    actions: List[Dict[str, Any]]
    processing_time_ms: float
    model_used: str


class BriefGenerateRequest(BaseModel):
    brief_type: str
    period: str
    region: Optional[str] = None
    include_sections: Optional[List[str]] = None
    audience: Optional[str] = None
    classification: Optional[str] = None
    language: str = "en"


class BriefGenerateResult(BaseModel):
    title: str
    summary: str
    sections: List[Dict[str, Any]]
    key_findings: List[str]
    recommendations: List[str]
    word_count: int
    model_used: str
    processing_time_ms: float


class ReportGenerateRequest(BaseModel):
    report_type: str
    title: str
    incident_ids: Optional[List[str]] = None
    threat_ids: Optional[List[str]] = None
    region: Optional[str] = None
    time_period: Optional[Dict[str, datetime]] = None
    sections: Optional[List[str]] = None
    format: str = "markdown"
    language: str = "en"
    audience: Optional[str] = None


class ReportGenerateResult(BaseModel):
    title: str
    content: Dict[str, Any]
    sections: List[Dict[str, Any]]
    sources: List[Dict[str, Any]]
    citations: List[Dict[str, Any]]
    word_count: int
    model_used: str
    processing_time_ms: float


class EmailDraftRequest(BaseModel):
    subject: str
    recipient: str
    context: Dict[str, Any]
    tone: str = "professional"
    language: str = "en"


class BlogGenerateRequest(BaseModel):
    topic: str
    keywords: List[str]
    target_audience: str
    tone: str = "professional"
    length: str = "medium"
    language: str = "en"


class WorkflowAutomationRequest(BaseModel):
    workflow_type: str
    trigger_event: str
    context: Dict[str, Any]
    options: Optional[Dict[str, Any]] = None


class DecisionSupportRequest(BaseModel):
    scenario: str
    options: List[Dict[str, Any]]
    constraints: Optional[List[str]] = None
    preferences: Optional[Dict[str, Any]] = None


class AssistantResponse(BaseModel):
    chat: Optional[ChatResponse] = None
    brief: Optional[BriefGenerateResult] = None
    report: Optional[ReportGenerateResult] = None
    email_draft: Optional[str] = None
    blog_post: Optional[str] = None
    workflow: Optional[Dict[str, Any]] = None
    decision: Optional[Dict[str, Any]] = None
    processing_time_ms: float
    model_used: str
