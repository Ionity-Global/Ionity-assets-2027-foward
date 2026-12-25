# ============================================================================
# IONITY GLOBAL (PTY) LTD — Cloudflare DNS for ionity.co.za
# Managed by Terraform. Generated from the live zone export (2026-12-25).
# Provider: cloudflare/cloudflare. Auth: CLOUDFLARE_API_TOKEN (Zone:Read + DNS:Edit)
# ============================================================================

locals {
  zone_name = "ionity.co.za"
}

# ── _acme-challenge.format.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_001" {
  zone_id = var.cloudflare_zone_id
  name    = "_acme-challenge.format.ionity.co.za"
  type    = "TXT"
  content = "\"0xMMBKT4RSzXgGOgFBVGFkz1WO5TmGj2hvjOwZOeN7c\""
  ttl     = 1
  proxied = false
}

# ── _acme-challenge.iam.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_002" {
  zone_id = var.cloudflare_zone_id
  name    = "_acme-challenge.iam.ionity.co.za"
  type    = "TXT"
  content = "o-7Am0AEILp3pO5HylgmrNUGfHfyTuP1H5vKsfxy6yI"
  ttl     = 1
  proxied = false
}

# ── _acme-challenge.pdf.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_003" {
  zone_id = var.cloudflare_zone_id
  name    = "_acme-challenge.pdf.ionity.co.za"
  type    = "TXT"
  content = "ECKCna1zhV4wFWsSWyl1myocfkySprHzQ8XX6qz7Juo"
  ttl     = 1
  proxied = false
}

# ── _acme-challenge.prep.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_004" {
  zone_id = var.cloudflare_zone_id
  name    = "_acme-challenge.prep.ionity.co.za"
  type    = "TXT"
  content = "L-kng3au0j3fv3eI8gxg6wWTZKbKZlGKFeUijNGZ0CY"
  ttl     = 60
  proxied = false
}

# ── _dmarc.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_005" {
  zone_id = var.cloudflare_zone_id
  name    = "_dmarc.ionity.co.za"
  type    = "TXT"
  content = "\"v=DMARC1; p=quarantine; adkim=r; aspf=r; rua=mailto:dmarc_rua@onsecureserver.net;\""
  ttl     = 1
  proxied = false
}

# ── _dmarc.office.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_006" {
  zone_id = var.cloudflare_zone_id
  name    = "_dmarc.office.ionity.co.za"
  type    = "TXT"
  content = "\"v=DMARC1; p=reject;\""
  ttl     = 1
  proxied = false
}

# ── _dmarc.sally.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_007" {
  zone_id = var.cloudflare_zone_id
  name    = "_dmarc.sally.ionity.co.za"
  type    = "TXT"
  content = "\"v=DMARC1; p=reject;\""
  ttl     = 1
  proxied = false
}

# ── _domainconnect.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_008" {
  zone_id = var.cloudflare_zone_id
  name    = "_domainconnect.ionity.co.za"
  type    = "CNAME"
  content = "_domainconnect.gd.domaincontrol.com"
  ttl     = 1
  proxied = false
}

# ── _github-pages-challenge-ionity-global.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_009" {
  zone_id = var.cloudflare_zone_id
  name    = "_github-pages-challenge-ionity-global.ionity.co.za"
  type    = "TXT"
  content = "\"72cfd1860ce01fef8e0b6a506d2829\""
  ttl     = 1
  proxied = false
}

# ── _sip._tls.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_010" {
  zone_id = var.cloudflare_zone_id
  name    = "_sip._tls.ionity.co.za"
  type    = "SRV"
  data = {
    priority = 100
    weight   = 1
    port     = 443
    target   = "sipdir.online.lync.com"
  }
  ttl     = 1
}

# ── _sipfederationtls._tcp.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_011" {
  zone_id = var.cloudflare_zone_id
  name    = "_sipfederationtls._tcp.ionity.co.za"
  type    = "SRV"
  data = {
    priority = 100
    weight   = 1
    port     = 5061
    target   = "sipfed.online.lync.com"
  }
  ttl     = 1
}

# ── ai.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_012" {
  zone_id = var.cloudflare_zone_id
  name    = "ai.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── assets.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_013" {
  zone_id = var.cloudflare_zone_id
  name    = "assets.ionity.co.za"
  type    = "CNAME"
  content = "ionity-assets.pages.dev"
  ttl     = 1
  proxied = true
}

# ── autodiscover.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_014" {
  zone_id = var.cloudflare_zone_id
  name    = "autodiscover.ionity.co.za"
  type    = "CNAME"
  content = "autodiscover.outlook.com"
  ttl     = 1
  proxied = false
}

# ── cf-bounce._domainkey.office.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_015" {
  zone_id = var.cloudflare_zone_id
  name    = "cf-bounce._domainkey.office.ionity.co.za"
  type    = "TXT"
  content = "\"v=DKIM1; h=sha256; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAiweykoi+o48IOGuP7GR3X0MOExCUDY/BCRHoWBnh3rChl7WhdyCxW3jgq1daEjPPqoi7sJvdg5hEQVsgVRQP4DcnQDVjGMbASQtrY4WmB1VebF+RPJB2ECPsEDTpeiI5ZyUAwJaVX7r6bznU67g7LvFq35yIo4sdlmtZGV+i0H4cpYH9+3JJ78k\" \"m4KXwaf9xUJCWF6nxeD+qG6Fyruw1Qlbds2r85U9dkNDVAS3gioCvELryh1TxKGiVTkg4wqHTyHfWsp7KD3WQHYJn0RyfJJu6YEmL77zonn7p2SRMvTMP3ZEXibnC9gz3nnhR6wcYL8Q7zXypKTMD58bTixDSJwIDAQAB\""
  ttl     = 1
  proxied = false
}

# ── cf-bounce._domainkey.sally.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_016" {
  zone_id = var.cloudflare_zone_id
  name    = "cf-bounce._domainkey.sally.ionity.co.za"
  type    = "TXT"
  content = "\"v=DKIM1; h=sha256; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAiweykoi+o48IOGuP7GR3X0MOExCUDY/BCRHoWBnh3rChl7WhdyCxW3jgq1daEjPPqoi7sJvdg5hEQVsgVRQP4DcnQDVjGMbASQtrY4WmB1VebF+RPJB2ECPsEDTpeiI5ZyUAwJaVX7r6bznU67g7LvFq35yIo4sdlmtZGV+i0H4cpYH9+3JJ78k\" \"m4KXwaf9xUJCWF6nxeD+qG6Fyruw1Qlbds2r85U9dkNDVAS3gioCvELryh1TxKGiVTkg4wqHTyHfWsp7KD3WQHYJn0RyfJJu6YEmL77zonn7p2SRMvTMP3ZEXibnC9gz3nnhR6wcYL8Q7zXypKTMD58bTixDSJwIDAQAB\""
  ttl     = 1
  proxied = false
}

# ── cf-bounce.office.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_017" {
  zone_id = var.cloudflare_zone_id
  name    = "cf-bounce.office.ionity.co.za"
  type    = "MX"
  content  = "route1.mx.cloudflare.net"
  priority = 18
  ttl     = 1
}

resource "cloudflare_dns_record" "rec_018" {
  zone_id = var.cloudflare_zone_id
  name    = "cf-bounce.office.ionity.co.za"
  type    = "MX"
  content  = "route2.mx.cloudflare.net"
  priority = 53
  ttl     = 1
}

resource "cloudflare_dns_record" "rec_019" {
  zone_id = var.cloudflare_zone_id
  name    = "cf-bounce.office.ionity.co.za"
  type    = "MX"
  content  = "route3.mx.cloudflare.net"
  priority = 28
  ttl     = 1
}

resource "cloudflare_dns_record" "rec_020" {
  zone_id = var.cloudflare_zone_id
  name    = "cf-bounce.office.ionity.co.za"
  type    = "TXT"
  content = "\"v=spf1 include:_spf.mx.cloudflare.net ~all\""
  ttl     = 1
  proxied = false
}

# ── cf-bounce.sally.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_021" {
  zone_id = var.cloudflare_zone_id
  name    = "cf-bounce.sally.ionity.co.za"
  type    = "MX"
  content  = "route1.mx.cloudflare.net"
  priority = 18
  ttl     = 1
}

resource "cloudflare_dns_record" "rec_022" {
  zone_id = var.cloudflare_zone_id
  name    = "cf-bounce.sally.ionity.co.za"
  type    = "MX"
  content  = "route2.mx.cloudflare.net"
  priority = 53
  ttl     = 1
}

resource "cloudflare_dns_record" "rec_023" {
  zone_id = var.cloudflare_zone_id
  name    = "cf-bounce.sally.ionity.co.za"
  type    = "MX"
  content  = "route3.mx.cloudflare.net"
  priority = 28
  ttl     = 1
}

resource "cloudflare_dns_record" "rec_024" {
  zone_id = var.cloudflare_zone_id
  name    = "cf-bounce.sally.ionity.co.za"
  type    = "TXT"
  content = "\"v=spf1 include:_spf.mx.cloudflare.net ~all\""
  ttl     = 1
  proxied = false
}

# ── cf2024-1._domainkey.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_025" {
  zone_id = var.cloudflare_zone_id
  name    = "cf2024-1._domainkey.ionity.co.za"
  type    = "TXT"
  content = "\"v=DKIM1; h=sha256; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAiweykoi+o48IOGuP7GR3X0MOExCUDY/BCRHoWBnh3rChl7WhdyCxW3jgq1daEjPPqoi7sJvdg5hEQVsgVRQP4DcnQDVjGMbASQtrY4WmB1VebF+RPJB2ECPsEDTpeiI5ZyUAwJaVX7r6bznU67g7LvFq35yIo4sdlmtZGV+i0H4cpYH9+3JJ78k\" \"m4KXwaf9xUJCWF6nxeD+qG6Fyruw1Qlbds2r85U9dkNDVAS3gioCvELryh1TxKGiVTkg4wqHTyHfWsp7KD3WQHYJn0RyfJJu6YEmL77zonn7p2SRMvTMP3ZEXibnC9gz3nnhR6wcYL8Q7zXypKTMD58bTixDSJwIDAQAB\""
  ttl     = 1
  proxied = false
}

# ── email.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_026" {
  zone_id = var.cloudflare_zone_id
  name    = "email.ionity.co.za"
  type    = "CNAME"
  content = "email.secureserver.net"
  ttl     = 1
  proxied = false
}

# ── format.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_027" {
  zone_id = var.cloudflare_zone_id
  name    = "format.ionity.co.za"
  type    = "CNAME"
  content = "ionity-format.web.app"
  ttl     = 1
  proxied = false
}

# ── frontier.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_028" {
  zone_id = var.cloudflare_zone_id
  name    = "frontier.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── google._domainkey.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_029" {
  zone_id = var.cloudflare_zone_id
  name    = "google._domainkey.ionity.co.za"
  type    = "TXT"
  content = "\"v=DKIM1;k=rsa;p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA0yRkAhqSiQHlesOIS5u2rAhIWonJVuCmV4lyCVdUA0ITCvYfwFtoNAHIhhBrwrY8DOcRFIjUmEuNjvw8eXS2kO3nMPqLL+Aow9wXs3oMLz8h/1dllJFKKnoKwwfY2JSUHShIAsItoHKZMiujY8652rbswltvmHdA/G2X1KYYO4w2e8GlzzF2yIzOQdE4BFguoKW\" \"KTXfiyhQ9sd8zlLvvvcCx89HLtZMlWRe46hBTd0/g8kxSV9w8bFB9XYx6cDJ6J6+wPhalxd92xVTFa7qn2dKZZU2gV8iEX0GMnZrsX+F1VRbHsnrbkCaOGny5MqCtqUChC+X3m34qHLwIzwyb2QIDAQAB\""
  ttl     = 1
  proxied = false
}

# ── iam.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_030" {
  zone_id = var.cloudflare_zone_id
  name    = "iam.ionity.co.za"
  type    = "CNAME"
  content = "iam-ionity.web.app"
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_031" {
  zone_id = var.cloudflare_zone_id
  name    = "iam.ionity.co.za"
  type    = "TXT"
  content = "hosting-site=iam-ionity"
  ttl     = 1
  proxied = false
}

# ── index.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_032" {
  zone_id = var.cloudflare_zone_id
  name    = "index.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_033" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "A"
  content = "185.199.108.153"
  ttl     = 1
  proxied = true
}

resource "cloudflare_dns_record" "rec_034" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "A"
  content = "185.199.109.153"
  ttl     = 1
  proxied = true
}

resource "cloudflare_dns_record" "rec_035" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "A"
  content = "185.199.110.153"
  ttl     = 1
  proxied = true
}

resource "cloudflare_dns_record" "rec_036" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "A"
  content = "185.199.111.153"
  ttl     = 1
  proxied = true
}

resource "cloudflare_dns_record" "rec_037" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "MX"
  content  = "ionity-co-za.mail.protection.outlook.com"
  priority = 0
  ttl     = 1
}

resource "cloudflare_dns_record" "rec_038" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "MX"
  content  = "ms58559304.msv1.invalid"
  priority = 32767
  ttl     = 1
}

resource "cloudflare_dns_record" "rec_039" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"d456e9a5d94a2dc72f7a3f5beac227\""
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_040" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"google-site-verification=oONjRXf9K7BID-EdGzODJVrFGJAY5hC3zD3fdUJEGn8\""
  ttl     = 3600
  proxied = false
}

resource "cloudflare_dns_record" "rec_041" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"google-site-verification=VkoLO8jcYg6DP933xqLVWzC7nPyHxhdfOZ1t-92XewY\""
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_042" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"google-site-verification=XzTWkZmMfxSYARMJiWG5acyW1TOtUitccJ1jraKRTfM\""
  ttl     = 3600
  proxied = false
}

resource "cloudflare_dns_record" "rec_043" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"google-site-verification=y4_x4uQ6qIB2PVDFoZ4XGtlaWjjokTYQWnpWonLKMQw\""
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_044" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"MS=ms80930942\""
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_045" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"neon-domain-verification=IkQbJ_N_z810OOLUStzk7K99XSyyFHMF\""
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_046" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"NETORGFT20877231.onmicrosoft.com\""
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_047" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"NV=f9gr3kbf7r0g3d5g\""
  ttl     = 60
  proxied = false
}

resource "cloudflare_dns_record" "rec_048" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"protonmail-verification=eb1cab96e161943aaea8f8eef7cd2d591ee50289\""
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_049" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"v=spf1 include:secureserver.net -all\""
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_050" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "\"v=verifydomain MS=8578059\""
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_051" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "google-site-verification=ECKCna1zhV4wFWsSWyl1myocfkySprHzQ8XX6qz7Juo"
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_052" {
  zone_id = var.cloudflare_zone_id
  name    = "ionity.co.za"
  type    = "TXT"
  content = "hosting-site=pdf-ionity-co-za"
  ttl     = 1
  proxied = false
}

# ── key-scan.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_053" {
  zone_id = var.cloudflare_zone_id
  name    = "key-scan.ionity.co.za"
  type    = "CNAME"
  content = "ionity-global-pty-ltd.github.io"
  ttl     = 1
  proxied = true
}

# ── key-view.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_054" {
  zone_id = var.cloudflare_zone_id
  name    = "key-view.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── lyncdiscover.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_055" {
  zone_id = var.cloudflare_zone_id
  name    = "lyncdiscover.ionity.co.za"
  type    = "CNAME"
  content = "webdir.online.lync.com"
  ttl     = 1
  proxied = false
}

# ── mcp.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_056" {
  zone_id = var.cloudflare_zone_id
  name    = "mcp.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── msoid.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_057" {
  zone_id = var.cloudflare_zone_id
  name    = "msoid.ionity.co.za"
  type    = "CNAME"
  content = "clientconfig.microsoftonline-p.net"
  ttl     = 1
  proxied = false
}

# ── neon-domain-verification=ikqbj_n_z810oolustzk7k99xsyyfhmf.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_058" {
  zone_id = var.cloudflare_zone_id
  name    = "neon-domain-verification=ikqbj_n_z810oolustzk7k99xsyyfhmf.ionity.co.za"
  type    = "TXT"
  content = "\"NEON\""
  ttl     = 1
  proxied = false
}

# ── nft.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_059" {
  zone_id = var.cloudflare_zone_id
  name    = "nft.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── notify.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_060" {
  zone_id = var.cloudflare_zone_id
  name    = "notify.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── office.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_061" {
  zone_id = var.cloudflare_zone_id
  name    = "office.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

resource "cloudflare_dns_record" "rec_062" {
  zone_id = var.cloudflare_zone_id
  name    = "office.ionity.co.za"
  type    = "MX"
  content  = "route1.mx.cloudflare.net"
  priority = 18
  ttl     = 1
}

resource "cloudflare_dns_record" "rec_063" {
  zone_id = var.cloudflare_zone_id
  name    = "office.ionity.co.za"
  type    = "MX"
  content  = "route2.mx.cloudflare.net"
  priority = 53
  ttl     = 1
}

resource "cloudflare_dns_record" "rec_064" {
  zone_id = var.cloudflare_zone_id
  name    = "office.ionity.co.za"
  type    = "MX"
  content  = "route3.mx.cloudflare.net"
  priority = 28
  ttl     = 1
}

resource "cloudflare_dns_record" "rec_065" {
  zone_id = var.cloudflare_zone_id
  name    = "office.ionity.co.za"
  type    = "TXT"
  content = "\"v=spf1 include:_spf.mx.cloudflare.net ~all\""
  ttl     = 1
  proxied = false
}

# ── pdf.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_066" {
  zone_id = var.cloudflare_zone_id
  name    = "pdf.ionity.co.za"
  type    = "CNAME"
  content = "pdf-ionity-co-za.web.app"
  ttl     = 1
  proxied = false
}

resource "cloudflare_dns_record" "rec_067" {
  zone_id = var.cloudflare_zone_id
  name    = "pdf.ionity.co.za"
  type    = "TXT"
  content = "hosting-site=pdf-ionity-co-za"
  ttl     = 1
  proxied = false
}

# ── prep.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_068" {
  zone_id = var.cloudflare_zone_id
  name    = "prep.ionity.co.za"
  type    = "CNAME"
  content = "ionity-prep.web.app"
  ttl     = 1
  proxied = false
}

# ── sally-app.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_069" {
  zone_id = var.cloudflare_zone_id
  name    = "sally-app.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── sally.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_070" {
  zone_id = var.cloudflare_zone_id
  name    = "sally.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── scope.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_071" {
  zone_id = var.cloudflare_zone_id
  name    = "scope.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── scraper.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_072" {
  zone_id = var.cloudflare_zone_id
  name    = "scraper.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── seo.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_073" {
  zone_id = var.cloudflare_zone_id
  name    = "seo.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── sip.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_074" {
  zone_id = var.cloudflare_zone_id
  name    = "sip.ionity.co.za"
  type    = "CNAME"
  content = "sipdir.online.lync.com"
  ttl     = 1
  proxied = false
}

# ── sky.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_075" {
  zone_id = var.cloudflare_zone_id
  name    = "sky.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── sso.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_076" {
  zone_id = var.cloudflare_zone_id
  name    = "sso.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── survey.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_077" {
  zone_id = var.cloudflare_zone_id
  name    = "survey.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── taxpilot-ml.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_078" {
  zone_id = var.cloudflare_zone_id
  name    = "taxpilot-ml.ionity.co.za"
  type    = "CNAME"
  content = "5c7cce49-e3dd-4316-95f2-2bfd42e37666.cfargotunnel.com"
  ttl     = 1
  proxied = true
}

# ── taxpilot.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_079" {
  zone_id = var.cloudflare_zone_id
  name    = "taxpilot.ionity.co.za"
  type    = "AAAA"
  content = "100::"
  ttl     = 1
  proxied = true
}

# ── text.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_080" {
  zone_id = var.cloudflare_zone_id
  name    = "text.ionity.co.za"
  type    = "CNAME"
  content = "ionity-global.github.io"
  ttl     = 1
  proxied = true
}

# ── vm-za.sally.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_081" {
  zone_id = var.cloudflare_zone_id
  name    = "vm-za.sally.ionity.co.za"
  type    = "CNAME"
  content = "1e343f6f-1106-475f-aa08-eb4a2c385318.cfargotunnel.com"
  ttl     = 1
  proxied = true
}

# ── www.ionity.co.za ─────────────────────────────────────────────────────────
resource "cloudflare_dns_record" "rec_082" {
  zone_id = var.cloudflare_zone_id
  name    = "www.ionity.co.za"
  type    = "CNAME"
  content = "ionity-global.github.io"
  ttl     = 1
  proxied = true
}

