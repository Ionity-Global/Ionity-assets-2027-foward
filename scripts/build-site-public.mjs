// Build site/public/ for the workers assets deployment (assets.ionity.co.za)
// - site/index.html, site/assets/*, site/catalog.json  -> site/public/
// - repo asset files (everything except internals/_work/site/terraform) -> site/public/<path>
// - files > 25 MiB are skipped; _redirects maps them to GitHub raw (Cloudflare static assets limit)
// Run: node scripts/build-site-public.mjs
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SITE = path.join(ROOT, 'site')
const PUB = path.join(SITE, 'public')
const MAX = 25 * 1024 * 1024
const ORIGIN = 'https://assets.ionity.co.za/'
const GH_RAW = 'https://raw.githubusercontent.com/AntwerpDesignsIonity/Ionity-assets-2027-foward/main/'

const EXCLUDE_TOP = new Set(['.git', '.github', '_work', 'site', 'terraform', 'scripts', 'node_modules', '.idea', '.vscode', '.terraform'])
const EXCLUDE_ROOT_FILES = new Set(['.gitignore', '.gitattributes', '.nojekyll'])
// files the site needs locally even if under scripts/ (none)

const enc = (p) => p.split('/').map(encodeURIComponent).join('/')

fs.rmSync(PUB, { recursive: true, force: true })
fs.mkdirSync(PUB, { recursive: true })

const redirected = []
let copied = 0, bytes = 0

// 1. site files -> public root
for (const f of ['index.html', 'catalog.json', 'worker.js']) {
  const src = path.join(SITE, f)
  if (fs.existsSync(src)) { fs.copyFileSync(src, path.join(PUB, f)); copied++ }
}
const siteAssets = path.join(SITE, 'assets')
fs.mkdirSync(path.join(PUB, 'assets'), { recursive: true })
for (const f of fs.readdirSync(siteAssets)) {
  const src = path.join(siteAssets, f)
  if (fs.statSync(src).isFile()) { fs.copyFileSync(src, path.join(PUB, 'assets', f)); copied++ }
}

// 2. repo assets
const entries = fs.readdirSync(ROOT, { withFileTypes: true })
for (const e of entries) {
  if (EXCLUDE_TOP.has(e.name)) continue
  const full = path.join(ROOT, e.name)
  if (e.isFile()) {
    if (EXCLUDE_ROOT_FILES.has(e.name)) continue
    copyOrRedirect(full, e.name)
  } else if (e.isDirectory()) {
    walk(full, e.name)
  }
}

function walk(dir, relDir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name)
    const rel = relDir + '/' + e.name
    if (e.isDirectory()) walk(full, rel)
    else if (e.isFile()) copyOrRedirect(full, rel)
  }
}

function copyOrRedirect(full, rel) {
  const st = fs.statSync(full)
  if (st.size > MAX) {
    redirected.push({ rel, bytes: st.size })
    return
  }
  const dest = path.join(PUB, rel.split('/').join(path.sep))
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.copyFileSync(full, dest)
  copied++; bytes += st.size
}

// 3. _redirects for the >25MB files -> GitHub raw
const lines = redirected.map((r) => `/${enc(r.rel)} ${GH_RAW}${enc(r.rel)} 302`)
fs.writeFileSync(path.join(PUB, '_redirects'), lines.join('\n') + '\n')

// 4. robots + sitemap + llms for assets.ionity.co.za
fs.writeFileSync(path.join(PUB, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}sitemap.xml\n`)
fs.writeFileSync(path.join(PUB, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${ORIGIN}</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`)
fs.writeFileSync(path.join(PUB, 'llms.txt'), `# Ionity Assets — assets.ionity.co.za\n\n> Official digital asset library of Ionity Global (Pty) Ltd — logos, icons, templates, media and tokens.\n\n## Endpoints\n\n- Site: ${ORIGIN}\n- Catalog (JSON): ${ORIGIN}catalog.json\n- Search API: ${ORIGIN}api/search?q=<query>\n- Health: ${ORIGIN}api/health\n\n## Identity\n\nIonity Global (Pty) Ltd · Policy 986 AED · ai@ionity.today · +27 646 999 877\nWebsite: https://www.ionity.co.za/\n`)

console.log(`site/public: ${copied} files, ${(bytes / 1048576).toFixed(1)} MB; redirected ${redirected.length} files >25MiB`)
