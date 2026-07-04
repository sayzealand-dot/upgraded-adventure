import logging
import os
import re
import traceback
from typing import Any, Dict, List, Optional, TypedDict

logger = logging.getLogger("safetrack-ai")

try:
    from langgraph.graph import StateGraph, END
    HAS_LANGGRAPH = True
except ImportError:
    HAS_LANGGRAPH = False

try:
    from langchain_openai import ChatOpenAI
    HAS_OPENAI = True
except ImportError:
    HAS_OPENAI = False

try:
    from langchain.schema import SystemMessage, HumanMessage
    HAS_LANGCHAIN = True
except ImportError:
    HAS_LANGCHAIN = False

_THREAT_CATEGORIES = {
    "TERRORIST_ATTACK": {"base_score": 90, "keywords": ["bomb", "explos", "terror", "attack", "jihad", "isis", "al-qaeda", "ied", "suicide"]},
    "KIDNAPPING": {"base_score": 85, "keywords": ["kidnap", "hostage", "abduct", "ransom", "captive"]},
    "ARMED_ASSAULT": {"base_score": 80, "keywords": ["shooting", "gun", "armed", "assault", "weapon", "rifle", "pistol", "firearm"]},
    "CYBER_ATTACK": {"base_score": 75, "keywords": ["cyber", "hack", "breach", "malware", "ransomware", "phishing", "ddos", "data leak"]},
    "SECURITY_BREACH": {"base_score": 70, "keywords": ["breach", "intrusion", "unauthorized", "trespass", "infiltrat"]},
    "NATURAL_DISASTER": {"base_score": 65, "keywords": ["earthquake", "flood", "hurricane", "tsunami", "wildfire", "tornado", "natural disaster"]},
    "PROTEST": {"base_score": 50, "keywords": ["protest", "riot", "demonstration", "rally", "civil unrest", "protesters"]},
    "ACCIDENT": {"base_score": 40, "keywords": ["accident", "crash", "collision", "derail", "explosion"]},
    "FRAUD": {"base_score": 35, "keywords": ["fraud", "scam", "embezzle", "forgery", "counterfeit"]},
    "SUSPICIOUS_ACTIVITY": {"base_score": 30, "keywords": ["suspicious", "unusual", "unidentified", "unknown"]},
    "GENERIC": {"base_score": 20, "keywords": []},
}

_ENTITY_PATTERNS = {
    "PERSON": [
        re.compile(r"(?:Mr|Mrs|Ms|Dr|Prof)\.\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)"),
        re.compile(r"([A-Z][a-z]+(?:\s+[A-Z][a-z]+){2,})"),
    ],
    "ORG": [
        re.compile(r"(?:the\s+)?([A-Z][a-z]*(?:\s+[A-Z][a-z]*){1,5})\s+(?:Inc|Corp|LLC|Ltd|Group|Organization|Authority|Agency|Bureau|Force|Party|Front|Army|Group)"),
        re.compile(r"([A-Z]{2,}(?:\s+[A-Z]{2,})*)"),
    ],
    "GPE": [
        re.compile(r"(?:in|at|near|from|to)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})"),
    ],
    "LOC": [
        re.compile(r"(?:the\s+)?([A-Z][a-z]*(?:\s+[A-Z][a-z]*){1,3})\s+(?:Street|Avenue|Road|Boulevard|Building|Airport|Port|Station|Bridge|Tunnel|Square|Park)"),
    ],
}

_SEVERITY_KEYWORDS = [
    "explosive", "weapon", "mass casualty", "imminent", "active shooter",
    "chemical", "biological", "nuclear", "radiological", "cbrn",
    "coordinated", "simultaneous", "multiple", "casualt", "fatality",
    "critical", "severe", "emergency", "code red", "lockdown",
]

_RECOMMENDATION_TEMPLATES = {
    "TERRORIST_ATTACK": [
        "Coordinate with counter-terrorism units for joint assessment",
        "Check for claims of responsibility across intelligence channels",
        "Alert all nearby facilities to increase security posture",
    ],
    "KIDNAPPING": [
        "Alert hostage negotiation team for immediate deployment",
        "Preserve all communication channels for forensic analysis",
    ],
    "CYBER_ATTACK": [
        "Engage cybersecurity incident response team immediately",
        "Isolate affected systems and preserve forensic evidence",
    ],
    "NATURAL_DISASTER": [
        "Alert emergency management services for coordination",
        "Initiate evacuation plans for affected zones",
    ],
    "ARMED_ASSAULT": [
        "Deploy tactical response unit to the location",
        "Secure perimeter and establish casualty triage",
    ],
    "SECURITY_BREACH": [
        "Conduct immediate perimeter sweep and access audit",
        "Review surveillance footage for suspect identification",
    ],
    "PROTEST": [
        "Monitor social media for protest coordination signals",
        "Coordinate with local law enforcement for crowd management",
    ],
    "ACCIDENT": [
        "Dispatch emergency medical services to the scene",
        "Secure area for investigation and evidence collection",
    ],
    "FRAUD": [
        "Engage financial crimes investigation unit",
        "Preserve all financial records and digital evidence",
    ],
    "SUSPICIOUS_ACTIVITY": [
        "Increase surveillance density in the area",
        "Flag for pattern analysis against known threat indicators",
    ],
}


class State(TypedDict):
    incident_data: Dict[str, Any]
    analysis_result: Dict[str, Any]
    entities: List[Dict[str, Any]]
    classification: Optional[Dict[str, Any]]
    threat_score: float
    recommendations: List[str]
    verified: bool
    confidence: float


class IntelligenceAgent:
    def __init__(self):
        self._llm = None
        self._use_llm = False
        self._init_llm()

    def _init_llm(self):
        api_key = os.environ.get("OPENAI_API_KEY")
        if api_key and HAS_OPENAI and HAS_LANGCHAIN:
            try:
                self._llm = ChatOpenAI(
                    model=os.environ.get("OPENAI_MODEL", "gpt-4o-mini"),
                    temperature=0.1,
                    api_key=api_key,
                )
                self._use_llm = True
                logger.info("IntelligenceAgent: OpenAI LLM initialized")
            except Exception as e:
                logger.warning(f"IntelligenceAgent: Failed to init LLM: {e}")
                self._use_llm = False
        else:
            logger.info("IntelligenceAgent: No OPENAI_API_KEY set, using rule-based analysis")

    def _build_graph(self) -> StateGraph:
        workflow = StateGraph(State)

        workflow.add_node("extract_information", self._extract_information_node)
        workflow.add_node("classify_threat", self._classify_threat_node)
        workflow.add_node("analyze_risk", self._analyze_risk_node)
        workflow.add_node("verify_intelligence", self._verify_intelligence_node)
        workflow.add_node("generate_recommendations", self._generate_recommendations_node)
        workflow.add_node("report", self._report_node)

        workflow.set_entry_point("extract_information")

        workflow.add_edge("extract_information", "classify_threat")
        workflow.add_edge("classify_threat", "analyze_risk")
        workflow.add_edge("analyze_risk", "verify_intelligence")
        workflow.add_edge("verify_intelligence", "generate_recommendations")
        workflow.add_edge("generate_recommendations", "report")
        workflow.add_edge("report", END)

        return workflow.compile()

    # ------------------------------------------------------------------
    # Nodes
    # ------------------------------------------------------------------

    def _extract_information_node(self, state: State) -> dict:
        try:
            incident_data = state["incident_data"]
            text = f"{incident_data.get('title', '')}. {incident_data.get('description', '')}".strip()
            entities = self._extract_entities(text)
            return {
                "entities": entities,
                "analysis_result": {"entities_extracted": len(entities), "text_length": len(text)},
            }
        except Exception as e:
            logger.error(f"extract_information_node failed: {e}\n{traceback.format_exc()}")
            return {"entities": [], "analysis_result": {"error": str(e)}}

    def _classify_threat_node(self, state: State) -> dict:
        try:
            incident_data = state["incident_data"]
            text = f"{incident_data.get('title', '')}. {incident_data.get('description', '')}".strip()

            if self._use_llm:
                classification = self._llm_classify(text)
            else:
                classification = self._rule_classify(text)

            return {"classification": classification}
        except Exception as e:
            logger.error(f"classify_threat_node failed: {e}\n{traceback.format_exc()}")
            return {"classification": {"category": "GENERIC", "confidence": 0.1, "error": str(e)}}

    def _analyze_risk_node(self, state: State) -> dict:
        try:
            incident_data = state["incident_data"]
            text = f"{incident_data.get('title', '')}. {incident_data.get('description', '')}".strip()
            category = state["classification"].get("category", "GENERIC") if state.get("classification") else "GENERIC"

            threat_score = self._calculate_threat_score(text, category)
            confidence = self._calculate_confidence(state)

            return {"threat_score": threat_score, "confidence": confidence}
        except Exception as e:
            logger.error(f"analyze_risk_node failed: {e}\n{traceback.format_exc()}")
            return {"threat_score": 0.0, "confidence": 0.0}

    def _verify_intelligence_node(self, state: State) -> dict:
        try:
            incident_data = state["incident_data"]
            text = f"{incident_data.get('title', '')}. {incident_data.get('description', '')}".strip()
            category = state["classification"].get("category", "GENERIC") if state.get("classification") else "GENERIC"
            threat_score = state.get("threat_score", 0)

            if self._use_llm:
                verified, verifier_notes = self._llm_verify(text, category, threat_score)
            else:
                verified, verifier_notes = self._rule_verify(text, category, threat_score)

            result = state.get("analysis_result", {})
            result["verification_notes"] = verifier_notes
            return {"verified": verified, "analysis_result": result}
        except Exception as e:
            logger.error(f"verify_intelligence_node failed: {e}\n{traceback.format_exc()}")
            return {"verified": False, "analysis_result": {"verification_error": str(e)}}

    def _generate_recommendations_node(self, state: State) -> dict:
        try:
            category = state["classification"].get("category", "GENERIC") if state.get("classification") else "GENERIC"
            threat_score = state.get("threat_score", 0)
            verified = state.get("verified", False)
            confidence = state.get("confidence", 0)

            recommendations = self._build_recommendations(category, threat_score, verified, confidence)
            return {"recommendations": recommendations}
        except Exception as e:
            logger.error(f"generate_recommendations_node failed: {e}\n{traceback.format_exc()}")
            return {"recommendations": ["Unable to generate recommendations due to processing error"]}

    def _report_node(self, state: State) -> dict:
        try:
            if self._use_llm:
                report = self._llm_report(state)
            else:
                report = self._rule_report(state)

            result = state.get("analysis_result", {})
            result["final_report"] = report
            return {"analysis_result": result}
        except Exception as e:
            logger.error(f"report_node failed: {e}\n{traceback.format_exc()}")
            return {"analysis_result": {"final_report": "Report generation failed", "error": str(e)}}

    # ------------------------------------------------------------------
    # Entity extraction (rule-based)
    # ------------------------------------------------------------------

    @staticmethod
    def _extract_entities(text: str) -> List[Dict[str, Any]]:
        results = []
        seen = set()
        for entity_type, patterns in _ENTITY_PATTERNS.items():
            for pattern in patterns:
                for match in pattern.finditer(text):
                    groups = match.groups()
                    entity_text = None
                    for g in groups:
                        if g:
                            entity_text = g.strip()
                            break
                    if not entity_text:
                        entity_text = match.group(0).strip()
                    normalized = entity_text.strip()
                    if normalized.lower() in seen:
                        continue
                    if entity_type == "PERSON" and len(normalized.split()) < 2:
                        continue
                    seen.add(normalized.lower())
                    results.append({
                        "type": entity_type,
                        "text": normalized,
                        "confidence": round(0.6 + (len(normalized) / 50), 2),
                    })
        return results

    # ------------------------------------------------------------------
    # Classification
    # ------------------------------------------------------------------

    def _llm_classify(self, text: str) -> dict:
        try:
            categories = list(_THREAT_CATEGORIES.keys())
            prompt = (
                f"Analyze the following incident report and classify it into exactly one of these threat categories: "
                f"{', '.join(categories)}.\n\n"
                f"Incident: {text}\n\n"
                f"Respond with a JSON object containing:\n"
                f"- 'category': the best matching category\n"
                f"- 'confidence': a float between 0 and 1\n"
                f"- 'reasoning': a brief explanation"
            )
            messages = [
                SystemMessage(content="You are a senior intelligence analyst. Provide concise, accurate threat classification."),
                HumanMessage(content=prompt),
            ]
            response = self._llm.invoke(messages)
            content = response.content.strip()
            try:
                import json
                parsed = json.loads(content)
                return {
                    "category": parsed.get("category", "GENERIC"),
                    "confidence": min(1.0, max(0.0, float(parsed.get("confidence", 0.5)))),
                    "reasoning": parsed.get("reasoning", ""),
                    "source": "llm",
                }
            except (json.JSONDecodeError, ValueError, TypeError):
                match = re.search(r"category['\"]?\s*:\s*['\"]?(\w+)", content, re.IGNORECASE)
                if match:
                    cat = match.group(1).upper()
                    if cat in _THREAT_CATEGORIES:
                        return {"category": cat, "confidence": 0.7, "source": "llm_parse"}
                return {"category": "GENERIC", "confidence": 0.5, "source": "llm_fallback"}
        except Exception as e:
            logger.warning(f"LLM classification failed: {e}")
            return self._rule_classify(text)

    @staticmethod
    def _rule_classify(text: str) -> dict:
        lower_text = text.lower()
        category_scores = {}
        for cat_name, cat_info in _THREAT_CATEGORIES.items():
            score = 0
            for kw in cat_info["keywords"]:
                count = lower_text.count(kw)
                if count > 0:
                    score += count * 10
            if score > 0:
                category_scores[cat_name] = score

        best_category = "GENERIC"
        if category_scores:
            best_category = max(category_scores, key=category_scores.get)

        matched = [kw for kw in _THREAT_CATEGORIES[best_category]["keywords"] if kw in lower_text]
        confidence = 0.5
        if matched:
            coverage = sum(len(kw) for kw in matched) / max(len(text), 1)
            confidence = min(0.95, 0.5 + coverage)

        return {
            "category": best_category,
            "confidence": round(confidence, 2),
            "subcategories": matched,
            "source": "rule",
        }

    # ------------------------------------------------------------------
    # Risk & confidence scoring
    # ------------------------------------------------------------------

    @staticmethod
    def _calculate_threat_score(text: str, category: str) -> float:
        cat_info = _THREAT_CATEGORIES.get(category, _THREAT_CATEGORIES["GENERIC"])
        base_score = cat_info["base_score"]
        lower_text = text.lower()
        multiplier = 1.0
        for kw in _SEVERITY_KEYWORDS:
            if kw in lower_text:
                multiplier += 0.05
        return min(100.0, max(0.0, base_score * multiplier))

    @staticmethod
    def _calculate_confidence(state: State) -> float:
        classification = state.get("classification", {})
        entities = state.get("entities", [])
        class_conf = classification.get("confidence", 0.5) if classification else 0.5
        entity_bonus = min(0.2, len(entities) * 0.03)
        return round(min(100.0, max(0.0, (class_conf + entity_bonus) * 100)), 2)

    # ------------------------------------------------------------------
    # Verification
    # ------------------------------------------------------------------

    def _llm_verify(self, text: str, category: str, threat_score: float) -> tuple:
        try:
            prompt = (
                f"As a senior intelligence analyst, verify the following intelligence assessment:\n\n"
                f"Incident: {text}\n"
                f"Classified as: {category}\n"
                f"Threat score: {threat_score}/100\n\n"
                f"Does this assessment appear accurate? Consider:\n"
                f"- Consistency with known threat patterns\n"
                f"- Credibility and plausibility\n"
                f"- Any red flags or contradictory signals\n\n"
                f"Respond with JSON: {{\"verified\": true/false, \"confidence\": 0.0-1.0, \"notes\": \"...\"}}"
            )
            messages = [
                SystemMessage(content="You are a senior intelligence analyst validating assessments."),
                HumanMessage(content=prompt),
            ]
            response = self._llm.invoke(messages)
            content = response.content.strip()
            import json
            parsed = json.loads(content)
            verified = bool(parsed.get("verified", False))
            notes = parsed.get("notes", "LLM verification completed")
            return verified, notes
        except Exception as e:
            logger.warning(f"LLM verification failed: {e}")
            return self._rule_verify(text, category, threat_score)

    @staticmethod
    def _rule_verify(text: str, category: str, threat_score: float) -> tuple:
        lower_text = text.lower()
        red_flags = 0
        red_flag_keywords = ["unconfirmed", "rumor", "alleged", "unverified", "possibly", "maybe", "source said"]
        for kw in red_flag_keywords:
            if kw in lower_text:
                red_flags += 1

        cross_ref_count = 0
        cat_info = _THREAT_CATEGORIES.get(category, _THREAT_CATEGORIES["GENERIC"])
        for kw in cat_info["keywords"]:
            if kw in lower_text:
                cross_ref_count += 1

        if threat_score >= 70 and cross_ref_count >= 2:
            return True, f"High-threat assessment corroborated by {cross_ref_count} threat indicators"
        elif threat_score >= 40 and cross_ref_count >= 1:
            return True, f"Assessment supported by {cross_ref_count} matching pattern(s)"
        elif red_flags == 0 and cross_ref_count >= 1:
            return True, "No contradictory signals; pattern match confirmed"
        elif red_flags > cross_ref_count:
            return False, f"Assessment contains {red_flags} unverified claims; requires additional sourcing"
        else:
            return True, "Assessment accepted with low confidence; monitor for updates"

    # ------------------------------------------------------------------
    # Recommendations
    # ------------------------------------------------------------------

    @staticmethod
    def _build_recommendations(category: str, threat_score: float, verified: bool, confidence: float) -> list:
        recommendations = []

        if threat_score >= 80:
            recommendations.append("ESCALATE: Immediate review by senior intelligence team required")
            recommendations.append("NOTIFY: Appropriate law enforcement and security agencies")
            if verified:
                recommendations.append("ACTIVATE: Emergency response protocol — verified high-threat assessment")
            else:
                recommendations.append("PENDING: Further verification before full protocol activation")
        elif threat_score >= 60:
            recommendations.append("PRIORITY: Flag for review within 2 hours by intelligence duty officer")
            recommendations.append("CORRELATE: Cross-reference with active threat databases")
        elif threat_score >= 40:
            recommendations.append("MONITOR: Track for related incidents and emerging patterns")
            recommendations.append("WATCHLIST: Add to active monitoring queue")
        else:
            recommendations.append("LOG: File for routine record keeping and trend analysis")
            recommendations.append("INFO: No immediate action required at this time")

        cat_recs = _RECOMMENDATION_TEMPLATES.get(category, [])
        recommendations.extend(cat_recs)

        if confidence < 0.4:
            recommendations.append("CAUTION: Low confidence assessment — seek additional intelligence sources")
        elif confidence >= 0.8:
            recommendations.append("CONFIDENCE: High-confidence assessment — disseminate to stakeholders")

        return recommendations

    # ------------------------------------------------------------------
    # Final report
    # ------------------------------------------------------------------

    def _llm_report(self, state: State) -> str:
        try:
            incident_data = state.get("incident_data", {})
            entities = state.get("entities", [])
            classification = state.get("classification", {})
            threat_score = state.get("threat_score", 0)
            verified = state.get("verified", False)
            confidence = state.get("confidence", 0)
            recommendations = state.get("recommendations", [])

            prompt = (
                f"Generate a concise intelligence analysis report based on the following:\n\n"
                f"Title: {incident_data.get('title', 'N/A')}\n"
                f"Description: {incident_data.get('description', 'N/A')}\n"
                f"Entities: {entities}\n"
                f"Classification: {classification}\n"
                f"Threat Score: {threat_score}/100\n"
                f"Verified: {verified}\n"
                f"Confidence: {confidence}%\n"
                f"Recommendations: {recommendations}\n\n"
                f"Format as a structured report with sections: Summary, Assessment, and Recommended Actions."
            )
            messages = [
                SystemMessage(content="You are a senior intelligence analyst. Generate a professional, concise intelligence report."),
                HumanMessage(content=prompt),
            ]
            response = self._llm.invoke(messages)
            return response.content.strip()
        except Exception as e:
            logger.warning(f"LLM report generation failed: {e}")
            return self._rule_report(state)

    @staticmethod
    def _rule_report(state: State) -> str:
        incident_data = state.get("incident_data", {})
        classification = state.get("classification", {})
        threat_score = state.get("threat_score", 0)
        verified = state.get("verified", False)
        confidence = state.get("confidence", 0)
        entities = state.get("entities", [])
        recommendations = state.get("recommendations", [])

        title = incident_data.get("title", "Untitled Incident")
        category = classification.get("category", "GENERIC") if classification else "GENERIC"

        level = "CRITICAL" if threat_score >= 80 else ("HIGH" if threat_score >= 60 else ("MEDIUM" if threat_score >= 40 else "LOW"))
        status = "VERIFIED" if verified else "UNVERIFIED"
        entity_summary = ", ".join(f"{e['text']} ({e['type']})" for e in entities[:5]) if entities else "None identified"
        rec_bullets = "\n".join(f"  - {r}" for r in recommendations)

        return (
            f"=== INTELLIGENCE ANALYSIS REPORT ===\n\n"
            f"INCIDENT: {title}\n"
            f"CLASSIFICATION: {category}\n"
            f"THREAT LEVEL: {level} ({threat_score}/100)\n"
            f"STATUS: {status}\n"
            f"CONFIDENCE: {confidence}%\n\n"
            f"--- Entities of Interest ---\n{entity_summary}\n\n"
            f"--- Intelligence Assessment ---\n"
            f"The incident has been classified as {category} with a threat score of {threat_score}/100. "
            f"Confidence in this assessment is {confidence}%. "
            f"The analysis has {'been verified' if verified else 'not yet been fully verified'} "
            f"against known intelligence patterns.\n\n"
            f"--- Recommended Actions ---\n{rec_bullets}\n"
            f"\n=== END OF REPORT ==="
        )

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    async def run(self, data: dict) -> dict:
        if not HAS_LANGGRAPH:
            logger.error("IntelligenceAgent: langgraph is not installed")
            return self._fallback_run(data)

        initial_state: State = {
            "incident_data": data,
            "analysis_result": {},
            "entities": [],
            "classification": None,
            "threat_score": 0.0,
            "recommendations": [],
            "verified": False,
            "confidence": 0.0,
        }

        try:
            graph = self._build_graph()
            final_state = await graph.ainvoke(initial_state)
            logger.info(f"IntelligenceAgent: Analysis complete for {data.get('incident_id', 'unknown')}")
            return {
                "incident_id": data.get("incident_id"),
                "entities": final_state.get("entities", []),
                "classification": final_state.get("classification"),
                "threat_score": final_state.get("threat_score", 0),
                "verified": final_state.get("verified", False),
                "confidence": final_state.get("confidence", 0),
                "recommendations": final_state.get("recommendations", []),
                "analysis_result": final_state.get("analysis_result", {}),
                "status": "complete",
            }
        except Exception as e:
            logger.error(f"IntelligenceAgent: Graph execution failed: {e}\n{traceback.format_exc()}")
            return self._fallback_run(data)

    def _fallback_run(self, data: dict) -> dict:
        logger.info("IntelligenceAgent: Running fallback analysis (no langgraph)")
        text = f"{data.get('title', '')}. {data.get('description', '')}".strip()
        entities = self._extract_entities(text)
        classification = self._rule_classify(text)
        category = classification.get("category", "GENERIC")
        threat_score = self._calculate_threat_score(text, category)
        verified, notes = self._rule_verify(text, category, threat_score)
        confidence = round(
            min(100.0, max(0.0, (classification.get("confidence", 0.5) + min(0.2, len(entities) * 0.03)) * 100)), 2
        )
        recommendations = self._build_recommendations(category, threat_score, verified, confidence)
        report = self._rule_report({
            "incident_data": data,
            "entities": entities,
            "classification": classification,
            "threat_score": threat_score,
            "verified": verified,
            "confidence": confidence,
            "recommendations": recommendations,
        })

        return {
            "incident_id": data.get("incident_id"),
            "entities": entities,
            "classification": classification,
            "threat_score": threat_score,
            "verified": verified,
            "confidence": confidence,
            "recommendations": recommendations,
            "analysis_result": {"final_report": report, "verification_notes": notes},
            "status": "complete",
        }
