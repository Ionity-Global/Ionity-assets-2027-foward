# ============================================================================
# Zone settings for ionity.co.za (performance + security baseline)
# cloudflare provider v5: one cloudflare_zone_setting per setting id.
# ============================================================================

locals {
  zone_settings = {
    always_use_https         = "on"
    automatic_https_rewrites = "on"
    brotli                   = "on"
    http3                    = "on"
    "0rtt"                   = "on"
    early_hints              = "on"
    opportunistic_encryption = "on"
    tls_1_3                  = "on"
    ssl                      = "full"
    min_tls_version          = "1.2"
    security_level           = "medium"
    cache_level              = "aggressive"
  }
}

resource "cloudflare_zone_setting" "ionity" {
  for_each = local.zone_settings

  zone_id    = var.cloudflare_zone_id
  setting_id = each.key
  value      = each.value
}
