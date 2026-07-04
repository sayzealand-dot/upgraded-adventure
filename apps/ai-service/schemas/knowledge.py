from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List


class EmbeddingRequest(BaseModel):
    texts: List[str] = Field(..., max_length=100)
    model: Optional[str] = None
    normalize: bool = True


class EmbeddingResult(BaseModel):
    embeddings: List[List[float]]
    dimension: int
    model_used: str
    processing_time_ms: float


class SemanticSearchRequest(BaseModel):
    query: str
    index_name: str
    top_k: int = 10
    threshold: float = 0.0
    filters: Optional[Dict[str, Any]] = None


class SemanticSearchResult(BaseModel):
    results: List[Dict[str, Any]]
    total: int
    query: str
    processing_time_ms: float


class VectorSearchRequest(BaseModel):
    vector: List[float]
    index_name: str
    top_k: int = 10
    filters: Optional[Dict[str, Any]] = None


class RAGQueryRequest(BaseModel):
    question: str = Field(..., max_length=2000)
    context_ids: Optional[List[str]] = None
    domain: Optional[str] = None
    top_k: int = 5
    max_tokens: int = 1000
    temperature: float = 0.3


class RAGQueryResult(BaseModel):
    answer: str
    confidence: float
    sources: List[Dict[str, Any]]
    citations: List[Dict[str, Any]]
    context_used: List[str]
    processing_time_ms: float
    model_used: str


class KnowledgeGraphQueryRequest(BaseModel):
    query: str
    graph_name: Optional[str] = None
    max_depth: int = 3
    limit: int = 50


class KnowledgeGraphQueryResult(BaseModel):
    nodes: List[Dict[str, Any]]
    edges: List[Dict[str, Any]]
    paths: Optional[List[List[str]]] = None
    query_time_ms: float


class QuestionAnswerRequest(BaseModel):
    question: str
    domain: Optional[str] = None
    context: Optional[str] = None
    temperature: float = 0.3
    max_tokens: int = 500


class QuestionAnswerResult(BaseModel):
    answer: str
    confidence: float
    sources: List[Dict[str, Any]]
    citations: List[Dict[str, Any]]
    model_used: str
    processing_time_ms: float


class KnowledgeIntelligenceResponse(BaseModel):
    embeddings: Optional[EmbeddingResult] = None
    search_results: Optional[SemanticSearchResult] = None
    rag_result: Optional[RAGQueryResult] = None
    graph_result: Optional[KnowledgeGraphQueryResult] = None
    qa_result: Optional[QuestionAnswerResult] = None
    processing_time_ms: float
    model_used: str
