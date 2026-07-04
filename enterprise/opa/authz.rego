package safetrack.authz

import future.keywords.if
import future.keywords.in

default allow = false

# RBAC-based authorization
allow if {
    input.action == "read"
    input.role in ["SUPER_ADMIN", "ADMIN", "ANALYST", "VIEWER", "AUDITOR"]
}

allow if {
    input.action == "write"
    input.role in ["SUPER_ADMIN", "ADMIN", "ANALYST"]
}

allow if {
    input.action == "delete"
    input.role in ["SUPER_ADMIN", "ADMIN"]
}

allow if {
    input.action == "admin"
    input.role == "SUPER_ADMIN"
}

# Resource ownership
allow if {
    input.action == "update"
    input.user_id == input.resource.owner_id
}

# ABAC: Organization-based access
allow if {
    input.action == "read"
    input.user.organization == input.resource.organization
}

# ABAC: Classification-based access
allow if {
    input.resource.classification == "UNCLASSIFIED"
}

allow if {
    input.resource.classification == "CONFIDENTIAL"
    input.user.clearance_level in ["CONFIDENTIAL", "SECRET", "TOP_SECRET"]
}

allow if {
    input.resource.classification == "SECRET"
    input.user.clearance_level in ["SECRET", "TOP_SECRET"]
}

allow if {
    input.resource.classification == "TOP_SECRET"
    input.user.clearance_level == "TOP_SECRET"
}

# Multi-tenant policy
allow if {
    input.user.tenant_id == input.resource.tenant_id
    input.action in ["read", "write"]
}

# Geographic restriction
deny_geo if {
    input.user.region != input.resource.region
    input.resource.region_sensitive == true
    input.action in ["write", "delete"]
}

# Time-based restriction
deny_time if {
    time.clock(input.timestamp)[3] < 6
    input.action in ["write", "delete"]
}

# Rate limit check (delegated to rate limiter)
allow with rate_limit as {
    "user_id": input.user_id,
    "action": input.action,
    "resource_type": input.resource.type
}

# Audit requirement
audit_required if {
    input.action in ["delete", "admin"]
    input.resource.classification in ["SECRET", "TOP_SECRET"]
}
