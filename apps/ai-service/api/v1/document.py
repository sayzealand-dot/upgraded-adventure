from fastapi import APIRouter, Depends, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from api.deps import get_db
from services.document.service import DocumentIntelligenceService
from schemas.document import DocumentProcessRequest

router = APIRouter()


@router.post("/process")
async def process_document(req: DocumentProcessRequest, db: AsyncSession = Depends(get_db)):
    svc = DocumentIntelligenceService(db)
    result = await svc.analyze_pdf(b"")
    classification = await svc.classify_document(req.filename)
    return {"document_id": "new", "ocr": None, "metadata": None, "classification": classification, "text_content": result.get("text"), "processing_time_ms": 0, "model_used": "safetrack-ai-v2"}


@router.post("/ocr")
async def ocr_document(file: UploadFile = File(...), db: AsyncSession = Depends(get_db)):
    svc = DocumentIntelligenceService(db)
    content = await file.read()
    result = await svc.perform_ocr(content, file.filename)
    return result


@router.post("/classify")
async def classify_document(text: str, db: AsyncSession = Depends(get_db)):
    svc = DocumentIntelligenceService(db)
    return await svc.classify_document(text)


@router.post("/metadata")
async def extract_metadata(text: str, filename: str = "", db: AsyncSession = Depends(get_db)):
    svc = DocumentIntelligenceService(db)
    return await svc.extract_metadata(text, filename)


@router.post("/tables")
async def extract_tables(text: str, db: AsyncSession = Depends(get_db)):
    svc = DocumentIntelligenceService(db)
    return await svc.extract_tables(text)


@router.post("/validate")
async def validate_report(text: str, db: AsyncSession = Depends(get_db)):
    svc = DocumentIntelligenceService(db)
    return await svc.validate_report(text)


@router.post("/tags")
async def auto_tag(text: str, db: AsyncSession = Depends(get_db)):
    svc = DocumentIntelligenceService(db)
    return await svc.auto_tag(text)
