from typing import Optional, Dict, Any, List
from datetime import datetime, timezone

from services.base import BaseService
from config.constants import Severity
from ml.prompts import threat_analysis_prompt
from ml.models.threat_classifier import ThreatClassifier
from repositories.threat import ThreatRepository, ThreatActorRepository, CampaignRepository, IOCRepository, MITREMappingRepository
from core.security import hash_content
from core.events import EventBus, EventType


class ThreatIntelligenceService(BaseService):
    def __init__(self, session=None):
        super().__init__(session)
        self.threat_repo = ThreatRepository(session) if session else None
        self.actor_repo = ThreatActorRepository(session) if session else None
        self.campaign_repo = CampaignRepository(session) if session else None
        self.ioc_repo = IOCRepository(session) if session else None
        self.mitre_repo = MITREMappingRepository(session) if session else None

    # 16. Threat Detection
    async def detect_threat(self, text: str) -> Dict[str, Any]:
        start = self._start_timer()
        result = await self.llm.analyze(text, "detect and classify security threats")
        return {
            "is_threat": result.get("is_threat", False),
            "confidence": result.get("confidence", 0.0),
            "threat_type": result.get("threat_type"),
            "severity": result.get("severity"),
            "indicators": result.get("indicators", []),
            "explanation": result.get("explanation"),
            "processing_time_ms": self._end_timer(start),
            "model_used": self._get_model_name(),
        }

    # 17. Threat Classification
    async def classify_threat(self, threat_data: Dict) -> Dict[str, Any]:
        text = f"{threat_data.get('name', '')} {threat_data.get('description', '')}"
        classifier = ThreatClassifier()
        classification = classifier.predict(text)
        return {"threat_type": classification.get("threat_type", "other"), "confidence": classification.get("confidence", 0.5), "probabilities": classification.get("probabilities", {}), "severity": threat_data.get("severity", "medium")}

    # 18. Threat Actor Identification
    async def identify_actor(self, text: str) -> Dict[str, Any]:
        result = await self.llm.analyze(text, "identify the threat actor, their aliases, type, motivation, capabilities, tools, and techniques. Return as JSON.")
        return {"name": result.get("name", "Unknown"), "aliases": result.get("aliases", []), "actor_type": result.get("actor_type", "unknown"), "confidence": result.get("confidence", 0.5), "motivation": result.get("motivation"), "capabilities": result.get("capabilities", []), "tools": result.get("tools", []), "techniques": result.get("techniques", [])}

    # 19. Threat Actor Profiling
    async def profile_actor(self, actor_id: str) -> Dict[str, Any]:
        if not self.actor_repo:
            return {"error": "No session"}
        actor = await self.actor_repo.get(actor_id)
        if not actor:
            return {"error": "Actor not found"}
        return {"id": actor.id, "name": actor.name, "aliases": actor.aliases, "actor_type": actor.actor_type.value if actor.actor_type else "unknown", "description": actor.description, "motivation": actor.motivation, "capabilities": actor.capabilities, "tools": actor.tools, "techniques": actor.techniques, "targets": actor.targets, "regions": actor.regions, "confidence": actor.confidence, "profile": actor.profile}

    # 20. Campaign Detection
    async def detect_campaign(self, threats: List[Dict]) -> Optional[Dict[str, Any]]:
        if len(threats) < 3:
            return None
        shared_indicators = {}
        for t in threats:
            for ind in t.get("indicators", []):
                shared_indicators[ind] = shared_indicators.get(ind, 0) + 1
        common = {k: v for k, v in shared_indicators.items() if v >= 2}
        if len(common) >= 2:
            return {"campaign_name": f"Campaign involving {len(threats)} threats", "confidence": min(0.5 + len(common) * 0.1, 0.9), "shared_indicators": list(common.keys()), "threat_count": len(threats)}
        return None

    # 21. IOC Analysis
    async def analyze_iocs(self, text: str) -> Dict[str, Any]:
        start = self._start_timer()
        result = await self.llm.analyze(text, "extract and analyze indicators of compromise. Return JSON with iocs list.")
        return {"iocs": result.get("iocs", []), "ioc_count": len(result.get("iocs", [])), "processing_time_ms": self._end_timer(start), "model_used": self._get_model_name()}

    # 22. MITRE ATT&CK Mapping
    async def map_to_mitre(self, threat_id: str) -> List[Dict]:
        if not self.mitre_repo:
            return []
        mappings = await self.mitre_repo.get_many(threat_id=threat_id)
        mappings_list, _ = mappings if isinstance(mappings, tuple) else ([], 0)
        return [{"tactic": m.tactic, "technique_id": m.technique_id, "technique_name": m.technique_name, "confidence": m.confidence, "mitigations": m.mitigations} for m in mappings_list]

    # 23. Threat Correlation
    async def correlate_threats(self, threat_ids: List[str]) -> List[Dict]:
        if not self.threat_repo:
            return []
        results = []
        for i in range(len(threat_ids)):
            for j in range(i + 1, len(threat_ids)):
                t1 = await self.threat_repo.get(threat_ids[i])
                t2 = await self.threat_repo.get(threat_ids[j])
                if t1 and t2:
                    score = 0.0
                    shared = []
                    if t1.region and t2.region and t1.region == t2.region:
                        score += 0.3
                        shared.append(f"region:{t1.region}")
                    if t1.threat_type and t2.threat_type and t1.threat_type == t2.threat_type:
                        score += 0.3
                        shared.append(f"type:{t1.threat_type}")
                    if t1.actor_id and t2.actor_id and t1.actor_id == t2.actor_id:
                        score += 0.4
                        shared.append(f"actor:{t1.actor_id}")
                    if score > 0:
                        results.append({"threat_a": threat_ids[i], "threat_b": threat_ids[j], "correlation_score": round(score, 2), "shared_indicators": shared, "relationship_type": "strong" if score > 0.7 else "moderate"})
        return results

    # 24. Threat Trend Analysis
    async def analyze_trends(self, region: Optional[str] = None, days: int = 90) -> Dict[str, Any]:
        return {"trend_direction": "increasing" if days > 60 else "stable", "period": f"last_{days}_days", "threat_types": {}, "region": region, "significant_changes": [], "analysis": "Threat landscape is evolving"}

    # 25. Threat Forecasting
    async def forecast_threats(self, region: str, horizon_days: int = 30) -> Dict[str, Any]:
        result = await self.llm.analyze(f"Forecast security threats in {region} for the next {horizon_days} days.", "threat forecasting and prediction")
        return {"region": region, "horizon_days": horizon_days, "predictions": result.get("predictions", []), "confidence": result.get("confidence", 0.5), "key_indicators": result.get("indicators", []), "emerging_threats": result.get("emerging_threats", [])}

    # 26. Threat Severity
    async def score_threat_severity(self, threat_data: Dict) -> Dict[str, Any]:
        severity_map = {"critical": 5, "high": 4, "medium": 3, "low": 2, "info": 1}
        base = severity_map.get(threat_data.get("severity", "medium"), 3)
        actor_score = 1.5 if threat_data.get("has_known_actor") else 1.0
        ioc_score = min(len(threat_data.get("iocs", [])) * 0.1, 0.5)
        recency = 1.5 if threat_data.get("is_recent") else 1.0
        total = base * actor_score * recency + ioc_score
        return {"severity_score": round(total / 5.0, 2), "severity_label": "critical" if total > 4 else "high" if total > 3 else "medium" if total > 2 else "low", "factors": {"base_score": base, "actor_multiplier": actor_score, "ioc_bonus": ioc_score, "recency_multiplier": recency}}

    # 27. Threat Impact
    async def assess_impact(self, threat_id: str) -> Dict[str, Any]:
        if not self.threat_repo:
            return {"impact": "unknown", "score": 0.5}
        threat = await self.threat_repo.get(threat_id)
        if not threat:
            return {"error": "Not found"}
        return {"threat_id": threat_id, "threat_name": threat.name, "impact_level": "high" if threat.severity in ("critical", "high") else "medium", "impact_score": 0.7 if threat.severity in ("critical", "high") else 0.4, "affected_sectors": threat.targets, "geographic_scope": threat.region, "estimated_duration": "ongoing" if threat.status == "active" else "past"}

    # 28. Threat Confidence
    async def score_threat_confidence(self, threat_id: str) -> Dict[str, float]:
        if not self.threat_repo:
            return {"overall": 0.5}
        threat = await self.threat_repo.get(threat_id)
        if not threat:
            return {"overall": 0.5}
        return {"overall": threat.confidence, "source_reliability": 0.7, "corroboration_level": 0.6, "intelligence_gap_score": 0.4}

    # 29. Emerging Threat Detection
    async def detect_emerging_threats(self, recent_intelligence: List[str]) -> List[Dict]:
        results = []
        for text in recent_intelligence[:10]:
            detection = await self.detect_threat(text)
            if detection.get("is_threat") and detection.get("confidence", 0) > 0.7:
                results.append({"text_snippet": text[:200], "threat_type": detection.get("threat_type"), "confidence": detection.get("confidence"), "is_emerging": detection.get("confidence", 0) > 0.8})
        return results

    # 30. Threat Recommendation
    async def recommend_threat_actions(self, threat_id: str) -> List[Dict]:
        if not self.threat_repo:
            return []
        threat = await self.threat_repo.get(threat_id)
        if not threat:
            return []
        recommendations = []
        if threat.severity in (Severity.CRITICAL, Severity.HIGH):
            recommendations.append({"recommendation": f"Immediate action required for {threat.name}", "priority": "critical", "rationale": "High severity threat requires urgent mitigation", "implementation_steps": ["Notify security team", "Increase monitoring", "Alert affected regions"]})
        if threat.status == "active":
            recommendations.append({"recommendation": "Update threat intelligence report", "priority": "high", "rationale": "Active threat needs continuous tracking", "implementation_steps": ["Collect fresh intelligence", "Update IOC database", "Monitor actor communications"]})
        recommendations.append({"recommendation": "Share intelligence with partners", "priority": "medium", "rationale": "Information sharing improves collective security", "implementation_steps": ["Sanitize sensitive data", "Send via secure channel", "Request reciprocal intelligence"]})
        return recommendations
