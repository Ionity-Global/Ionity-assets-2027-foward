/* Ionity Assets — assets.ionity.co.za  (uniform UI + 3D mouse-follow) */
(() => {
  'use strict'

  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  // Asset files are served from the canonical asset store (GitHub Pages);
  // this site (assets.ionity.co.za) is the uniform front-end + search.
  const ORIGIN = 'https://antwerpdesignsionity.github.io/Ionity-assets-2027-foward/'
  const enc = (p) => p.split('/').map(encodeURIComponent).join('/')
  const assetUrl = (p) => ORIGIN + enc(p)
  const fmtBytes = (b) => {
    if (!b) return '0 B'
    if (b >= 1e9) return (b / 1e9).toFixed(2) + ' GB'
    if (b >= 1e6) return (b / 1e6).toFixed(1) + ' MB'
    if (b >= 1e3) return Math.round(b / 1e3) + ' KB'
    return b + ' B'
  }
  const IMG = new Set(['png', 'jpg', 'jpeg', 'webp', 'avif', 'svg', 'gif', 'ico'])
  const nf = new Intl.NumberFormat('en-ZA')

  const state = { q: '', col: '', fmt: '', page: 0, pageSize: 60, list: [], catalog: null }

  /* ---------------- data ---------------- */
  async function load() {
    try {
      const r = await fetch('catalog.json', { cache: 'force-cache' })
      if (!r.ok) throw new Error(r.status)
      state.catalog = await r.json()
    } catch (e) {
      $('#grid').innerHTML = '<p class="empty">The library is unavailable right now. Please try again shortly.</p>'
      return
    }
    const c = state.catalog
    $('#stat-assets').textContent = nf.format(c.asset_count)
    $('#stat-collections').textContent = Object.keys(c.collections).length
    $('#stat-formats').textContent = Object.keys(c.formats).length
    $('#stat-size').textContent = fmtBytes(c.total_bytes)

    // chips
    const chips = $('#collection-chips')
    const cols = Object.entries(c.collections).sort((a, b) => b[1].count - a[1].count)
    chips.innerHTML = cols.map(([name, info]) =>
      `<button class="chip" type="button" role="tab" data-col="${escapeAttr(name)}" aria-pressed="false">${escapeHtml(name === 'root' ? 'Root' : name)} <b>${nf.format(info.count)}</b></button>`
    ).join('')
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return
      const v = b.dataset.col
      state.col = state.col === v ? '' : v
      $$('.chip', chips).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.col === state.col)))
      apply(true)
    })

    // formats
    const sel = $('#format')
    sel.innerHTML = '<option value="">All formats</option>' +
      Object.entries(c.formats).sort((a, b) => b[1] - a[1]).map(([f, n]) => `<option value="${escapeAttr(f)}">${escapeHtml(f)} (${n})</option>`).join('')

    apply(true)
  }

  function matches(a) {
    if (state.col && a.c !== state.col) return false
    if (state.fmt && a.f !== state.fmt) return false
    if (!state.q) return true
    const hay = (a.n + ' ' + a.p + ' ' + a.c + ' ' + a.f).toLowerCase()
    return state.q.split(/\s+/).every((t) => hay.includes(t))
  }

  function apply(reset) {
    const all = state.catalog.assets
    state.list = all.filter(matches)
    state.page = 0
    $('#result-count').textContent = nf.format(state.list.length) + ' assets'
    render(reset)
  }

  function card(a) {
    const isImg = IMG.has(a.f)
    const url = assetUrl(a.p)
    const ghUrl = 'https://github.com/AntwerpDesignsIonity/Ionity-assets-2027-foward/blob/main/' + enc(a.p)
    const media = isImg
      ? `<img loading="lazy" decoding="async" src="${escapeAttr(url)}" alt="${escapeAttr(a.n)}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'fallback',textContent:'${escapeAttr((a.f || 'file').toUpperCase())}'}))">`
      : `<span class="fallback">${escapeHtml((a.f || 'file').toUpperCase())}</span>`
    return `<article class="card" data-tilt>
      <a class="card-media" href="${escapeAttr(url)}" target="_blank" rel="noopener" aria-label="Open ${escapeAttr(a.n)}">${media}</a>
      <div class="card-body">
        <h3 class="card-name" title="${escapeAttr(a.p)}">${escapeHtml(a.n)}</h3>
        <div class="card-meta"><span class="fmt">${escapeHtml(a.f)}</span><span>${fmtBytes(a.b)}</span></div>
        <div class="card-actions">
          <a href="${escapeAttr(url)}" target="_blank" rel="noopener" download>Download</a>
          <button type="button" data-copy="${escapeAttr(url)}">Copy link</button>
        </div>
      </div>
    </article>`
  }

  function render(reset) {
    const grid = $('#grid')
    const end = (state.page + 1) * state.pageSize
    const slice = state.list.slice(0, end)
    grid.innerHTML = slice.map(card).join('')
    $('#empty').hidden = state.list.length !== 0
    const more = $('#load-more')
    more.hidden = state.list.length <= slice.length
    more.textContent = `Load more (${nf.format(state.list.length - slice.length)})`
    state.page++
    if (reset) window.scrollTo({ top: 0, behavior: 'auto' })
    bindTilt(grid)
  }

  /* ---------------- copy ---------------- */
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]'); if (!b) return
    const v = b.dataset.copy
    try { await navigator.clipboard.writeText(v) } catch { /* clipboard blocked */ }
    toast('Link copied')
  })
  let toastT
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show')
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800)
  }

  /* ---------------- 3D tilt (mouse-follow) ---------------- */
  const canTilt = matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches
  function bindTilt(scope = document) {
    if (!canTilt) return
    $$('[data-tilt]', scope).forEach((el) => {
      if (el.dataset.tiltBound) return
      el.dataset.tiltBound = '1'
      el.addEventListener('pointermove', (ev) => {
        const r = el.getBoundingClientRect()
        const x = (ev.clientX - r.left) / r.width - 0.5
        const y = (ev.clientY - r.top) / r.height - 0.5
        const rx = (-y * 6).toFixed(2), ry = (x * 8).toFixed(2)
        el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(0)`
        el.style.setProperty('--gx', (x * 100 + 50).toFixed(1) + '%')
        el.style.setProperty('--gy', (y * 100 + 50).toFixed(1) + '%')
      })
      el.addEventListener('pointerleave', () => { el.style.transform = '' })
    })
  }
  bindTilt(document)

  /* ---------------- controls ---------------- */
  let deb
  $('#search').addEventListener('input', (e) => {
    clearTimeout(deb)
    deb = setTimeout(() => { state.q = e.target.value.trim().toLowerCase(); apply(true) }, 120)
  })
  $('#format').addEventListener('change', (e) => { state.fmt = e.target.value; apply(true) })
  $('#load-more').addEventListener('click', () => render(false))
  $('#clear-filters').addEventListener('click', () => {
    state.q = ''; state.col = ''; state.fmt = ''
    $('#search').value = ''; $('#format').value = ''
    $$('.chip').forEach((x) => x.setAttribute('aria-pressed', 'false'))
    apply(true)
  })

  /* ---------------- auth (gated) ---------------- */
  const authBtn = $('#auth-btn')
  const authDlg = $('#auth-dialog')
  const ALLOWED = ['ionity.digital', 'ionity.today', 'ionity.co.za']
  authBtn.addEventListener('click', () => authDlg.showModal())
  $('#auth-go').addEventListener('click', () => {
    const email = ($('#auth-email').value || '').trim().toLowerCase()
    const pass = $('#auth-pass').value || ''
    const msg = $('#auth-msg')
    if (!email || !pass) { msg.textContent = 'Enter your email and password.'; return }
    const domain = email.split('@')[1] || ''
    if (!ALLOWED.includes(domain)) { msg.textContent = 'This account is not authorised for the asset library.'; return }
    try { localStorage.setItem('ionity_assets_user', email); } catch {}
    authDlg.close(); authBtn.textContent = 'Signed in'; toast('Signed in')
  })
  try {
    const u = localStorage.getItem('ionity_assets_user')
    if (u) { authBtn.textContent = 'Signed in' }
  } catch {}

  /* ---------------- deep link ?q= ---------------- */
  const sp = new URLSearchParams(location.search)
  if (sp.get('q')) $('#search').value = sp.get('q')

  window.addEventListener('DOMContentLoaded', async () => {
    await load()
    if (sp.get('q')) { state.q = sp.get('q').trim().toLowerCase(); apply(true) }
  })

  /* helpers */
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) }
  function escapeAttr(s) { return escapeHtml(s) }
})()
