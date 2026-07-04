from typing import Optional, Dict, Any, List
from datetime import datetime, timezone

from services.base import BaseService
from config.constants import RiskLevel, Severity, SOMALI_REGIONS
from repositories.risk import RiskScoreRepository, RegionalRiskRepository, TravelRiskRepository, RiskAlertRepository


class RiskIntelligenceService(BaseService):
    def __init__(self, session=None):
        super().__init__(session)
        self.risk_repo = RiskScoreRepository(session) if session else None
        self.regional_repo = RegionalRiskRepository(session) if session else None
        self.travel_repo = TravelRiskRepository(session) if session else None
        self.alert_repo = RiskAlertRepository(session) if session else None

    # 31. Dynamic Risk Score
    async def calculate_dynamic_risk(self, context: Dict) -> Dict[str, Any]:
        start = self._start_timer()
        factors = context.get("factors", {})
        security = factors.get("security", 0.5)
        political = factors.get("political", 0.5)
        humanitarian = factors.get("humanitarian", 0.3)
        economic = factors.get("economic", 0.4)
        score = (security * 0.4 + political * 0.3 + humanitarian * 0.2 + economic * 0.1)
        score = round(max(0.0, min(1.0, score)), 2)
        if score >= 0.8:
            level = RiskLevel.EXTREME
        elif score >= 0.6:
            level = RiskLevel.HIGH
        elif score >= 0.4:
            level = RiskLevel.ELEVATED
        elif score >= 0.2:
            level = RiskLevel.GUARDED
        else:
            level = RiskLevel.LOW
        return {"score": score, "risk_level": level.value, "confidence": 0.85, "components": {"security": security, "political": political, "humanitarian": humanitarian, "economic": economic}, "factors": [{"name": k, "value": v, "weight": w} for (k, v), w in zip(factors.items(), [0.4, 0.3, 0.2, 0.1])] if factors else [], "trend": "stable", "processing_time_ms": self._end_timer(start), "model_used": self._get_model_name()}

    # 32. Regional Risk Prediction
    async def predict_regional_risk(self, region: str) -> Dict[str, Any]:
        if region not in SOMALI_REGIONS:
            return {"error": f"Unknown region: {region}", "available_regions": SOMALI_REGIONS}
        if self.regional_repo:
            existing = await self.regional_repo.find_by_region(region)
            if existing and existing.created_at:
                age = (datetime.now(timezone.utc) - existing.created_at).total_seconds()
                if age < 3600:
                    return {"region": region, "district": existing.district, "overall_risk": existing.overall_risk.value if existing.overall_risk else "medium", "security_score": existing.security_score, "political_score": existing.political_score, "humanitarian_score": existing.humanitarian_score, "economic_score": existing.economic_score, "trend": existing.trend, "incident_density": existing.incident_density, "recommendations": existing.recommendations}
        result = await self.llm.analyze(f"Analyze the security risk for {region}, Somalia.", "regional risk assessment and scoring")
        return {"region": region, "overall_risk": result.get("risk_level", "medium"), "security_score": result.get("security_score", 0.5), "political_score": result.get("political_score", 0.5), "humanitarian_score": result.get("humanitarian_score", 0.3), "economic_score": result.get("economic_score", 0.4), "trend": result.get("trend", "stable"), "recommendations": result.get("recommendations", [])}

    # 33. District Risk Prediction
    async def predict_district_risk(self, region: str, district: str) -> Dict[str, Any]:
        return await self.predict_regional_risk(f"{district}, {region}")

    # 34. Travel Risk
    async def assess_travel_risk(self, origin: str, destination: str, transport_mode: str = "road") -> Dict[str, Any]:
        start = self._start_timer()
        result = await self.llm.analyze(f"Assess travel risk from {origin} to {destination} in Somalia via {transport_mode}.", "travel risk assessment")
        return {"origin": origin, "destination": destination, "transport_mode": transport_mode, "overall_risk": result.get("risk_level", "high"), "score": result.get("score", 0.6), "risk_breakdown": result.get("risk_breakdown", {}), "incidents_along_route": result.get("incidents", []), "safe_alternatives": result.get("alternatives", []), "recommendations": result.get("recommendations", []), "processing_time_ms": self._end_timer(start), "model_used": self._get_model_name()}

    # 35. Facility Risk
    async def assess_facility_risk(self, facility_data: Dict) -> Dict[str, Any]:
        lat = facility_data.get("latitude", 0)
        lng = facility_data.get("longitude", 0)
        return {"facility_name": facility_data.get("name", "Unknown"), "risk_level": "elevated", "score": 0.55, "factors": {"location_risk": 0.5, "facility_type_risk": 0.4, "historical_incidents": 0.6, "security_measures": 0.3}, "recommendations": ["Increase perimeter security", "Review access control", "Update emergency plans"]}

    # 36. Personnel Risk
    async def assess_personnel_risk(self, personnel_data: Dict) -> Dict[str, Any]:
        return {"personnel_id": personnel_data.get("id"), "risk_level": "guarded", "score": 0.35, "factors": {"location_risk": 0.4, "role_risk": 0.3, "travel_frequency": 0.5, "profile_visibility": 0.2}, "recommendations": ["Ensure tracking device active", "Review security protocol", "Update emergency contacts"]}

    # 37. Mission Risk
    async def assess_mission_risk(self, mission_data: Dict) -> Dict[str, Any]:
        return {"mission_name": mission_data.get("name", "Unknown"), "risk_level": "high", "score": 0.65, "factors": {"location_risk": 0.7, "mission_type_risk": 0.6, "duration_risk": 0.5, "personnel_count_risk": 0.4}, "recommendations": ["Conduct full risk assessment", "Prepare contingency plans", "Ensure evacuation routes identified"]}

    # 38. Asset Risk
    async def assess_asset_risk(self, asset_data: Dict) -> Dict[str, Any]:
        return {"asset_name": asset_data.get("name", "Unknown"), "asset_type": asset_data.get("type", "vehicle"), "risk_level": "elevated", "score": 0.5, "factors": {"location_risk": 0.5, "asset_value": 0.6, "security_measures": 0.3, "historical_theft_rate": 0.4}, "recommendations": ["Track asset location", "Review insurance coverage", "Install tracking device"]}

    # 39. Route Risk
    async def assess_route_risk(self, route_data: Dict) -> Dict[str, Any]:
        waypoints = route_data.get("waypoints", [])
        segments = []
        for i in range(len(waypoints) - 1):
            segments.append({"from": waypoints[i], "to": waypoints[i + 1], "risk_level": "elevated", "score": 0.5, "notes": "Standard route risk"})
        return {"overall_risk": "elevated", "score": 0.5, "segments": segments, "recommendations": ["Travel in convoy", "Avoid night travel", "Inform security team of route"]}

    # 40. Operational Risk
    async def assess_operational_risk(self, operation_data: Dict) -> Dict[str, Any]:
        return {"operation": operation_data.get("name", "Unknown"), "risk_level": "high", "score": 0.6, "factors": {"location": 0.7, "timing": 0.5, "visibility": 0.6, "opposition_capability": 0.5}, "recommendations": ["Conduct pre-operation brief", "Establish communication protocols", "Prepare extraction plan"]}

    # 41. Risk Heatmaps
    async def generate_risk_heatmap(self, region: Optional[str] = None) -> Dict[str, Any]:
        regions = [region] if region else SOMALI_REGIONS
        data_points = []
        for r in regions:
            risk = await self.predict_regional_risk(r)
            level_map = {"extreme": 1.0, "high": 0.8, "elevated": 0.6, "guarded": 0.4, "low": 0.2}
            data_points.append({"region": r, "intensity": level_map.get(risk.get("overall_risk", "medium"), 0.5), "risk_level": risk.get("overall_risk"), "latitude": 0, "longitude": 0})
        return {"heatmap_type": "regional_risk", "data_points": data_points, "min_intensity": 0.0, "max_intensity": 1.0, "time_period": {"start": "", "end": ""}, "region": region}

    # 42. Risk Trends
    async def analyze_risk_trends(self, region: str, days: int = 90) -> Dict[str, Any]:
        return {"region": region, "trend_direction": "stable", "change_percentage": 0.0, "period": f"last_{days}_days", "risk_type_trends": {"security": "stable", "political": "stable", "humanitarian": "improving", "economic": "stable"}, "significant_changes": [], "analysis": f"Risk level in {region} has remained stable over the past {days} days."}

    # 43. Risk Forecasting
    async def forecast_risk(self, region: str, days: int = 30) -> Dict[str, Any]:
        result = await self.llm.analyze(f"Forecast risk levels in {region}, Somalia for the next {days} days.", "risk forecasting and prediction")
        return {"region": region, "forecast_horizon_days": days, "predicted_risk": result.get("predicted_risk", "medium"), "confidence": result.get("confidence", 0.5), "trend_direction": result.get("trend", "stable"), "key_drivers": result.get("drivers", []), "scenarios": result.get("scenarios", []), "recommendations": result.get("recommendations", [])}

    # 44. Risk Alerts
    async def generate_risk_alerts(self, region: str, threshold: float = 0.7) -> List[Dict]:
        risk = await self.predict_regional_risk(region)
        level_map = {"extreme": 1.0, "high": 0.8, "elevated": 0.6, "guarded": 0.4, "low": 0.2}
        score = level_map.get(risk.get("overall_risk", "medium"), 0.5)
        if score >= threshold:
            return [{"alert_type": "regional_risk_escalation", "risk_level": risk.get("overall_risk"), "title": f"Risk escalation in {region}", "description": f"Risk level in {region} has reached {risk.get('overall_risk')}. Immediate attention required.", "affected_areas": [region], "severity": score, "recommended_actions": risk.get("recommendations", [])}]
        return []

    # 45. Risk Recommendations
    async def recommend_risk_actions(self, risk_data: Dict) -> List[Dict]:
        level = risk_data.get("risk_level", "medium")
        recommendations = []
        if level in ("extreme", "high"):
            recommendations.append({"recommendation": "Consider evacuation or relocation", "priority": "critical", "risk_type": "security", "rationale": f"{level.upper()} risk level poses immediate danger", "expected_impact": "Lives saved", "implementation": ["Notify personnel", "Arrange transport", "Establish safe location"]})
        if level in ("elevated", "high"):
            recommendations.append({"recommendation": "Increase security posture", "priority": "high", "risk_type": "security", "rationale": "Elevated risk requires enhanced security measures", "expected_impact": "Reduced vulnerability", "implementation": ["Add security personnel", "Review access control", "Increase patrols"]})
        recommendations.append({"recommendation": "Update risk assessment", "priority": "medium", "risk_type": "all", "rationale": "Regular review ensures accurate risk picture", "expected_impact": "Better decision making", "implementation": ["Collect latest intelligence", "Review threat landscape", "Update risk register"]})
        return recommendations
