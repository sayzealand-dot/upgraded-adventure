from enum import Enum


class Severity(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"
    INFO = "info"


class IncidentStatus(str, Enum):
    DETECTED = "detected"
    VERIFIED = "verified"
    ANALYZING = "analyzing"
    ESCALATED = "escalated"
    RESOLVED = "resolved"
    DISMISSED = "dismissed"


class ThreatActorType(str, Enum):
    STATE = "state"
    NON_STATE = "non_state"
    INDIVIDUAL = "individual"
    ORGANIZATION = "organization"
    CYBER = "cyber"
    UNKNOWN = "unknown"


class RiskLevel(str, Enum):
    EXTREME = "extreme"
    HIGH = "high"
    ELEVATED = "elevated"
    GUARDED = "guarded"
    LOW = "low"


class SourceType(str, Enum):
    TWITTER = "twitter"
    TELEGRAM = "telegram"
    FACEBOOK = "facebook"
    TIKTOK = "tiktok"
    YOUTUBE = "youtube"
    RSS = "rss"
    NEWS = "news"
    GOVERNMENT = "government"
    EMBASSY = "embassy"
    NGO = "ngo"
    NISA = "nisa"
    OCHA = "ocha"
    CUSTOM = "custom"


class Language(str, Enum):
    SOMALI = "so"
    ENGLISH = "en"
    ARABIC = "ar"
    UNKNOWN = "unknown"


class DocumentType(str, Enum):
    PDF = "pdf"
    IMAGE = "image"
    WORD = "word"
    EXCEL = "excel"
    TEXT = "text"
    HTML = "html"
    UNKNOWN = "unknown"


class LLMProvider(str, Enum):
    OPENAI = "openai"
    ANTHROPIC = "anthropic"
    GEMINI = "gemini"
    LLAMA = "llama"
    DEEPSEEK = "deepseek"
    MISTRAL = "mistral"


class EventType(str, Enum):
    INCIDENT_CREATED = "incident.created"
    INCIDENT_UPDATED = "incident.updated"
    INCIDENT_ANALYZED = "incident.analyzed"
    THREAT_DETECTED = "threat.detected"
    RISK_UPDATED = "risk.updated"
    ALERT_TRIGGERED = "alert.triggered"
    OSINT_COLLECTED = "osint.collected"
    DOCUMENT_PROCESSED = "document.processed"
    PREDICTION_READY = "prediction.ready"
    EMBEDDING_UPDATED = "embedding.updated"


SOMALI_REGIONS = [
    "Awdal", "Bakool", "Banadir", "Bari", "Bay", "Galguduud",
    "Gedo", "Hiran", "Lower Juba", "Middle Juba", "Lower Shebelle",
    "Middle Shebelle", "Mudug", "Nugaal", "Sanaag", "Sool", "Togdheer",
    "Woqooyi Galbeed",
]

SEVERITY_WEIGHTS = {
    Severity.CRITICAL: 1.0,
    Severity.HIGH: 0.8,
    Severity.MEDIUM: 0.5,
    Severity.LOW: 0.3,
    Severity.INFO: 0.1,
}

MITRE_ATTACK_TACTICS = [
    "reconnaissance", "resource_development", "initial_access",
    "execution", "persistence", "privilege_escalation", "defense_evasion",
    "credential_access", "discovery", "lateral_movement", "collection",
    "command_and_control", "exfiltration", "impact",
]
