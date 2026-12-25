<!--
========================================================================================
AEDI - IONITY GLOBAL - SUBDOMAINS (ionity.co.za CLOUDFLARE ZONE ASSETS)
Author: Johan Wilhelm van Antwerp | Ionity Global (Pty) Ltd | AEDI
Version: 1.1.0 | Updated: 2026-12-25 SAST | Governance: Policy 986 AED
(c) 2018-2026 Antwerp Designs | Ionity Global (Pty) Ltd - All Rights Reserved - TM2
Web: https://www.ionity.co.za | Ref: https://www.ionity.co.za
Classification: PUBLIC | Building Tomorrow, Today.
========================================================================================
-->

# ionity.co.za Subdomains — Assets

Every public asset fetched from the **ionity.co.za** Cloudflare zone subdomains,
grouped per subdomain and **deduplicated by content hash**. Snapshot: 2026-12-25.

- **256 unique files · ~111 MB** across 21 subdomains (435 duplicates skipped)
- Per-file provenance: [`_manifest.json`](_manifest.json) (path, bytes, sha256 per subdomain)
- Skipped duplicates: [`_dupes.json`](_dupes.json)
- Zone DNS inventory: [`terraform/dns-export.json`](../terraform/dns-export.json) · Terraform: [`terraform/`](../terraform/)

## Subdomains (from the zone DNS)

| Subdomain | Files kept | Notes |
|---|---:|---|
| `www.ionity.co.za` | 32 | Home page, CSS/JS, deck/PDFs, team & product imagery |
| `ai.ionity.co.za` | 38 | Ionity Fusion app: icons, fonts, wordmarks, OG, manifests |
| `key-scan.ionity.co.za` | 61 | Key-View (worker `keyview-edge`) |
| `key-view.ionity.co.za` | 61 | Key-View |
| `nft.ionity.co.za` | 60 | IONITY NFT (worker `ionity-nft`) |
| `pdf.ionity.co.za` | 65 | PDFPilot |
| `text.ionity.co.za` | 20 | SPLITZ protocol site, wiki, font, icon pack |
| `prep.ionity.co.za` | 43 | Prep — legal AI |
| `format.ionity.co.za` | 46 | Format — partition master |
| `seo.ionity.co.za` | 38 | SEOPilot pages + assets |
| `iam.ionity.co.za` | 34 | Identity & access |
| `sally.ionity.co.za` | 12 | Sally — WhatsApp AI onboarding |
| `sally-app.ionity.co.za` | 12 | Sally app |
| `scraper.ionity.co.za` | 11 | IONITY Scraper |
| `scope.ionity.co.za` | 9 | Scope — forensic software analysis |
| `notify.ionity.co.za` | 8 | Ionity Notify |
| `sso.ionity.co.za` | 6 | Ionity SSO identity gateway |
| `index.ionity.co.za` | 1 | Ecosystem index (public RAG index) |
| `frontier.ionity.co.za` | 4 | Frontier build |
| `survey.ionity.co.za` | 4 | IONITY Survey Hub |
| `mcp.ionity.co.za` | 1 | MCP endpoint |
| `sky.ionity.co.za` | 1 | sky-mcp (worker) |
| `office.ionity.co.za` | 0 | MX-only host (no HTTPS site) |
| `vm-za.sally.ionity.co.za` | 0 | Tunnel host (no public HTTPS response) |

## How it was collected

See [`scripts/subdomains/fetch-subdomains.ps1`](../scripts/subdomains/fetch-subdomains.ps1) (crawl) and
[`scripts/subdomains/consolidate-subdomains.mjs`](../scripts/subdomains/consolidate-subdomains.mjs) (dedupe).
The crawl reads the zone DNS (`terraform/dns-export.json`), fetches each subdomain index
+ its same-host sub-pages, and pulls every referenced asset (css, js, images, icons,
fonts, manifests, downloads). Re-run to refresh the snapshot.

## Governance

Licensing per source: **Policy 986 AED · License AED 900**, (c) 2018-2026 Antwerp Designs |
Ionity Global (Pty) Ltd — All Rights Reserved — TM². Third-party code/assets retain their
own licences (e.g. MIT / OFL for fonts as shipped by their sources).

---

*© 2018-2026 Antwerp Designs | Ionity Global (Pty) Ltd - All Rights Reserved - TM² • Policy 986 AED • Building Tomorrow, Today.*
