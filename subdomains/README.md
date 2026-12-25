<!--
========================================================================================
AEDI - IONITY GLOBAL - SUBDOMAINS (ionity.co.za CLOUDFLARE ZONE ASSETS)
Author: Johan Wilhelm van Antwerp | Ionity Global (Pty) Ltd | AEDI
Version: 1.0.0 | Updated: 2026-12-25 SAST | Governance: Policy 986 AED
(c) 2018-2026 Antwerp Designs | Ionity Global (Pty) Ltd - All Rights Reserved - TM2
Web: https://www.ionity.co.za | Ref: https://www.ionity.co.za
Classification: PUBLIC | Building Tomorrow, Today.
========================================================================================
-->

# ionity.co.za Subdomains — Assets

Every public asset fetched from the **ionity.co.za** Cloudflare zone subdomains,
grouped per subdomain and **deduplicated by content hash**. Snapshot: 2026-12-25.

- **160 unique files · ~106 MB** across 21 subdomains (141 duplicates skipped)
- Per-file provenance: [`_manifest.json`](_manifest.json) (path, bytes, sha256 per subdomain)
- Skipped duplicates: [`_dupes.json`](_dupes.json)
- Zone DNS inventory: `_work/dns-export.json` · Terraform: [`terraform/`](../terraform/)

## Subdomains (from the zone DNS)

| Subdomain | Files kept | Notes |
|---|---:|---|
| `www.ionity.co.za` | 18 | Home page, deck/PDFs, product imagery, contact mailer |
| `ai.ionity.co.za` | 38 | Ionity Fusion app: icons, fonts, wordmarks, OG, manifests |
| `index.ionity.co.za` | 1 | Ecosystem index (public RAG index) |
| `text.ionity.co.za` | 20 | SPLITZ protocol site, wiki, font, icon pack |
| `seo.ionity.co.za` | 4 | SEOPilot pages + assets |
| `pdf.ionity.co.za` | 11 | PDFPilot |
| `prep.ionity.co.za` | 11 | Prep — legal AI |
| `scope.ionity.co.za` | 9 | Scope — forensic software analysis |
| `format.ionity.co.za` | 8 | Format — partition master |
| `frontier.ionity.co.za` | 4 | Frontier build |
| `key-scan.ionity.co.za` | 5 | Key-View (worker `keyview-edge`) |
| `key-view.ionity.co.za` | 1 | Key-View |
| `mcp.ionity.co.za` | 1 | MCP endpoint |
| `nft.ionity.co.za` | 4 | IONITY NFT (worker `ionity-nft`) |
| `notify.ionity.co.za` | 8 | Ionity Notify |
| `sally.ionity.co.za` | 4 | Sally — WhatsApp AI onboarding |
| `sally-app.ionity.co.za` | 1 | Sally app |
| `scraper.ionity.co.za` | 2 | IONITY Scraper |
| `sky.ionity.co.za` | 1 | sky-mcp (worker) |
| `sso.ionity.co.za` | 5 | Ionity SSO identity gateway |
| `survey.ionity.co.za` | 4 | IONITY Survey Hub |
| `iam` · `office` · `vm-za.sally` | 0 | No HTTPS response at crawl time (SSL / private) |

## How it was collected

See [`_work/fetch-subdomains.ps1`](../_work/fetch-subdomains.ps1) (crawl) and
[`_work/consolidate-subdomains.mjs`](../_work/consolidate-subdomains.mjs) (dedupe).
The crawl reads the zone DNS (`_work/dns-export.json`), fetches each subdomain index
+ its same-host sub-pages, and pulls every referenced asset (css, js, images, icons,
fonts, manifests, downloads). Re-run to refresh the snapshot.

## Governance

Licensing per source: **Policy 986 AED · License AED 900**, (c) 2018-2026 Antwerp Designs |
Ionity Global (Pty) Ltd — All Rights Reserved — TM². Third-party code/assets retain their
own licences (e.g. MIT / OFL for fonts as shipped by their sources).

---

*© 2018-2026 Antwerp Designs | Ionity Global (Pty) Ltd - All Rights Reserved - TM² • Policy 986 AED • Building Tomorrow, Today.*
