// Consolidate the crawled ionity.co.za subdomain assets into the repo:
//   subdomains/<subdomain>/...   (unique files, deduped by content hash)
//   subdomains/_manifest.json    (per-subdomain file list, sizes, sha256, source URL)
//   subdomains/_dupes.json       (files skipped because another subdomain already had them)
// Run: node _work/consolidate-subdomains.mjs
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SRC = path.join(ROOT, '_work', 'subdomains')
const DST = path.join(ROOT, 'subdomains')

const SKIP = new Set(['_report.json'])
const SKIP_SEG = /\\cdn-cgi\\|cdn-cgi\//i

const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])

fs.rmSync(DST, { recursive: true, force: true })
fs.mkdirSync(DST, { recursive: true })

const seenHash = new Map()   // sha -> "sub/path"
const manifest = { generated_at: new Date().toISOString(), source: 'https://<subdomain>.ionity.co.za', total_files: 0, total_bytes: 0, subdomains: {} }
const dupes = []

const subs = fs.readdirSync(SRC, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
for (const sub of subs) {
  const subSrc = path.join(SRC, sub)
  if (!fs.existsSync(subSrc)) continue
  const files = walk(subSrc).sort()
  const kept = []
  for (const f of files) {
    const rel = path.relative(subSrc, f).split(path.sep).join('/')
    if (SKIP.has(path.basename(f)) || SKIP_SEG.test(rel)) continue
    const buf = fs.readFileSync(f)
    if (!buf.length) continue
    const h = sha(buf)
    if (seenHash.has(h)) {
      dupes.push({ subdomain: sub, path: rel, same_as: seenHash.get(h), bytes: buf.length })
      continue
    }
    seenHash.set(h, `${sub}/${rel}`)
    const dest = path.join(DST, sub, rel)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.writeFileSync(dest, buf)
    kept.push({ path: rel, bytes: buf.length, sha256: h })
    manifest.total_files++
    manifest.total_bytes += buf.length
  }
  manifest.subdomains[sub] = { files: kept.length, bytes: kept.reduce((a, b) => a + b.bytes, 0), items: kept }
  console.log(`${sub.padEnd(18)} kept ${kept.length}`)
}

fs.writeFileSync(path.join(DST, '_manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
fs.writeFileSync(path.join(DST, '_dupes.json'), JSON.stringify(dupes, null, 2) + '\n')
console.log(`\nkept ${manifest.total_files} unique files, ${(manifest.total_bytes / 1024 / 1024).toFixed(1)} MB; dupes skipped ${dupes.length}`)
