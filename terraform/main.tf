terraform {
  required_version = ">= 1.5"

  required_providers {
    upstash = {
      source  = "upstash/upstash"
      version = "~> 1.5"
    }
  }
}

# ──────────────────────────────────────────────
# Upstash Redis (Serverless — free tier)
# ──────────────────────────────────────────────

provider "upstash" {
  email   = var.upstash_email
  api_key = var.upstash_api_key
}

resource "upstash_redis_database" "main" {
  database_name = var.project_name
  region        = var.upstash_region
  tls           = true
  eviction      = true
}

# ──────────────────────────────────────────────
# Outputs for application configuration
# ──────────────────────────────────────────────

output "redis_endpoint" {
  value       = upstash_redis_database.main.endpoint
  description = "Redis endpoint for the backend"
}

output "redis_password" {
  value       = upstash_redis_database.main.password
  sensitive   = true
  description = "Redis password"
}

output "redis_url" {
  value       = "rediss://default:${upstash_redis_database.main.password}@${upstash_redis_database.main.endpoint}:6379"
  sensitive   = true
  description = "Full Redis connection URL (TLS) — set as REDIS_URL env var"
}
