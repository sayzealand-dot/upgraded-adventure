from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from api.deps import get_db
from services.knowledge.service import KnowledgeIntelligenceService
from schemas.knowledge import EmbeddingRequest, SemanticSearchRequest, RAGQueryRequest, KnowledgeGraphQueryRequest, QuestionAnswerRequest

router = APIRouter()


@router.post("/embeddings")
async def generate_embeddings(req: EmbeddingRequest, db: AsyncSession = Depends(get_db)):
    svc = KnowledgeIntelligenceService(db)
    return await svc.generate_embeddings(req.texts, req.model)


@router.post("/search")
async def semantic_search(req: SemanticSearchRequest, db: AsyncSession = Depends(get_db)):
    svc = KnowledgeIntelligenceService(db)
    return await svc.semantic_search(req.query, req.index_name, req.top_k)


@router.post("/rag")
async def rag_query(req: RAGQueryRequest, db: AsyncSession = Depends(get_db)):
    svc = KnowledgeIntelligenceService(db)
    return await svc.run_rag(req.question, req.context_ids)


@router.post("/qa")
async def question_answer(req: QuestionAnswerRequest, db: AsyncSession = Depends(get_db)):
    svc = KnowledgeIntelligenceService(db)
    return await svc.answer_question(req.question, req.context)


@router.post("/graph/query")
async def query_knowledge_graph(req: KnowledgeGraphQueryRequest, db: AsyncSession = Depends(get_db)):
    svc = KnowledgeIntelligenceService(db)
    return await svc.query_knowledge_graph(req.query, req.graph_name)


@router.post("/cross-reason")
async def cross_reason(question: str, document_ids: list[str], db: AsyncSession = Depends(get_db)):
    svc = KnowledgeIntelligenceService(db)
    return await svc.cross_document_reasoning(question, document_ids)
