# ============================================================================
# Outputs
# ============================================================================

output "zone_id" {
  description = "Cloudflare zone ID for ionity.co.za"
  value       = var.cloudflare_zone_id
}

output "zone_name" {
  description = "Cloudflare zone name"
  value       = local.zone_name
}
