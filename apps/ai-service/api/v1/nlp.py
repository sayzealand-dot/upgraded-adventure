from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from api.deps import get_db
from services.nlp.service import NLPService
from schemas.nlp import NLPAnalyzeRequest, TranslationRequest, SummarizationRequest

router = APIRouter()


@router.post("/analyze")
async def analyze_text(req: NLPAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = NLPService(db)
    return await svc.analyze_text(req.text)


@router.post("/entities")
async def extract_entities(req: NLPAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = NLPService(db)
    return await svc.extract_entities(req.text)


@router.post("/sentiment")
async def analyze_sentiment(req: NLPAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = NLPService(db)
    return await svc.analyze_sentiment(req.text)


@router.post("/translate")
async def translate(req: TranslationRequest, db: AsyncSession = Depends(get_db)):
    svc = NLPService(db)
    return await svc.translate(req.text, req.target_language, req.source_language)


@router.post("/summarize")
async def summarize(req: SummarizationRequest, db: AsyncSession = Depends(get_db)):
    svc = NLPService(db)
    return await svc.summarize(req.text, req.max_length or 200, req.summary_type)


@router.post("/language")
async def detect_language(req: NLPAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = NLPService(db)
    return await svc.detect_language(req.text)


@router.post("/topics")
async def detect_topics(req: NLPAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = NLPService(db)
    return await svc.detect_topics(req.text)


@router.post("/keywords")
async def extract_keywords(req: NLPAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = NLPService(db)
    return await svc.extract_keywords(req.text)


@router.post("/relations")
async def extract_relations(req: NLPAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = NLPService(db)
    return await svc.extract_relations(req.text)


@router.post("/intent")
async def detect_intent(req: NLPAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = NLPService(db)
    return await svc.detect_intent(req.text)
