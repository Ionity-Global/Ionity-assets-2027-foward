// ============================================================================
// Ionity Assets — assets.ionity.co.za  ·  Cloudflare Worker
// Serves the uniform asset library (static assets) + a search API over the
// catalog. Security headers, SEO files, and a gated /api/auth placeholder.
// Policy 986 AED · (c) 2018-2026 Antwerp Designs | Ionity Global (Pty) Ltd
// ============================================================================
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', ...SECURITY_HEADERS },
  })

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url)
    const { pathname } = url

    if (pathname === '/api/health') return json({ ok: true, service: 'ionity-assets', ts: new Date().toISOString() })

    if (pathname === '/api/search') {
      const q = (url.searchParams.get('q') || '').trim().toLowerCase()
      const fmt = (url.searchParams.get('format') || '').trim().toLowerCase()
      const col = (url.searchParams.get('collection') || '').trim().toLowerCase()
      const limit = Math.min(Number(url.searchParams.get('limit')) || 40, 200)
      try {
        const cat = await (await fetch(new URL('/catalog.json', url.origin))).json()
        const terms = q.split(/\s+/).filter(Boolean)
        const hits = cat.assets.filter((a) => {
          if (fmt && a.f !== fmt) return false
          if (col && a.c.toLowerCase() !== col) return false
          if (!terms.length) return true
          const hay = (a.n + ' ' + a.p + ' ' + a.c + ' ' + a.f).toLowerCase()
          return terms.every((t) => hay.includes(t))
        })
        return json({ query: q, total: hits.length, results: hits.slice(0, limit) })
      } catch (e) {
        return json({ error: 'catalog unavailable' }, 502)
      }
    }

    // Static assets (Workers Assets): handled by the assets binding first.
    if (env.ASSETS) {
      const res = await env.ASSETS.fetch(req)
      const h = new Headers(res.headers)
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) if (!h.has(k)) h.set(k, v)
      // SPA-ish fallback for extension-less 404s
      if (res.status === 404 && !/\.[a-z0-9]+$/i.test(pathname) && req.method === 'GET') {
        const idx = await env.ASSETS.fetch(new Request(new URL('/', url.origin), req))
        if (idx.ok) {
          const ih = new Headers(idx.headers)
          for (const [k, v] of Object.entries(SECURITY_HEADERS)) ih.set(k, v)
          return new Response(idx.body, { status: 200, headers: ih })
        }
      }
      return new Response(res.body, { status: res.status, headers: h })
    }
    return new Response('assets.ionity.co.za', { status: 200, headers: SECURITY_HEADERS })
  },
}
