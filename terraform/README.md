# Terraform — `ionity.co.za` (Cloudflare)

Declarative management of the **ionity.co.za** Cloudflare zone:

| File | What it manages |
|---|---|
| `versions.tf` | Terraform + cloudflare provider (`~> 5.0`) |
| `variables.tf` | `cloudflare_api_token`, `cloudflare_zone_id` |
| `dns.tf` | **82 DNS records** across **51 names** — root, `www`, `ai`, `assets`, `format`, `frontier`, `iam`, `index`, `key-scan`, `key-view`, `mcp`, `nft`, `notify`, `office`, `pdf`, `prep`, `sally`, `sally-app`, `scope`, `scraper`, `seo`, `sky`, `sso`, `survey`, `text`, `vm-za.sally` + mail/MX/SRV/TXT |
| `workers.tf` | Workers routes (`keyview-edge`, `sky-mcp`, `ionity-nft`, `sally-admin-portal`) |
| `settings.tf` | Zone settings baseline (HTTPS-only, HTTP/3, 0-RTT, Brotli, TLS 1.3, Full SSL, aggressive cache) |
| `outputs.tf` | `zone_id`, `zone_name` |

Generated from the live zone export on **2026-12-25** (`_work/dns-export.json` via `_work/gen-terraform.mjs`).

## Usage

```powershell
# 1. Auth — the token needs: Zone:Read, DNS:Edit, Workers Routes:Edit, Zone Settings:Edit
$env:CLOUDFLARE_API_TOKEN = "<token>"

# 2. Init + validate
terraform init
terraform validate

# 3. Review, then apply
terraform plan  -var="cloudflare_zone_id=d1c9e85783d714e3e3d5ebac4a558042"
terraform apply -var="cloudflare_zone_id=d1c9e85783d714e3e3d5ebac4a558042"
```

> **Adopt existing records:** the live zone already contains these records, so the
> first apply needs `terraform import` (or `import {}` blocks) for each
> `cloudflare_dns_record.rec_NNN` / `cloudflare_workers_route.route[...]`.
> Import IDs: DNS record = `zone_id/record_id`; workers route = `zone_id/route_id`.

## `assets.ionity.co.za`

| Item | Value |
|---|---|
| Cloudflare Pages project | `ionity-assets` (direct upload, no Git provider) |
| Custom domain | `assets.ionity.co.za` (proxied CNAME → `ionity-assets.pages.dev`, in `dns.tf`) |
| Site source | [`site/`](../site/) — uniform asset library (mobile-first, 3D tilt, search) |
| Deploy | `cd site && node scripts/../build-site-public.mjs && wrangler pages deploy public --project-name=ionity-assets --branch=main` (from repo root: build step `node scripts/build-site-public.mjs`) |
| Existing CDN files kept | `/index.json`, `/taxpilot/*` |
| Worker alternative | `site/wrangler.toml` + `site/worker.js` (static assets + `/api/search`) |

DNS: the Pages custom-domain CNAME is represented in `dns.tf` as `assets.ionity.co.za` → `ionity-assets.pages.dev` (proxied).

## Regenerating `dns.tf`

```powershell
# export DNS -> _work/dns-export.json, then
node _work/gen-terraform.mjs
```

## CI

See `.github/workflows/terraform.yml` (validate + plan on PR using
`CLOUDFLARE_API_TOKEN` from repository secrets).
