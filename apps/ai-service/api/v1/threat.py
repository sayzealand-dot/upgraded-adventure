from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from api.deps import get_db
from services.threat.service import ThreatIntelligenceService
from schemas.threat import ThreatAnalyzeRequest

router = APIRouter()


@router.post("/detect")
async def detect_threat(req: ThreatAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = ThreatIntelligenceService(db)
    return await svc.detect_threat(req.text)


@router.post("/analyze")
async def analyze_threat(req: ThreatAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = ThreatIntelligenceService(db)
    return await svc.detect_threat(req.text)


@router.post("/iocs")
async def analyze_iocs(req: ThreatAnalyzeRequest, db: AsyncSession = Depends(get_db)):
    svc = ThreatIntelligenceService(db)
    return await svc.analyze_iocs(req.text)


@router.get("/actors/{actor_id}")
async def get_actor_profile(actor_id: str, db: AsyncSession = Depends(get_db)):
    svc = ThreatIntelligenceService(db)
    return await svc.profile_actor(actor_id)


@router.post("/campaigns/detect")
async def detect_campaign(threats: list[dict], db: AsyncSession = Depends(get_db)):
    svc = ThreatIntelligenceService(db)
    result = await svc.detect_campaign(threats)
    return result or {"campaign": None, "message": "No campaign detected"}


@router.post("/forecast")
async def forecast_threats(region: str, days: int = 30, db: AsyncSession = Depends(get_db)):
    svc = ThreatIntelligenceService(db)
    return await svc.forecast_threats(region, days)


@router.post("/emerging")
async def detect_emerging(texts: list[str], db: AsyncSession = Depends(get_db)):
    svc = ThreatIntelligenceService(db)
    return await svc.detect_emerging_threats(texts)


@router.get("/{threat_id}/recommendations")
async def get_threat_recommendations(threat_id: str, db: AsyncSession = Depends(get_db)):
    svc = ThreatIntelligenceService(db)
    return await svc.recommend_threat_actions(threat_id)
