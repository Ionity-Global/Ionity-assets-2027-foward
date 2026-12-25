// Generate terraform/dns.tf from the exported Cloudflare DNS records (terraform/dns-export.json)
// Run: node scripts/subdomains/gen-terraform.mjs
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const records = JSON.parse(fs.readFileSync(path.join(ROOT, 'terraform', 'dns-export.json'), 'utf8'))
const zone = 'ionity.co.za'
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n')

const byName = new Map()
for (const r of records) {
  if (!byName.has(r.name)) byName.set(r.name, [])
  byName.get(r.name).push(r)
}

const lines = []
lines.push(`# ============================================================================`)
lines.push(`# IONITY GLOBAL (PTY) LTD — Cloudflare DNS for ${zone}`)
lines.push(`# Managed by Terraform. Generated from the live zone export (2026-12-25).`)
lines.push(`# Provider: cloudflare/cloudflare. Auth: CLOUDFLARE_API_TOKEN (Zone:Read + DNS:Edit)`)
lines.push(`# ============================================================================`)
lines.push('')
lines.push(`locals {`)
lines.push(`  zone_name = "${zone}"`)
lines.push(`}`)
lines.push('')

let i = 0
for (const name of [...byName.keys()].sort()) {
  const recs = byName.get(name).sort((a, b) => (a.type + a.content).localeCompare(b.type + b.content))
  lines.push(`# ── ${name} ─────────────────────────────────────────────────────────`)
  for (const r of recs) {
    i++
    const rr = `rec_${String(i).padStart(3, '0')}`
    lines.push(`resource "cloudflare_dns_record" "${rr}" {`)
    lines.push(`  zone_id = var.cloudflare_zone_id`)
    lines.push(`  name    = "${esc(name)}"`)
    lines.push(`  type    = "${esc(r.type)}"`)
    if (r.type === 'MX') {
      lines.push(`  content  = "${esc(r.content)}"`)
      lines.push(`  priority = ${r.priority ?? 0}`)
    } else if (r.type === 'SRV') {
      lines.push(`  data = {`)
      lines.push(`    priority = ${r.data?.priority ?? 0}`)
      lines.push(`    weight   = ${r.data?.weight ?? 0}`)
      lines.push(`    port     = ${r.data?.port ?? 0}`)
      lines.push(`    target   = "${esc(r.data?.target ?? '')}"`)
      lines.push(`  }`)
    } else if (r.type === 'TXT' && String(r.content).startsWith('v=spf1')) {
      lines.push(`  content = "${esc(r.content)}"`)
    } else {
      lines.push(`  content = "${esc(r.content)}"`)
    }
    lines.push(`  ttl     = ${r.ttl && r.ttl > 1 ? r.ttl : 1}`)
    if (r.type !== 'SRV' && r.type !== 'MX') lines.push(`  proxied = ${r.proxied ? 'true' : 'false'}`)
    lines.push(`}`)
    lines.push('')
  }
}

fs.mkdirSync(path.join(ROOT, 'terraform'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'terraform', 'dns.tf'), lines.join('\n') + '\n')
console.log(`terraform/dns.tf written: ${i} records across ${byName.size} names`)
