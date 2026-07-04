from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from api.deps import get_db
from services.geospatial.service import GeospatialIntelligenceService
from schemas.geospatial import GeocodeRequest, ReverseGeocodeRequest, HeatmapRequest, ClusterRequest, RouteSafetyRequest

router = APIRouter()


@router.post("/geocode")
async def geocode(req: GeocodeRequest, db: AsyncSession = Depends(get_db)):
    svc = GeospatialIntelligenceService(db)
    return await svc.geocode(req.query, req.country)


@router.post("/reverse-geocode")
async def reverse_geocode(req: ReverseGeocodeRequest, db: AsyncSession = Depends(get_db)):
    svc = GeospatialIntelligenceService(db)
    return await svc.reverse_geocode(req.latitude, req.longitude)


@router.post("/heatmap")
async def generate_heatmap(incidents: list[dict], db: AsyncSession = Depends(get_db)):
    svc = GeospatialIntelligenceService(db)
    return await svc.generate_heatmap(incidents)


@router.post("/clusters")
async def detect_clusters(incidents: list[dict], radius_km: float = 5.0, db: AsyncSession = Depends(get_db)):
    svc = GeospatialIntelligenceService(db)
    return await svc.detect_clusters(incidents, radius_km)


@router.post("/route/safety")
async def route_safety(req: RouteSafetyRequest, db: AsyncSession = Depends(get_db)):
    svc = GeospatialIntelligenceService(db)
    origin = {"lat": req.origin_lat, "lng": req.origin_lng}
    dest = {"lat": req.dest_lat, "lng": req.dest_lng}
    return await svc.recommend_safe_route(origin, dest)


@router.post("/geofence/check")
async def check_geofence(latitude: float, longitude: float, geofences: list[dict] = [], db: AsyncSession = Depends(get_db)):
    svc = GeospatialIntelligenceService(db)
    return await svc.check_geofence(latitude, longitude, geofences)
