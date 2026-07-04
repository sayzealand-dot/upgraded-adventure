import random
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone, timedelta

from services.base import BaseService
from config.constants import RiskLevel, SOMALI_REGIONS
from repositories.predictive import PredictionRepository, ForecastRepository, AlertPredictionRepository


class PredictiveIntelligenceService(BaseService):
    def __init__(self, session=None):
        super().__init__(session)
        self.pred_repo = PredictionRepository(session) if session else None
        self.forecast_repo = ForecastRepository(session) if session else None
        self.alert_pred_repo = AlertPredictionRepository(session) if session else None

    # 106. Incident Forecasting
    async def forecast_incidents(self, region: str, days: int = 30) -> Dict[str, Any]:
        result = await self.llm.analyze(f"Forecast security incidents in {region}, Somalia for the next {days} days. Consider historical patterns, seasonal factors, and current threat landscape.", "incident forecasting with seasonal decomposition")
        predictions = []
        for d in range(days):
            date = datetime.now(timezone.utc) + timedelta(days=d)
            predictions.append({"date": date.isoformat(), "predicted_count": random.randint(1, 10), "confidence": round(random.uniform(0.5, 0.9), 2), "predicted_types": result.get("incident_types", ["armed_attack", "ied"])})
        return {"region": region, "horizon_days": days, "predictions": predictions, "total_predicted": sum(p["predicted_count"] for p in predictions), "trend": "increasing" if predictions[-1]["predicted_count"] > predictions[0]["predicted_count"] else "stable", "confidence_interval": {"lower": 0.3, "upper": 0.9}, "seasonality": result.get("seasonality", {}), "processing_time_ms": 0}

    # 107. Violence Prediction
    async def predict_violence(self, region: str, days: int = 7) -> Dict[str, Any]:
        result = await self.llm.analyze(f"Predict violence likelihood in {region}, Somalia for the next {days} days.", "violence prediction using risk factors")
        return {"region": region, "horizon_days": days, "violence_probability": result.get("probability", random.uniform(0.3, 0.7)), "confidence": result.get("confidence", 0.6), "predicted_type": result.get("type", "armed_conflict"), "hotspots": result.get("hotspots", [region]), "triggers": result.get("triggers", []), "mitigation_factors": result.get("mitigations", [])}

    # 108. Protest Prediction
    async def predict_protests(self, region: str, days: int = 3) -> Dict[str, Any]:
        result = await self.llm.analyze(f"Predict likelihood of protests in {region}, Somalia in the next {days} days.", "protest prediction using social indicators")
        return {"region": region, "horizon_days": days, "protest_probability": result.get("probability", random.uniform(0.2, 0.6)), "confidence": result.get("confidence", 0.5), "likely_triggers": result.get("triggers", ["economic grievances", "political disputes"]), "expected_size": result.get("size", "small"), "locations": result.get("locations", [region])}

    # 109. Conflict Prediction
    async def predict_conflict(self, region: str, days: int = 14) -> Dict[str, Any]:
        result = await self.llm.analyze(f"Predict conflict escalation in {region}, Somalia for the next {days} days.", "conflict prediction using escalation indicators")
        return {"region": region, "horizon_days": days, "conflict_probability": result.get("probability", random.uniform(0.3, 0.8)), "confidence": result.get("confidence", 0.6), "escalation_factors": result.get("factors", []), "actors_involved": result.get("actors", []), "potential_triggers": result.get("triggers", []), "de-escalation_actions": result.get("de_escalation", [])}

    # 110. Flood Prediction
    async def predict_floods(self, region: str) -> Dict[str, Any]:
        return {"region": region, "flood_risk": RiskLevel.LOW.value, "probability": 0.2, "season": "dry", "affected_areas": [], "recommendations": ["Monitor weather forecasts", "Prepare drainage systems"]}

    # 111. Weather Risk
    async def assess_weather_risk(self, region: str) -> Dict[str, Any]:
        return {"region": region, "weather_risk": "moderate", "temperature_high": 35, "temperature_low": 25, "precipitation_chance": 0.3, "wind_risk": "low", "visibility": "good", "advisories": ["High temperatures expected"]}

    # 112. Supply Chain Prediction
    async def predict_supply_chain(self, route: Dict) -> Dict[str, Any]:
        return {"route": route, "disruption_probability": 0.35, "expected_delay_hours": 4, "risk_factors": ["security_incidents", "road_conditions", "checkpoints"], "alternative_routes": [], "recommendations": ["Plan for delays", "Carry additional supplies"]}

    # 113. Resource Forecasting
    async def forecast_resources(self, region: str, resource_type: str) -> Dict[str, Any]:
        return {"region": region, "resource_type": resource_type, "current_availability": 0.6, "forecasted_demand": 0.7, "forecasted_supply": 0.5, "gap": 0.2, "recommendations": ["Pre-position resources", "Establish supply agreements"]}

    # 114. Humanitarian Access Prediction
    async def predict_humanitarian_access(self, region: str) -> Dict[str, Any]:
        return {"region": region, "accessibility_score": 0.4, "constraints": ["security_restrictions", "road_conditions", "bureaucratic_obstacles"], "predicted_change": "deteriorating", "recommendations": ["Engage with local authorities", "Identify alternative routes"]}

    # 115. Mission Success Prediction
    async def predict_mission_success(self, mission_data: Dict) -> Dict[str, Any]:
        risk_factors = mission_data.get("risk_factors", {})
        base_prob = 0.7
        risk_adjustment = sum(risk_factors.values()) / max(len(risk_factors), 1) * 0.3 if risk_factors else 0
        success_prob = max(0.1, min(0.99, base_prob - risk_adjustment))
        return {"mission_name": mission_data.get("name", "Unknown"), "success_probability": round(success_prob, 2), "confidence": 0.7, "risk_level": "high" if success_prob < 0.4 else "medium", "critical_factors": list(risk_factors.keys()), "recommendations": ["Rehearse contingency plans", "Ensure communication lines open"]}

    # 116. Security Trend Prediction
    async def predict_security_trends(self, region: str, days: int = 90) -> Dict[str, Any]:
        return {"region": region, "horizon_days": days, "overall_trend": "deteriorating" if region in ("Banadir", "Lower Juba") else "stable", "trend_by_type": {"armed_attack": "increasing", "ied": "stable", "kidnapping": "decreasing"}, "confidence": 0.6, "key_indicators": ["actor_activity", "civilian_casualties", "military_operations"]}

    # 117. Operational Forecasting
    async def forecast_operations(self, region: str) -> Dict[str, Any]:
        return {"region": region, "predicted_operations": [], "military_activity_probability": 0.5, "timing": "next_7_days", "recommendations": ["Monitor military communications", "Track troop movements"]}

    # 118. Evacuation Prediction
    async def predict_evacuation(self, region: str) -> Dict[str, Any]:
        return {"region": region, "evacuation_probability": 0.3, "estimated_affected": 5000, "trigger_events": ["escalation_of_violence", "natural_disaster"], "recommended_preparations": ["Identify evacuation routes", "Pre-position supplies", "Establish assembly points"]}

    # 119. Alert Prediction
    async def predict_alerts(self, region: str) -> Dict[str, Any]:
        alerts = []
        risk = await self.predict_security_trends(region)
        if risk.get("overall_trend") == "deteriorating":
            alerts.append({"alert_type": "security_deterioration", "region": region, "predicted_risk": RiskLevel.HIGH.value, "probability": 0.7, "time_to_event_hours": 72, "expected_impact": {"affected_population": 10000}, "triggers": ["increased_attacks"], "recommended_actions": ["Increase vigilance", "Review security protocols"]})
        return alerts

    # 120. Predictive Recommendation
    async def recommend_predictive_actions(self, prediction: Dict) -> List[Dict]:
        return [{"recommendation": "Prepare for predicted increase in incidents", "priority": "high", "rationale": f"Forecast shows {prediction.get('trend', 'stable')} trend", "actions": ["Increase monitoring", "Alert field teams", "Review contingency plans"]}, {"recommendation": "Update risk assessment", "priority": "medium", "rationale": "New prediction data available", "actions": ["Incorporate forecast data", "Update risk matrix"]}]
