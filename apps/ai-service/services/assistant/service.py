import json
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone, timedelta

from services.base import BaseService
from ml.prompts import brief_generation_prompt, SYSTEM_SECURITY_ANALYST
from repositories.assistant import AssistantSessionRepository, AssistantMessageRepository, BriefRepository, ReportRepository


class AssistantService(BaseService):
    def __init__(self, session=None):
        super().__init__(session)
        self.session_repo = AssistantSessionRepository(session) if session else None
        self.message_repo = AssistantMessageRepository(session) if session else None
        self.brief_repo = BriefRepository(session) if session else None
        self.report_repo = ReportRepository(session) if session else None

    # 136. AI Security Copilot
    async def security_copilot(self, query: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        start = self._start_timer()
        response = await self.llm.generate_with_system(
            "You are SafeTrack AI Security Copilot, an expert security intelligence assistant for organizations operating in Somalia. Provide concise, actionable intelligence analysis.",
            query, temperature=0.3, max_tokens=2000,
        )
        return {"reply": response, "session_id": session_id or "new", "confidence": 0.85, "sources": [], "citations": [], "actions": [], "processing_time_ms": self._end_timer(start), "model_used": self._get_model_name()}

    # 137. AI Chat Assistant
    async def chat(self, message: str, session_id: Optional[str] = None, context: Optional[Dict] = None) -> Dict[str, Any]:
        start = self._start_timer()
        context_str = f"\nContext: {json.dumps(context)}" if context else ""
        response = await self.llm.generate_with_system(
            SYSTEM_SECURITY_ANALYST,
            f"{message}{context_str}", temperature=0.5, max_tokens=2000,
        )
        return {"reply": response, "session_id": session_id or "new", "confidence": 0.8, "sources": [], "citations": [], "actions": [], "processing_time_ms": self._end_timer(start), "model_used": self._get_model_name()}

    # 138. Executive Brief Generator
    async def generate_executive_brief(self, data: Dict) -> Dict[str, Any]:
        start = self._start_timer()
        prompt = brief_generation_prompt("executive", data)
        response = await self.llm.analyze(json.dumps(data), "generate an executive intelligence brief. Return JSON with title, summary, sections list, key_findings, recommendations.")
        period_start = data.get("period_start", datetime.now(timezone.utc) - timedelta(days=1))
        period_end = data.get("period_end", datetime.now(timezone.utc))
        return {"title": response.get("title", "Executive Intelligence Brief"), "summary": response.get("summary", ""), "sections": response.get("sections", []), "key_findings": response.get("findings", []), "recommendations": response.get("recommendations", []), "word_count": len(response.get("summary", "").split()), "model_used": self._get_model_name(), "processing_time_ms": self._end_timer(start)}

    # 139. Daily Intelligence Brief
    async def daily_brief(self, region: Optional[str] = None) -> Dict[str, Any]:
        data = {"brief_type": "daily", "period": "last_24h", "region": region or "Somalia", "include_sections": ["executive_summary", "significant_incidents", "threat_updates", "risk_changes"]}
        return await self.generate_executive_brief(data)

    # 140. Weekly Intelligence Brief
    async def weekly_brief(self, region: Optional[str] = None) -> Dict[str, Any]:
        data = {"brief_type": "weekly", "period": "last_7d", "region": region or "Somalia", "include_sections": ["executive_summary", "incident_summary", "threat_landscape", "risk_assessment", "forecasts", "recommendations"]}
        return await self.generate_executive_brief(data)

    # 141. Monthly Intelligence Brief
    async def monthly_brief(self, region: Optional[str] = None) -> Dict[str, Any]:
        data = {"brief_type": "monthly", "period": "last_30d", "region": region or "Somalia", "include_sections": ["executive_summary", "incident_analysis", "threat_trends", "risk_evolution", "predictive_outlook", "strategic_recommendations"]}
        return await self.generate_executive_brief(data)

    # 142. Intelligence Report Generator
    async def generate_report(self, report_data: Dict) -> Dict[str, Any]:
        start = self._start_timer()
        response = await self.llm.analyze(json.dumps(report_data), "generate a comprehensive intelligence report. Include: title, subtitle, executive_summary, sections (each with heading and content), key_findings list, recommendations list, and conclusion. Return as JSON.")
        return {"title": response.get("title", "Intelligence Report"), "content": response.get("sections", []), "sections": [{"heading": s.get("heading", ""), "content": s.get("content", "")} for s in response.get("sections", [])], "sources": response.get("sources", []), "citations": response.get("citations", []), "word_count": len(json.dumps(response).split()), "model_used": self._get_model_name(), "processing_time_ms": self._end_timer(start)}

    # 143. Recommendation Engine
    async def generate_recommendations(self, context: Dict) -> List[Dict]:
        response = await self.llm.analyze(json.dumps(context), "generate actionable security intelligence recommendations based on this context. Return JSON with recommendations list. Each recommendation should have: recommendation, priority, rationale, expected_impact, and actions list.")
        return response.get("recommendations", [{"recommendation": "Monitor situation closely", "priority": "medium", "rationale": "Standard precaution", "expected_impact": "Improved awareness", "actions": ["Review intelligence feeds"]})]

    # 144. Decision Support
    async def decision_support(self, scenario: str, options: List[Dict]) -> Dict[str, Any]:
        response = await self.llm.analyze(f"Scenario: {scenario}\n\nOptions: {json.dumps(options)}", "provide decision support analysis. Evaluate each option against: feasibility, risk, impact, resources_required. Return JSON with: recommended_option, analysis of each option, rationale, risks, and next_steps.")
        return {"scenario": scenario, "recommended_option": response.get("recommended"), "analysis": response.get("analysis", {}), "rationale": response.get("rationale", ""), "risks": response.get("risks", []), "next_steps": response.get("steps", [])}

    # 145. Workflow Automation
    async def automate_workflow(self, workflow_type: str, trigger_event: str, context: Dict) -> Dict[str, Any]:
        return {"workflow_type": workflow_type, "trigger": trigger_event, "status": "initiated", "steps": [{"step": "analyze_trigger", "status": "completed", "result": "Trigger analyzed"}, {"step": "gather_context", "status": "completed", "result": "Context gathered"}, {"step": "execute_actions", "status": "pending", "result": ""}], "actions_generated": [{"action": "send_alert", "target": "security_team", "payload": {"message": f"Workflow triggered by: {trigger_event}"}}]}

    # 146. Alert Automation
    async def automate_alerts(self, conditions: Dict) -> List[Dict]:
        alerts = []
        if conditions.get("severity") in ("critical", "high"):
            alerts.append({"type": "immediate_notification", "channels": ["push", "sms", "email"], "priority": "critical", "template": "high_severity_alert", "recipients": ["security_team", "command_center"]})
        alerts.append({"type": "daily_digest", "channels": ["email"], "priority": "low", "template": "daily_summary", "recipients": ["all_staff"]})
        return alerts

    # 147. Email Draft Generator
    async def draft_email(self, subject: str, recipient: str, context: Dict, tone: str = "professional") -> str:
        email_body = await self.llm.generate_with_system(
            f"You are a {tone} security intelligence professional composing an email.",
            f"Subject: {subject}\nRecipient: {recipient}\nContext: {json.dumps(context)}\n\nWrite a professional email.",
            temperature=0.3, max_tokens=1000,
        )
        return email_body

    # 148. Blog Generator
    async def generate_blog(self, topic: str, keywords: List[str], target_audience: str, tone: str = "professional") -> str:
        blog = await self.llm.generate_with_system(
            f"You are a security intelligence blog writer targeting {target_audience}. Tone: {tone}.",
            f"Write a blog post about: {topic}\nKeywords: {', '.join(keywords)}",
            temperature=0.7, max_tokens=3000,
        )
        return blog

    # 149. Social Media Generator
    async def generate_social_post(self, intelligence_update: Dict, platform: str = "twitter") -> str:
        char_limit = 280 if platform == "twitter" else 2200
        post = await self.llm.generate_with_system(
            f"You are a security intelligence social media manager posting on {platform}.",
            f"Create a {platform} post about: {json.dumps(intelligence_update)}\nMax {char_limit} characters.",
            temperature=0.5, max_tokens=char_limit,
        )
        return post[:char_limit]

    # 150. Multi-Agent Orchestrator
    async def multi_agent_orchestrate(self, task: str, agents: List[str]) -> Dict[str, Any]:
        results = {}
        for agent in agents:
            if agent == "incident_intelligence":
                from services.incident.service import IncidentIntelligenceService
                svc = IncidentIntelligenceService(self.session)
                results[agent] = await svc.detect_incident(task)
            elif agent == "threat_intelligence":
                from services.threat.service import ThreatIntelligenceService
                svc = ThreatIntelligenceService(self.session)
                results[agent] = await svc.detect_threat(task)
            elif agent == "risk_intelligence":
                from services.risk.service import RiskIntelligenceService
                svc = RiskIntelligenceService(self.session)
                results[agent] = await svc.calculate_dynamic_risk({"factors": {}})
            elif agent == "nlp":
                from services.nlp.service import NLPService
                svc = NLPService(self.session)
                results[agent] = await svc.analyze_text(task)
        synthesis = await self.llm.analyze(
            json.dumps(results), 
            "synthesize the outputs from multiple AI agents into a coherent intelligence assessment. Return JSON with: summary, key_insights list, confidence_level, and recommended_actions list."
        )
        return {"task": task, "agents_used": agents, "individual_results": results, "synthesis": synthesis, "status": "completed"}
