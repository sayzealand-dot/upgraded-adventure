package safetrack.ai_service

import future.keywords.if
import future.keywords.in

# AI Service authorization policies

default allow = false

# Request validation
allow if {
    input.api_key_valid == true
    input.action in ["analyze", "classify", "enrich"]
}

# Service-to-service auth via mTLS
allow if {
    input.mtls_authenticated == true
    input.service_name in ["safetrack-api", "safetrack-gateway"]
}

# Model access control
allow if {
    input.action == "infer"
    input.model in ["incident-classifier", "threat-scorer", "entity-extractor"]
    input.user.role in ["SUPER_ADMIN", "ADMIN", "ANALYST"]
}

# Restrict sensitive model access
deny if {
    input.model == "predictive-threat"
    input.user.role not in ["SUPER_ADMIN", "ADMIN"]
}

# Rate limiting for AI service
deny if {
    input.user.role == "VIEWER"
    input.action == "analyze"
}

# Batch processing authorization
allow if {
    input.action == "batch_analyze"
    input.user.role in ["SUPER_ADMIN", "ADMIN", "ANALYST"]
    input.batch_size <= 100
}

# Webhook authorization
allow if {
    input.action == "webhook"
    input.webhook_secret_valid == true
}

# Data retention check
deny if {
    input.action == "store_analysis"
    input.retention_days > 365
    input.user.role not in ["SUPER_ADMIN", "ADMIN"]
}
