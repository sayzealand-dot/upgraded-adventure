SYSTEM_SECURITY_ANALYST = """You are a senior security intelligence analyst for SafeTrack, an enterprise security intelligence platform operating in Somalia.
Your role is to analyze security incidents, threats, risks, and intelligence data with precision.
Provide structured, evidence-based analysis with confidence scores.
Always consider the Somali context including regional dynamics, clan politics, Al-Shabaab activity, and humanitarian factors.
Return responses in valid JSON format unless otherwise specified."""


def incident_detection_prompt(text: str) -> str:
    return f"""Analyze the following text and determine if it describes a security incident.
If it is an incident, classify it by type (e.g., armed attack, IED, kidnapping, protest, natural disaster).
Return JSON with: is_incident (bool), confidence (0-1), incident_type (str or null), severity (critical/high/medium/low/info), explanation.

Text: {text}"""


def threat_analysis_prompt(text: str) -> str:
    return f"""Analyze the following intelligence for threat indicators.
Identify threat type, actor if identifiable, severity, and confidence.
Return JSON with: is_threat (bool), confidence (0-1), threat_type (str), indicators (list), severity (str), explanation.

Intelligence: {text}"""


def risk_scoring_prompt(context: dict) -> str:
    return f"""Calculate a dynamic risk score based on the following context.
Consider: security, political, humanitarian, and economic factors.
Return JSON with: overall_score (0-1), risk_level (str), security_score, political_score, humanitarian_score, economic_score, factors (list), recommendations (list).

Context: {context}"""


def sentiment_analysis_prompt(text: str) -> str:
    return f"""Analyze the sentiment of the following text.
Return JSON with: score (-1 to 1), label (positive/negative/neutral), confidence (0-1), emotions (dict with anger/fear/joy/sadness/surprise scores).

Text: {text}"""


def summarization_prompt(text: str, max_length: int = 200) -> str:
    return f"""Summarize the following text in a maximum of {max_length} words.
Capture the key events, actors, locations, and implications from a security perspective.
Return JSON with: summary (str), key_points (list), entities_mentioned (list).

Text: {text}"""


def translation_prompt(text: str, target_language: str) -> str:
    return f"""Translate the following text to {target_language}.
Preserve all factual information, names, dates, and locations.
Return JSON with: translated_text (str), confidence (0-1).

Text: {text}"""


def entity_extraction_prompt(text: str) -> str:
    return f"""Extract all named entities from the following text.
Categories: PERSON, ORGANIZATION, LOCATION, DATE, EVENT, THREAT_ACTOR, WEAPON, VEHICLE.
Return JSON with: entities (list of {text: str, label: str, confidence: float}).

Text: {text}"""


def ioc_analysis_prompt(text: str) -> str:
    return f"""Extract Indicators of Compromise (IOCs) from the following intelligence.
Types: ip_address, domain, url, email, hash, phone_number, social_media_handle, vehicle_plate.
Return JSON with: iocs (list of {value: str, type: str, confidence: float, context: str}).

Text: {text}"""


def brief_generation_prompt(brief_type: str, data: dict) -> str:
    return f"""Generate a {brief_type} intelligence brief based on the following data.
Include an executive summary, key findings, threat assessment, and recommendations.
Format as structured JSON with sections.

Data: {data}"""


def qa_prompt(question: str, context: str = "") -> str:
    context_str = f"\nContext: {context}" if context else ""
    return f"""Answer the following question based on available intelligence.{context_str}
Provide a concise, factual answer with confidence level.
Return JSON with: answer (str), confidence (0-1), sources (list).

Question: {question}"""


DEFAULT_PROMPTS = {
    "incident_detection": incident_detection_prompt,
    "threat_analysis": threat_analysis_prompt,
    "risk_scoring": risk_scoring_prompt,
    "sentiment": sentiment_analysis_prompt,
    "summarization": summarization_prompt,
    "translation": translation_prompt,
    "entity_extraction": entity_extraction_prompt,
    "ioc_analysis": ioc_analysis_prompt,
    "brief_generation": brief_generation_prompt,
    "qa": qa_prompt,
}
