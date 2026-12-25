# ============================================================================
# IONITY GLOBAL (PTY) LTD — Terraform root module for ionity.co.za
# Cloudflare zone + DNS + Workers routes + zone settings.
# Auth: export CLOUDFLARE_API_TOKEN (Zone:Read, DNS:Edit, Workers Routes:Edit, Zone Settings:Edit)
# ============================================================================

terraform {
  required_version = ">= 1.6.0"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }

  # Remote state (optional). Uncomment and create the R2 bucket / use a local backend.
  # backend "local" {
  #   path = "terraform.tfstate"
  # }
}

provider "cloudflare" {
  api_token = var.cloudflare_api_token
}
