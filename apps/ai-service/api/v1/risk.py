from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from api.deps import get_db
from services.risk.service import RiskIntelligenceService
from schemas.risk import RiskScoreRequest, TravelRiskRequest, RiskHeatmapRequest

router = APIRouter()


@router.post("/score")
async def calculate_risk(req: RiskScoreRequest, db: AsyncSession = Depends(get_db)):
    svc = RiskIntelligenceService(db)
    return await svc.calculate_dynamic_risk({"factors": req.factors or {}, "region": req.region})


@router.get("/regional/{region}")
async def regional_risk(region: str, db: AsyncSession = Depends(get_db)):
    svc = RiskIntelligenceService(db)
    return await svc.predict_regional_risk(region)


@router.post("/travel")
async def travel_risk(req: TravelRiskRequest, db: AsyncSession = Depends(get_db)):
    svc = RiskIntelligenceService(db)
    return await svc.assess_travel_risk(req.origin, req.destination, req.transport_mode)


@router.post("/heatmap")
async def risk_heatmap(req: RiskHeatmapRequest, db: AsyncSession = Depends(get_db)):
    svc = RiskIntelligenceService(db)
    return await svc.generate_risk_heatmap(req.region)


@router.post("/forecast")
async def forecast_risk(region: str, days: int = 30, db: AsyncSession = Depends(get_db)):
    svc = RiskIntelligenceService(db)
    return await svc.forecast_risk(region, days)


@router.get("/alerts/{region}")
async def risk_alerts(region: str, db: AsyncSession = Depends(get_db)):
    svc = RiskIntelligenceService(db)
    return await svc.generate_risk_alerts(region)
