package safetrack.incidents

import future.keywords.if
import future.keywords.in

# Incident-specific authorization policies

default allow = false

# Any authenticated user can report an incident
allow if {
    input.action == "create"
    input.user.role in ["SUPER_ADMIN", "ADMIN", "ANALYST", "FIELD_AGENT", "INTELLIGENCE_OFFICER"]
}

# Analysts and above can view incidents
allow if {
    input.action == "read"
    input.user.role in ["SUPER_ADMIN", "ADMIN", "ANALYST", "VIEWER", "INTELLIGENCE_OFFICER", "FIELD_AGENT"]
}

# Only assigned user or higher roles can update
allow if {
    input.action == "update"
    input.user.id == input.resource.assigned_to
}

allow if {
    input.action == "update"
    input.user.role in ["SUPER_ADMIN", "ADMIN", "ANALYST"]
}

# Delete restricted to admins
allow if {
    input.action == "delete"
    input.user.role in ["SUPER_ADMIN", "ADMIN"]
}

# Verify incident requires ANALYST or higher
allow if {
    input.action == "verify"
    input.user.role in ["SUPER_ADMIN", "ADMIN", "ANALYST"]
}

# Assign incidents
allow if {
    input.action == "assign"
    input.user.role in ["SUPER_ADMIN", "ADMIN", "ANALYST"]
}

# AI analysis trigger
allow if {
    input.action == "analyze"
    input.user.role in ["SUPER_ADMIN", "ADMIN", "ANALYST"]
}

# Export restrictions
allow if {
    input.action == "export"
    input.user.role in ["SUPER_ADMIN", "ADMIN", "ANALYST", "AUDITOR"]
}

# Bulk operations
allow if {
    input.action == "bulk_update"
    input.user.role in ["SUPER_ADMIN", "ADMIN"]
}

# Regional restriction for incidents
deny_region if {
    input.action in ["read", "update"]
    input.user.region != input.resource.region
    input.user.role == "FIELD_AGENT"
}

# Severity-based restrictions
deny_severity if {
    input.resource.severity == "CRITICAL"
    input.action in ["update", "delete"]
    not input.user.role in ["SUPER_ADMIN", "ADMIN"]
}

# Audit logging requirement for critical incidents
audit if {
    input.resource.severity in ["CRITICAL", "HIGH"]
    input.action in ["update", "delete", "verify"]
}
