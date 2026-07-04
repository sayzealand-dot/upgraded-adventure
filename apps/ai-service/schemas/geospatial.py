from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
from datetime import datetime


class GeocodeRequest(BaseModel):
    query: str = Field(..., max_length=500)
    region: Optional[str] = None
    country: str = "Somalia"
    limit: int = 5


class ReverseGeocodeRequest(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


class GeocodeResult(BaseModel):
    formatted_address: str
    latitude: float
    longitude: float
    accuracy: float
    region: Optional[str] = None
    district: Optional[str] = None
    city: Optional[str] = None
    country: str
    bounding_box: Optional[List[float]] = None


class HeatmapRequest(BaseModel):
    region: Optional[str] = None
    incident_types: Optional[List[str]] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    resolution: str = "district"
    severity_filter: Optional[List[str]] = None


class HeatmapResult(BaseModel):
    name: str
    heatmap_type: str
    data_points: List[Dict[str, Any]]
    boundaries: Dict[str, Any]
    intensity_range: Dict[str, float]
    time_period: Dict[str, Optional[datetime]]


class ClusterRequest(BaseModel):
    region: Optional[str] = None
    incident_types: Optional[List[str]] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    cluster_radius_km: float = 5.0
    min_points: int = 3


class ClusterResult(BaseModel):
    clusters: List[Dict[str, Any]]
    cluster_count: int
    total_points: int
    parameters: Dict[str, Any]


class RouteSafetyRequest(BaseModel):
    origin_lat: float
    origin_lng: float
    dest_lat: float
    dest_lng: float
    waypoints: Optional[List[Dict[str, float]]] = None
    transport_mode: str = "road"


class RouteSafetyResult(BaseModel):
    overall_risk: str
    risk_score: float
    segments: List[Dict[str, Any]]
    safe_alternatives: List[Dict[str, Any]]
    incidents_near_route: List[Dict[str, Any]]
    recommendations: List[str]
    estimated_duration_minutes: Optional[float] = None
    estimated_distance_km: Optional[float] = None


class GeofenceRequest(BaseModel):
    name: str
    geometry_type: str
    coordinates: List[List[float]]
    region: Optional[str] = None
    district: Optional[str] = None
    risk_level: Optional[str] = None
    rules: Optional[Dict[str, Any]] = None


class GeofenceCheckResult(BaseModel):
    inside: bool
    geofence_name: Optional[str] = None
    risk_level: Optional[str] = None
    distance_to_boundary_m: Optional[float] = None


class GeospatialIntelligenceResponse(BaseModel):
    geocoding: Optional[GeocodeResult] = None
    heatmap: Optional[HeatmapResult] = None
    clusters: Optional[ClusterResult] = None
    route_safety: Optional[RouteSafetyResult] = None
    geofence_check: Optional[GeofenceCheckResult] = None
    processing_time_ms: float
    model_used: str
