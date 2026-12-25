// Build site/public/ — the lean static deploy for the assets.ionity.co.za Pages project.
// Contains: the site app (index.html, assets, catalog.json) + the preserved CDN files
// (index.json, taxpilot/*). Asset files themselves are linked to the canonical asset
// store (GitHub Pages) from site.js — they are NOT duplicated into this deployment.
// Run: node scripts/build-site-public.mjs
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SITE = path.join(ROOT, 'site')
const PUB = path.join(SITE, 'public')

// Existing assets.ionity.co.za CDN files (index.json, taxpilot/*) live in site/cdn
const CDN = path.join(SITE, 'cdn')

fs.rmSync(PUB, { recursive: true, force: true })
fs.mkdirSync(PUB, { recursive: true })

// 1. site app
for (const f of ['index.html', 'catalog.json']) {
  const src = path.join(SITE, f)
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(PUB, f))
}
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true })
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name)
    if (e.isDirectory()) copyDir(s, d)
    else if (e.isFile()) fs.copyFileSync(s, d)
  }
}
copyDir(path.join(SITE, 'assets'), path.join(PUB, 'assets'))

// 2. preserved CDN files (index.json, taxpilot/*)
if (fs.existsSync(CDN)) copyDir(CDN, PUB)

// 3. SEO files
fs.writeFileSync(path.join(PUB, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: https://assets.ionity.co.za/sitemap.xml\n`)
fs.writeFileSync(path.join(PUB, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://assets.ionity.co.za/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`)
fs.writeFileSync(path.join(PUB, 'llms.txt'), `# Ionity Assets — assets.ionity.co.za\n\n> Official digital asset library of Ionity Global (Pty) Ltd — logos, icons, templates, media and tokens.\n\n## Endpoints\n\n- Site: https://assets.ionity.co.za/\n- Catalog (JSON): https://assets.ionity.co.za/catalog.json\n- Asset files: https://antwerpdesignsionity.github.io/Ionity-assets-2027-foward/\n- CDN index: https://assets.ionity.co.za/index.json\n\n## Identity\n\nIonity Global (Pty) Ltd · Policy 986 AED · ai@ionity.today · +27 646 999 877\nWebsite: https://www.ionity.co.za/\n`)
// Cloudflare Pages headers
fs.writeFileSync(path.join(PUB, '_headers'), `/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: SAMEORIGIN\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n\n/assets/*\n  Cache-Control: public, max-age=86400\n`)


let n = 0
;(function count(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? count(path.join(d, e.name)) : n++ })(PUB)
console.log(`site/public (lean): ${n} files`)
