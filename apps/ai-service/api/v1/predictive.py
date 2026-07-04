from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from api.deps import get_db
from services.predictive.service import PredictiveIntelligenceService
from schemas.predictive import PredictRequest, ForecastRequest, IncidentForecastRequest, ViolencePredictionRequest, ProtestPredictionRequest, ConflictPredictionRequest, MissionSuccessRequest

router = APIRouter()


@router.post("/predict")
async def predict(req: PredictRequest, db: AsyncSession = Depends(get_db)):
    svc = PredictiveIntelligenceService(db)
    return await svc.forecast_incidents(req.region or "Somalia", int(req.time_horizon.replace("d", "")))


@router.post("/forecast")
async def forecast(req: ForecastRequest, db: AsyncSession = Depends(get_db)):
    svc = PredictiveIntelligenceService(db)
    return await svc.forecast_incidents(req.region or "Somalia", req.horizon_days)


@router.post("/incidents")
async def forecast_incidents(req: IncidentForecastRequest, db: AsyncSession = Depends(get_db)):
    svc = PredictiveIntelligenceService(db)
    return await svc.forecast_incidents(req.region or "Somalia", req.horizon_days)


@router.post("/violence")
async def predict_violence(req: ViolencePredictionRequest, db: AsyncSession = Depends(get_db)):
    svc = PredictiveIntelligenceService(db)
    return await svc.predict_violence(req.region or "Somalia", req.lookahead_days)


@router.post("/protests")
async def predict_protests(req: ProtestPredictionRequest, db: AsyncSession = Depends(get_db)):
    svc = PredictiveIntelligenceService(db)
    return await svc.predict_protests(req.region or "Somalia", req.lookahead_days)


@router.post("/conflicts")
async def predict_conflicts(req: ConflictPredictionRequest, db: AsyncSession = Depends(get_db)):
    svc = PredictiveIntelligenceService(db)
    return await svc.predict_conflict(req.region or "Somalia", req.lookahead_days)


@router.post("/mission-success")
async def predict_mission_success(req: MissionSuccessRequest, db: AsyncSession = Depends(get_db)):
    svc = PredictiveIntelligenceService(db)
    return await svc.predict_mission_success(req.model_dump())


@router.get("/alerts/{region}")
async def predict_alerts(region: str, db: AsyncSession = Depends(get_db)):
    svc = PredictiveIntelligenceService(db)
    return await svc.predict_alerts(region)
