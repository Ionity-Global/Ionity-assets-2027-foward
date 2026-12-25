// Build the slim catalog for assets.ionity.co.za from assets.json
// Output: site/catalog.json — name/path/collection/category/format/bytes (+ flags)
// URLs are derived client-side from the path: https://assets.ionity.co.za/<encoded path>
// Run: node scripts/build-site-catalog.mjs
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets.json'), 'utf8'))
const ORIGIN = 'https://assets.ionity.co.za/'
const PAGES = 'https://antwerpdesignsionity.github.io/Ionity-assets-2027-foward/'

const assets = src.assets.map((a) => {
  const o = { n: a.name, p: a.path, c: a.collection, k: a.category, f: a.format, b: a.bytes }
  if (a.lfs) o.l = 1
  if (a.release) o.r = 1
  return o
})

const slim = {
  generated_at: src.generated_at,
  asset_count: src.asset_count,
  total_bytes: src.total_bytes,
  counts: src.counts,
  collections: src.collections,
  formats: src.formats,
  origin: ORIGIN,
  pages: PAGES,
  assets,
}

fs.mkdirSync(path.join(ROOT, 'site'), { recursive: true })
fs.writeFileSync(path.join(ROOT, 'site', 'catalog.json'), JSON.stringify(slim))
console.log(`site/catalog.json: ${assets.length} assets, ${(JSON.stringify(slim).length / 1048576).toFixed(2)} MB`)
