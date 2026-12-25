# ============================================================================
# Cloudflare Workers routes for ionity.co.za subdomains
# Workers are deployed from their own repositories (keyview-edge, sky-mcp,
# ionity-nft, sally-admin-portal). Terraform owns the route bindings only.
# ============================================================================

locals {
  workers_routes = {
    "key-scan.ionity.co.za/*"             = "keyview-edge"
    "sky.ionity.co.za/*"                  = "sky-mcp"
    "nft.ionity.co.za/*"                  = "ionity-nft"
    "www.ionity.co.za/data-deletion-sally*" = "sally-admin-portal"
    "www.ionity.co.za/privacy-sally*"     = "sally-admin-portal"
    "www.ionity.co.za/terms-sally*"       = "sally-admin-portal"
    "ionity.co.za/data-deletion-sally*"   = "sally-admin-portal"
    "ionity.co.za/privacy-sally*"         = "sally-admin-portal"
    "ionity.co.za/terms-sally*"           = "sally-admin-portal"
  }
}

resource "cloudflare_workers_route" "route" {
  for_each = local.workers_routes

  zone_id = var.cloudflare_zone_id
  pattern = each.key
  script  = each.value
}
