# ============================================================================
# Variables for the ionity.co.za Terraform root module
# ============================================================================

variable "cloudflare_api_token" {
  description = "Cloudflare API token with Zone:Read, DNS:Edit, Workers Routes:Edit and Zone Settings:Edit on ionity.co.za"
  type        = string
  sensitive   = true
  default     = null
}

variable "cloudflare_zone_id" {
  description = "Cloudflare zone ID for ionity.co.za"
  type        = string
  default     = "d1c9e85783d714e3e3d5ebac4a558042"
}
