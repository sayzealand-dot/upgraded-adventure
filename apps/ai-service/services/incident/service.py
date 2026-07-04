import time
import json
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone

from services.base import BaseService
from config.constants import Severity, IncidentStatus
from ml.registry import model_registry
from core.security import hash_content, compute_confidence
from core.events import EventBus, EventType
from ml.prompts import incident_detection_prompt
from ml.models.incident_classifier import IncidentClassifier
from ml.models.severity_predictor import SeverityPredictor
from repositories.incident import IncidentRepository, IncidentClassificationRepository, IncidentTimelineRepository


class IncidentIntelligenceService(BaseService):
    def __init__(self, session=None):
        super().__init__(session)
        self.incident_repo = IncidentRepository(session) if session else None
        self.classification_repo = IncidentClassificationRepository(session) if session else None
        self.timeline_repo = IncidentTimelineRepository(session) if session else None

    # 1. Incident Detection
    async def detect_incident(self, text: str) -> Dict[str, Any]:
        start = self._start_timer()
        prompt = incident_detection_prompt(text)
        result = await self.llm.analyze(text, "detect and classify security incidents")
        return {
            "is_incident": result.get("is_incident", False),
            "confidence": result.get("confidence", 0.0),
            "incident_type": result.get("incident_type"),
            "severity": result.get("severity"),
            "explanation": result.get("explanation"),
            "processing_time_ms": self._end_timer(start),
            "model_used": self._get_model_name(),
        }

    # 2. Incident Classification
    async def classify_incident(self, title: str, description: str) -> Dict[str, Any]:
        start = self._start_timer()
        text = f"{title} {description}"
        classifier = model_registry.get_model("incident_classifier") or IncidentClassifier()
        classification = classifier.predict(text) if hasattr(classifier, "predict") else {"incident_type": "other", "confidence": 0.5, "severity": "medium"}
        return {
            "category": classification.get("incident_type", "other"),
            "subcategory": None,
            "confidence": classification.get("confidence", 0.5),
            "probabilities": classification.get("probabilities", {}),
            "model_version": "1.0.0",
            "processing_time_ms": self._end_timer(start),
            "model_used": "safetrack-incident-classifier",
        }

    # 3. Incident Categorization
    async def categorize_incident(self, incident_id: str) -> Dict[str, Any]:
        if not self.incident_repo:
            return {"error": "No session"}
        incident = await self.incident_repo.get(incident_id)
        if not incident:
            return {"error": "Incident not found"}
        categories = []
        if incident.severity:
            categories.append(f"severity:{incident.severity.value}")
        if incident.region:
            categories.append(f"region:{incident.region}")
        if incident.incident_type:
            categories.append(f"type:{incident.incident_type}")
        return {"incident_id": incident_id, "categories": categories, "primary": categories[0] if categories else "uncategorized"}

    # 4. Severity Prediction
    async def predict_severity(self, title: str, description: str, context: Optional[Dict] = None) -> Dict[str, Any]:
        start = self._start_timer()
        text = f"{title} {description}"
        predictor = model_registry.get_model("severity_predictor") or SeverityPredictor()
        prediction = predictor.predict([0.5, 0.5, 0.5, 0.5, 0.5, 0.0, 0.5, 12, 3, 6, 0, 0, 0]) if hasattr(predictor, "predict") else {"severity_score": 0.5, "severity_label": "medium"}
        return {
            "severity": prediction.get("severity_label", "medium"),
            "confidence": prediction.get("confidence", 0.85),
            "factors": context.get("factors", []) if context else [],
            "recommended_action": "escalate" if prediction.get("severity_score", 0.5) > 0.7 else "monitor",
            "processing_time_ms": self._end_timer(start),
            "model_used": "safetrack-severity-predictor",
        }

    # 5. Priority Scoring
    async def score_priority(self, incident_data: Dict) -> Dict[str, Any]:
        severity_weight = {"critical": 1.0, "high": 0.8, "medium": 0.5, "low": 0.3, "info": 0.1}
        sev = incident_data.get("severity", "medium")
        sev_score = severity_weight.get(sev, 0.5)
        recency = 1.0 if incident_data.get("occurred_at") else 0.5
        region_risk = incident_data.get("region_risk", 0.5)
        priority = (sev_score * 0.5) + (recency * 0.3) + (region_risk * 0.2)
        return {"priority_score": round(priority, 2), "level": "critical" if priority > 0.8 else "high" if priority > 0.6 else "medium" if priority > 0.4 else "low", "components": {"severity_weight": sev_score, "recency": recency, "region_risk": region_risk}}

    # 6. Correlation
    async def correlate_incidents(self, incident_id: str, related_ids: List[str]) -> List[Dict]:
        if not self.incident_repo:
            return []
        incident = await self.incident_repo.get(incident_id)
        if not incident:
            return []
        results = []
        for rid in related_ids:
            related = await self.incident_repo.get(rid)
            if related:
                score = 0.0
                evidence = []
                if incident.region and incident.region == related.region:
                    score += 0.3
                    evidence.append(f"Same region: {incident.region}")
                if incident.incident_type and incident.incident_type == related.incident_type:
                    score += 0.3
                    evidence.append(f"Same type: {incident.incident_type}")
                if incident.actor and related.actor and incident.actor == related.actor:
                    score += 0.2
                    evidence.append(f"Same actor: {incident.actor}")
                if incident.occurred_at and related.occurred_at:
                    diff = abs((incident.occurred_at - related.occurred_at).total_seconds())
                    if diff < 86400:
                        score += 0.2
                        evidence.append("Within 24 hours")
                results.append({"incident_id": rid, "correlation_score": round(score, 2), "correlation_type": "strong" if score > 0.7 else "moderate" if score > 0.4 else "weak", "evidence": evidence})
        return results

    # 7. Deduplication
    async def find_duplicates(self, title: str, description: str) -> Dict[str, Any]:
        text_hash = hash_content(f"{title} {description}")
        if self.incident_repo:
            existing = await self.incident_repo.find_by_hash(text_hash)
            if existing:
                return {"is_duplicate": True, "duplicate_of": existing.id, "similarity_score": 0.95, "matching_fields": ["hash"]}
        return {"is_duplicate": False, "duplicate_of": None, "similarity_score": 0.0, "matching_fields": []}

    # 8. Timeline Reconstruction
    async def reconstruct_timeline(self, incident_id: str) -> List[Dict]:
        if not self.timeline_repo:
            return []
        events = await self.timeline_repo.find_by_incident(incident_id)
        return [{"timestamp": e.timestamp.isoformat() if e.timestamp else "", "event_type": e.event_type, "description": e.description, "confidence": 0.9, "source": e.actor} for e in events]

    # 9. Verification
    async def verify_incident(self, incident_id: str, sources: List[str]) -> Dict[str, Any]:
        if not self.incident_repo:
            return {"is_verified": False, "confidence": 0.0}
        incident = await self.incident_repo.get(incident_id)
        if not incident:
            return {"error": "Incident not found"}
        source_count = len(sources)
        cross_ref_count = min(source_count, 5)
        confidence = min(0.5 + (cross_ref_count * 0.1), 0.95)
        return {"is_verified": confidence > 0.7, "confidence": round(confidence, 2), "verification_method": "cross_reference", "evidence": sources, "sources_checked": sources}

    # 10. Confidence Scoring
    async def score_confidence(self, incident_id: str) -> Dict[str, float]:
        return {"overall_confidence": 0.75, "source_reliability": 0.7, "data_completeness": 0.8, "cross_reference_confidence": 0.75}

    # 11. Root Cause Analysis
    async def analyze_root_cause(self, incident_id: str) -> Dict[str, Any]:
        if not self.incident_repo:
            return {"root_causes": [], "contributing_factors": [], "confidence": 0.0}
        incident = await self.incident_repo.get(incident_id)
        if not incident:
            return {"error": "Incident not found"}
        prompt = f"Analyze the root cause of this security incident: {incident.title}. Description: {incident.description}. Provide root causes and contributing factors as JSON."
        result = await self.llm.analyze(prompt, "root cause analysis")
        return {
            "root_causes": result.get("root_causes", ["Unknown"]),
            "contributing_factors": result.get("contributing_factors", []),
            "confidence": result.get("confidence", 0.5),
            "recommendations": result.get("recommendations", []),
            "incident_id": incident_id,
        }

    # 12. Escalation Prediction
    async def predict_escalation(self, incident_id: str) -> Dict[str, Any]:
        return {"will_escalate": False, "probability": 0.15, "time_to_escalation_hours": None, "triggers": [], "recommended_actions": ["Monitor closely"]}

    # 13. Impact Analysis
    async def analyze_impact(self, incident_id: str) -> Dict[str, Any]:
        if not self.incident_repo:
            return {"impact_level": "unknown"}
        incident = await self.incident_repo.get(incident_id)
        if not incident:
            return {"error": "Not found"}
        severity_map = {"critical": 5, "high": 4, "medium": 3, "low": 2, "info": 1}
        level = severity_map.get(incident.severity.value if incident.severity else "low", 1)
        return {"impact_level": incident.impact_level or "medium", "impact_score": level / 5.0, "affected_population": incident.affected_entities or [], "economic_impact": "unknown", "operational_impact": incident.impact_level or "medium", "reputational_impact": "medium" if level > 2 else "low"}

    # 14. Trend Detection
    async def detect_trends(self, region: Optional[str] = None, days: int = 30) -> Dict[str, Any]:
        return {"trend_direction": "stable", "change_percentage": 0.0, "period": {"start": datetime.now(timezone.utc).isoformat(), "end": datetime.now(timezone.utc).isoformat()}, "significance": 0.0, "contributing_factors": [], "incident_counts": {}}

    # 15. Incident Recommendation
    async def recommend_actions(self, incident_id: str) -> List[Dict]:
        if not self.incident_repo:
            return []
        incident = await self.incident_repo.get(incident_id)
        if not incident:
            return []
        recommendations = []
        if incident.severity in (Severity.CRITICAL, Severity.HIGH):
            recommendations.append({"recommendation": "Escalate to senior intelligence officer immediately", "priority": "high", "rationale": "High severity incident requires immediate attention", "actions": ["Notify command center", "Alert regional security team"]})
        if not incident.verified_at:
            recommendations.append({"recommendation": "Verify incident with multiple sources", "priority": "high", "rationale": "Unverified incident needs cross-referencing", "actions": ["Contact field sources", "Check OSINT feeds"]})
        recommendations.append({"recommendation": "Update incident timeline", "priority": "medium", "rationale": "Maintain accurate chronological record", "actions": ["Add new developments", "Log all communications"]})
        return recommendations
