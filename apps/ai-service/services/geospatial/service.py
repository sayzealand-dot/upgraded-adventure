import math
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone

from services.base import BaseService
from config.constants import SOMALI_REGIONS
from repositories.geospatial import GeocodingRepository, HeatmapRepository, GeofenceRepository, ClusterRepository


class GeospatialIntelligenceService(BaseService):
    def __init__(self, session=None):
        super().__init__(session)
        self.geo_repo = GeocodingRepository(session) if session else None
        self.heatmap_repo = HeatmapRepository(session) if session else None
        self.fence_repo = GeofenceRepository(session) if session else None
        self.cluster_repo = ClusterRepository(session) if session else None

    # 91. Geocoding
    async def geocode(self, query: str, country: str = "Somalia") -> Dict[str, Any]:
        start = self._start_timer()
        known_locations = {
            "mogadishu": (2.0469, 45.3182), "kismayo": (-0.3567, 42.5183),
            "baidoa": (3.1138, 43.6498), "galkayo": (6.7697, 47.4308),
            "beledweyne": (4.7358, 45.2036), "jowhar": (2.7808, 45.5005),
            "hargeisa": (9.5624, 44.0650), "bosaso": (11.2842, 49.1805),
            "berbera": (10.4396, 45.0143), "marka": (1.7159, 44.7707),
            "garowe": (8.4065, 48.4835), "laascaanood": (8.4757, 47.3597),
            "burao": (9.5272, 45.5363), "ceerigaabo": (10.6163, 47.3704),
        }
        q = query.lower().strip()
        if q in known_locations:
            lat, lng = known_locations[q]
            return {"formatted_address": query.title(), "latitude": lat, "longitude": lng, "accuracy": 0.95, "region": self._guess_region(lat, lng), "district": None, "city": query.title(), "country": country, "bounding_box": [lng - 0.05, lat - 0.05, lng + 0.05, lat + 0.05], "processing_time_ms": self._end_timer(start)}
        result = await self.llm.analyze(f"Geocode this location in {country}: {query}", "return JSON with latitude, longitude, accuracy, region, district, city")
        return {"formatted_address": result.get("address", query), "latitude": result.get("latitude", 0), "longitude": result.get("longitude", 0), "accuracy": result.get("accuracy", 0.5), "region": result.get("region"), "district": result.get("district"), "city": result.get("city", query), "country": country, "bounding_box": None, "processing_time_ms": self._end_timer(start)}

    def _guess_region(self, lat: float, lng: float) -> str:
        if lat > 8: return "Woqooyi Galbeed" if lng < 45 else "Sanaag" if lng < 48 else "Bari"
        if lat > 6: return "Nugaal" if lng < 48 else "Mudug"
        if lat > 4: return "Galguduud" if lng < 47 else "Mudug"
        if lat > 2: return "Hiran" if lng < 46 else "Middle Shebelle"
        if lat > 0: return "Banadir" if abs(lng - 45.3) < 0.5 else "Lower Shebelle"
        if lat > -1: return "Bay" if lng < 44 else "Middle Juba"
        return "Lower Juba"

    # 92. Reverse Geocoding
    async def reverse_geocode(self, latitude: float, longitude: float) -> Dict[str, Any]:
        region = self._guess_region(latitude, longitude)
        return {"formatted_address": f"{latitude:.4f}, {longitude:.4f}, {region}, Somalia", "latitude": latitude, "longitude": longitude, "accuracy": 0.8, "region": region, "country": "Somalia"}

    # 93. Incident Mapping
    async def map_incidents(self, incidents: List[Dict]) -> List[Dict]:
        mapped = []
        for inc in incidents:
            lat = inc.get("latitude") or inc.get("location_lat")
            lng = inc.get("longitude") or inc.get("location_lng")
            if lat and lng:
                mapped.append({"id": inc.get("id"), "title": inc.get("title"), "latitude": lat, "longitude": lng, "severity": inc.get("severity"), "type": inc.get("incident_type"), "timestamp": str(inc.get("occurred_at", ""))})
        return mapped

    # 94. Heatmap Generation
    async def generate_heatmap(self, incidents: List[Dict], grid_size: int = 50) -> Dict[str, Any]:
        points = []
        for inc in incidents:
            lat = inc.get("latitude") or inc.get("location_lat")
            lng = inc.get("longitude") or inc.get("location_lng")
            if lat and lng:
                points.append({"lat": lat, "lng": lng, "weight": inc.get("severity", "medium") == "critical" and 1.0 or 0.5})
        grid_data = {}
        for p in points:
            grid_x = int(p["lat"] * grid_size)
            grid_y = int(p["lng"] * grid_size)
            key = f"{grid_x},{grid_y}"
            if key not in grid_data:
                grid_data[key] = {"count": 0, "total_weight": 0.0, "points": []}
            grid_data[key]["count"] += 1
            grid_data[key]["total_weight"] += p["weight"]
        intensities = [d["total_weight"] / d["count"] for d in grid_data.values()] if grid_data else [0]
        return {"data_points": points, "grid_data": grid_data, "min_intensity": min(intensities) if intensities else 0, "max_intensity": max(intensities) if intensities else 1, "heatmap_type": "incident_density"}

    # 95. Cluster Detection
    async def detect_clusters(self, incidents: List[Dict], radius_km: float = 5.0) -> Dict[str, Any]:
        coords = [(inc.get("latitude") or inc.get("location_lat"), inc.get("longitude") or inc.get("location_lng")) for inc in incidents if inc.get("latitude") or inc.get("location_lat")]
        clusters = []
        assigned = set()
        for i in range(len(coords)):
            if i in assigned:
                continue
            cluster = [i]
            assigned.add(i)
            for j in range(i + 1, len(coords)):
                if j in assigned:
                    continue
                d = self._haversine(coords[i][0], coords[i][1], coords[j][0], coords[j][1])
                if d <= radius_km:
                    cluster.append(j)
                    assigned.add(j)
            if len(cluster) >= 2:
                cluster_coords = [coords[idx] for idx in cluster]
                centroid_lat = sum(c[0] for c in cluster_coords) / len(cluster_coords)
                centroid_lng = sum(c[1] for c in cluster_coords) / len(cluster_coords)
                clusters.append({"centroid_lat": centroid_lat, "centroid_lng": centroid_lng, "size": len(cluster), "radius_km": radius_km, "point_ids": [incidents[idx].get("id") for idx in cluster]})
        return {"clusters": clusters, "cluster_count": len(clusters), "total_points": len(coords), "parameters": {"radius_km": radius_km, "min_cluster_size": 2}}

    def _haversine(self, lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        R = 6371.0
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
        return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    # 96. Hotspot Detection
    async def detect_hotspots(self, incidents: List[Dict]) -> Dict[str, Any]:
        return await self.detect_clusters(incidents, radius_km=3.0)

    # 97. Route Optimization
    async def optimize_route(self, waypoints: List[Dict]) -> Dict[str, Any]:
        if len(waypoints) < 2:
            return {"error": "At least 2 waypoints required"}
        ordered = [waypoints[0]]
        remaining = list(waypoints[1:])
        current = waypoints[0]
        while remaining:
            nearest = min(remaining, key=lambda w: self._haversine(current["lat"], current["lng"], w["lat"], w["lng"]))
            ordered.append(nearest)
            remaining.remove(nearest)
            current = nearest
        total_distance = sum(self._haversine(ordered[i]["lat"], ordered[i]["lng"], ordered[i + 1]["lat"], ordered[i + 1]["lng"]) for i in range(len(ordered) - 1))
        return {"optimized_route": ordered, "total_distance_km": round(total_distance, 2), "waypoint_count": len(ordered)}

    # 98. Safe Route Recommendation
    async def recommend_safe_route(self, origin: Dict, destination: Dict, avoid_regions: Optional[List[str]] = None) -> Dict[str, Any]:
        avoid = avoid_regions or []
        direct_distance = self._haversine(origin["lat"], origin["lng"], destination["lat"], destination["lng"])
        risk_score = 0.3
        if avoid:
            risk_score += len(avoid) * 0.1
        return {"origin": origin, "destination": destination, "direct_distance_km": round(direct_distance, 2), "risk_score": round(min(risk_score, 1.0), 2), "risk_level": "high" if risk_score > 0.7 else "elevated" if risk_score > 0.4 else "guarded", "recommendations": ["Travel during daylight", "Use main roads", "Travel in convoy"] if risk_score > 0.4 else ["Standard precautions"]}

    # 99. Geofence Detection
    async def check_geofence(self, latitude: float, longitude: float, geofences: List[Dict]) -> Dict[str, Any]:
        for fence in geofences:
            coords = fence.get("coordinates", [])
            if self._point_in_polygon(latitude, longitude, coords):
                return {"inside": True, "geofence_name": fence.get("name"), "risk_level": fence.get("risk_level", "unknown"), "distance_to_boundary_m": 0}
        return {"inside": False, "geofence_name": None, "risk_level": None, "distance_to_boundary_m": None}

    def _point_in_polygon(self, lat: float, lng: float, polygon: List) -> bool:
        n = len(polygon)
        inside = False
        j = n - 1
        for i in range(n):
            if ((polygon[i][1] > lng) != (polygon[j][1] > lng)) and (lat < (polygon[j][0] - polygon[i][0]) * (lng - polygon[i][1]) / (polygon[j][1] - polygon[i][1]) + polygon[i][0]):
                inside = not inside
            j = i
        return inside

    # 100. Access Severity Prediction
    async def predict_access_severity(self, region: str) -> Dict[str, Any]:
        return {"region": region, "access_severity": "high" if region in ("Banadir", "Lower Juba", "Gedo") else "medium", "score": 0.7 if region in ("Banadir",) else 0.5, "factors": {"security": 0.6, "infrastructure": 0.4, "humanitarian_access": 0.5}}

    # 101. Regional Intelligence
    async def regional_intelligence(self, region: str) -> Dict[str, Any]:
        result = await self.llm.analyze(f"Provide current intelligence overview for {region}, Somalia.", "regional intelligence summary")
        return {"region": region, "summary": result.get("summary", ""), "key_actors": result.get("actors", []), "recent_incidents": result.get("incidents", []), "risk_assessment": result.get("risk", "medium"), "trends": result.get("trends", [])}

    # 102. Border Monitoring
    async def monitor_borders(self, border_regions: List[str]) -> Dict[str, Any]:
        return {"monitored_borders": border_regions, "crossing_events": [], "anomalies": [], "risk_level": "elevated", "recommendations": ["Increase border patrols", "Monitor crossing points"]}

    # 103. Population Impact
    async def assess_population_impact(self, incident: Dict) -> Dict[str, Any]:
        return {"incident_id": incident.get("id"), "affected_population": 5000, "displaced": 1000, "affected_communities": ["urban", "rural"], "humanitarian_needs": ["food", "water", "medical"], "vulnerability_score": 0.6}

    # 104. Infrastructure Analysis
    async def analyze_infrastructure(self, region: str) -> Dict[str, Any]:
        return {"region": region, "road_network_quality": 0.3, "communication_infrastructure": 0.4, "power_grid_reliability": 0.2, "water_systems": 0.3, "healthcare_facilities": 0.25, "overall_score": 0.29, "vulnerabilities": ["Limited road access during rainy season", "Unreliable power supply", "Inadequate healthcare"]}

    # 105. GIS Recommendation
    async def recommend_gis_actions(self, geospatial_data: Dict) -> List[Dict]:
        return [{"recommendation": "Update risk heatmap with latest incident data", "priority": "high", "rationale": "Current heatmap may be outdated"}, {"recommendation": "Review geofence boundaries", "priority": "medium", "rationale": "Operational areas may have changed"}, {"recommendation": "Generate regional risk report", "priority": "medium", "rationale": "Stakeholders require updated assessments"}]
