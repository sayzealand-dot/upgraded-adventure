import time as time_module
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from api.deps import get_db
from services.incident.service import IncidentIntelligenceService
from schemas.incident import IncidentAnalyzeRequest, IncidentIntelligenceResponse

router = APIRouter()


@router.post("/detect")
async def detect_incident(req: IncidentAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    return await svc.detect_incident(f"{req.title} {req.description}")


@router.post("/classify")
async def classify_incident(req: IncidentAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    return await svc.classify_incident(req.title, req.description)


@router.post("/severity")
async def predict_severity(req: IncidentAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    return await svc.predict_severity(req.title, req.description)


@router.post("/priority")
async def score_priority(req: IncidentAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    return await svc.score_priority(req.model_dump())


@router.post("/deduplicate")
async def find_duplicates(req: IncidentAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    return await svc.find_duplicates(req.title, req.description)


@router.post("/correlate/{incident_id}")
async def correlate_incidents(incident_id: str, related_ids: list[str], db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    return await svc.correlate_incidents(incident_id, related_ids)


@router.post("/{incident_id}/verify")
async def verify_incident(incident_id: str, sources: list[str], db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    return await svc.verify_incident(incident_id, sources)


@router.get("/{incident_id}/timeline")
async def get_timeline(incident_id: str, db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    return await svc.reconstruct_timeline(incident_id)


@router.post("/{incident_id}/root-cause")
async def root_cause(incident_id: str, db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    return await svc.analyze_root_cause(incident_id)


@router.post("/{incident_id}/impact")
async def analyze_impact(incident_id: str, db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    return await svc.analyze_impact(incident_id)


@router.post("/{incident_id}/recommendations")
async def get_recommendations(incident_id: str, db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    return await svc.recommend_actions(incident_id)


@router.post("/analyze")
async def analyze_incident(req: IncidentAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = IncidentIntelligenceService(db)
    incident_id = req.incident_id or "unknown"
    processing_start = time_module.perf_counter()
    detection = await svc.detect_incident(f"{req.title} {req.description}")
    classification = await svc.classify_incident(req.title, req.description)
    severity_prediction = await svc.predict_severity(req.title, req.description)
    deduplication = await svc.find_duplicates(req.title, req.description)
    recommendations = await svc.recommend_actions(incident_id)
    processing_time_ms = round((time_module.perf_counter() - processing_start) * 1000)
    return IncidentIntelligenceResponse(
        incident_id=incident_id,
        detection=detection,
        classification=classification,
        severity_prediction=severity_prediction,
        deduplication=deduplication,
        recommendations=recommendations,
        processing_time_ms=processing_time_ms,
        model_used="safetrack-ai-v2",
        analysis_timestamp=datetime.now(timezone.utc).isoformat(),
    )
