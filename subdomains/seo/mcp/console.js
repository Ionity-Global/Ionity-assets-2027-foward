/* SEOPilot MCP AI Agent Console — single-page environment (no build, no dependencies).
 * Talks JSON-RPC 2.0 to https://seo.ionity.co.za/api/mcp (tools/list, tools/call).
 */
(function () {
  const CUSTOM = location.hostname === "seo.ionity.co.za" || location.hostname === "www.seo.ionity.co.za";
  const API = CUSTOM ? "" : "https://seo.ionity.co.za";
  const MCP_URL = API + "/api/mcp";
  const $ = (id) => document.getElementById(id);
  const state = { server: null, tools: [], agent: null };
  const KEY_STORE = "seopilot_mcp_key";
  const OAUTH_STORE = "seopilot_mcp_oauth";
  const SSO_ORIGIN = "https://sso.ionity.co.za";
  const SSO_CLIENT_ID = "ionity-seopilot-mcp";
  const SSO_SCOPE = "openid email profile ionity:mcp";
  const SSO_RESOURCE = "https://seo.ionity.co.za/api/mcp";
  function getKey() { try { return localStorage.getItem(KEY_STORE) || ""; } catch { return ""; } }
  function getOAuthRaw() { try { const o = JSON.parse(localStorage.getItem(OAUTH_STORE) || "null"); return o && o.access_token ? o : null; } catch { return null; } }
  function getOAuth() { const o = getOAuthRaw(); return o && o.expires_at > Date.now() + 30000 ? o : null; }
  function hasAuth() { return Boolean(getKey() || getOAuthRaw()); }
  function b64u(bytes) { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  async function sha256b64u(text) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)); return b64u(new Uint8Array(d)); }
  function decodeJwt(t) { try { return JSON.parse(atob(String(t).split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch { return {}; } }
  async function refreshOAuth() {
    const o = getOAuthRaw(); if (!o || !o.refresh_token) return null;
    try {
      const res = await fetch(SSO_ORIGIN + "/oauth/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: o.refresh_token, client_id: SSO_CLIENT_ID }) });
      const j = await res.json(); if (!res.ok || !j.access_token) { localStorage.removeItem(OAUTH_STORE); return null; }
      const p = decodeJwt(j.access_token);
      const next = { access_token: j.access_token, refresh_token: j.refresh_token || o.refresh_token, expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000, email: p.email || o.email, name: p.name || o.name, role: p.role || o.role };
      localStorage.setItem(OAUTH_STORE, JSON.stringify(next)); return next;
    } catch (e) { return null; }
  }
  async function currentToken() {
    const k = getKey(); if (k) return k;
    const o = getOAuth(); if (o) return o.access_token;
    const r = await refreshOAuth(); return r ? r.access_token : "";
  }
  function refreshOAuthUi() {
    const o = getOAuthRaw(); const login = $("mcp-sso-login"), logout = $("mcp-sso-logout");
    if (login) login.hidden = Boolean(o);
    if (logout) { logout.hidden = !o; if (o) logout.textContent = "Sign out (" + (o.email || "SSO") + ")"; }
  }
  function keyIdOf(k) { const m = /^spk_([a-f0-9]{8})_/i.exec(k || ""); return m ? "mk_" + m[1].toLowerCase() : null; }
  function refreshKeyUi() {
    const k = getKey(), bar = $("keybar"), st = $("mcp-key-status"), inp = $("mcp-key-input");
    if (!st) return;
    const o = getOAuthRaw(); refreshOAuthUi();
    if (k) { st.textContent = "Key saved: " + (keyIdOf(k) || "custom") + " — write, schedule and IndexNow tools enabled (domain-scoped)."; st.className = "tool-msg ok"; if (bar) bar.classList.add("saved"); if (inp) inp.value = ""; }
    else if (o) { st.textContent = "Ionity SSO: signed in as " + (o.email || "staff") + " — write, schedule and admin tools enabled (Ionity domains)."; st.className = "tool-msg ok"; if (bar) bar.classList.add("saved"); }
    else { st.textContent = "Read-only mode — save an access key or sign in with Ionity SSO for write tools."; st.className = "tool-msg"; if (bar) bar.classList.remove("saved"); }
  }
  function requireKey(node) { if (hasAuth()) return true; if (node) setMsg(node, "Add a SEOPilot access key or sign in with Ionity SSO above to use this tool (read-only tools still work).", "err"); return false; }
  function ssoLogin() {
    const verifier = b64u(crypto.getRandomValues(new Uint8Array(32)));
    const state = b64u(crypto.getRandomValues(new Uint8Array(16)));
    sessionStorage.setItem("mcp_oauth_tx", JSON.stringify({ verifier, state, redirect: location.origin + location.pathname }));
    sha256b64u(verifier).then(challenge => {
      const u = new URL(SSO_ORIGIN + "/oauth/authorize");
      u.searchParams.set("client_id", SSO_CLIENT_ID);
      u.searchParams.set("redirect_uri", location.origin + location.pathname);
      u.searchParams.set("response_type", "code");
      u.searchParams.set("scope", SSO_SCOPE);
      u.searchParams.set("state", state);
      u.searchParams.set("code_challenge", challenge);
      u.searchParams.set("code_challenge_method", "S256");
      u.searchParams.set("resource", SSO_RESOURCE);
      u.searchParams.set("tenant", "staff");
      location.href = u.toString();
    });
  }
  async function ssoHandleCallback() {
    const q = new URLSearchParams(location.search);
    const code = q.get("code"), err = q.get("error");
    if (err) { setMsg($("mcp-key-status"), "SSO sign-in failed: " + (q.get("error_description") || err), "err"); history.replaceState(null, "", location.pathname); return; }
    if (!code) return;
    let tx = null; try { tx = JSON.parse(sessionStorage.getItem("mcp_oauth_tx") || "null"); } catch (e) {}
    sessionStorage.removeItem("mcp_oauth_tx");
    if (!tx || tx.state !== q.get("state")) { setMsg($("mcp-key-status"), "SSO sign-in failed: state mismatch. Try again.", "err"); history.replaceState(null, "", location.pathname); return; }
    try {
      const res = await fetch(SSO_ORIGIN + "/oauth/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: SSO_CLIENT_ID, redirect_uri: tx.redirect, code_verifier: tx.verifier }) });
      const j = await res.json();
      if (!res.ok || !j.access_token) throw new Error(j.error_description || j.error || ("HTTP " + res.status));
      const p = decodeJwt(j.access_token);
      localStorage.setItem(OAUTH_STORE, JSON.stringify({ access_token: j.access_token, refresh_token: j.refresh_token || "", expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000, email: p.email || "", name: p.name || "", role: p.role || "" }));
      history.replaceState(null, "", location.pathname);
      refreshKeyUi(); setMsg($("mcp-key-status"), "Signed in with Ionity SSO as " + (p.email || "staff") + ".", "ok");
      loadSchedules();
    } catch (e) { setMsg($("mcp-key-status"), "SSO token exchange failed: " + (e && e.message ? e.message : e), "err"); history.replaceState(null, "", location.pathname); }
  }
  if ($("mcp-sso-login")) $("mcp-sso-login").addEventListener("click", ssoLogin);
  if ($("mcp-sso-logout")) $("mcp-sso-logout").addEventListener("click", () => { try { localStorage.removeItem(OAUTH_STORE); } catch (e) {} refreshKeyUi(); setMsg($("mcp-key-status"), "Signed out of Ionity SSO in this browser.", ""); });
  if ($("mcp-key-save")) {
    $("mcp-key-save").addEventListener("click", () => {
      const v = $("mcp-key-input").value.trim();
      if (!/^spk_[a-f0-9]{8}_[a-f0-9]{32,128}$/i.test(v)) { setMsg($("mcp-key-status"), "That does not look like a SEOPilot key (expected spk_<8 hex>_<hex>).", "err"); return; }
      try { localStorage.setItem(KEY_STORE, v); } catch (e) {}
      refreshKeyUi(); setMsg($("mcp-key-status"), "Key saved in this browser — write tools enabled.", "ok");
    });
    $("mcp-key-clear").addEventListener("click", () => { try { localStorage.removeItem(KEY_STORE); } catch (e) {} const i = $("mcp-key-input"); if (i) i.value = ""; refreshKeyUi(); });
    refreshKeyUi();
  }

  /* ---------- DOM helpers (no innerHTML with untrusted data) ---------- */
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null) continue;
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    for (const k of kids.flat()) { if (k == null || k === false) continue; e.appendChild(typeof k === "string" ? document.createTextNode(k) : k); }
    return e;
  }
  function setMsg(node, text, kind) { node.textContent = text || ""; node.className = "tool-msg" + (kind ? " " + kind : ""); }
  function nowTime() { return new Date().toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", second: "2-digit" }); }
  function fmtDate(iso) { try { const d = new Date(iso); if (isNaN(d)) return iso || "–"; return d.toLocaleString("en-ZA", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); } catch { return iso || "–"; } }
  function originOf(raw) { try { return new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw).origin; } catch { return ""; } }
  function pathOf(raw) { try { const u = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw); return u.pathname || "/"; } catch { return "/"; } }
  function normUrl(raw) { try { const u = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw); return (u.protocol === "https:" || u.protocol === "http:") ? u.href : null; } catch { return null; } }
  function linesToArr(v) { return String(v || "").split(/\r?\n/).map(s => s.trim()).filter(Boolean); }
  function csvToArr(v) { return String(v || "").split(",").map(s => s.trim()).filter(Boolean); }

  function logLine(text, kind, detail) {
    const box = $("agent-log");
    const first = box.querySelector(".muted"); if (first && first.textContent.includes("Waiting")) first.remove();
    const line = h("div", { class: "agent-line " + (kind || "") });
    line.appendChild(h("small", { text: nowTime() }));
    line.appendChild(document.createTextNode(text));
    if (detail) { const d = h("details"); d.appendChild(h("summary", { text: "details" })); d.appendChild(h("pre", { text: typeof detail === "string" ? detail : JSON.stringify(detail, null, 2) })); line.appendChild(d); }
    box.appendChild(line); box.scrollTop = box.scrollHeight;
  }

  /* ---------- MCP JSON-RPC ---------- */
  let rpcId = 1;
  async function mcpRpc(method, params) {
    const headers = { "Content-Type": "application/json", "Accept": "application/json, text/event-stream" };
    const tok = await currentToken(); if (tok) headers.Authorization = "Bearer " + tok;
    const res = await fetch(MCP_URL, { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: rpcId++, method, params: params || {} }) });
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { throw new Error("MCP returned non-JSON (" + res.status + ")"); }
    if (res.status === 401) { refreshKeyUi(); throw new Error((data.error && data.error.message) || "Unauthorized - sign in with Ionity SSO or add a valid access key."); }
    if (data.error) throw new Error(data.error.message || "MCP error");
    return data.result;
  }
  async function callTool(name, args) {
    const result = await mcpRpc("tools/call", { name, arguments: args || {} });
    const txt = result && result.content && result.content[0] && result.content[0].text;
    let data = result && result.structuredContent;
    if (!data && txt) { try { data = JSON.parse(txt); } catch { data = { text: txt }; } }
    if (result && result.isError) throw new Error((data && data.error) || txt || "Tool failed");
    if (data && data.error && !("competitors" in data)) {
      let m = data.error;
      if (data.code === "AUTH_REQUIRED" || data.code === "INVALID_KEY") m += " — save a valid access key in the bar above.";
      throw new Error(m);
    }
    return data;
  }

  /* ---------- boot ---------- */
  async function init() {
    const box = $("mcp-status"), txt = $("mcp-status-text");
    try {
      const res = await fetch(MCP_URL, { headers: { Accept: "application/json" } });
      const info = await res.json();
      state.server = info;
      box.className = "mcp-status ok";
      txt.textContent = `Connected — ${info.name} v${info.version} · ${info.tools.length} tools · protocol ${info.protocolVersion}`;
    } catch (e) {
      box.className = "mcp-status err";
      txt.textContent = "MCP server unreachable: " + (e && e.message ? e.message : "network error");
    }
    try {
      const list = await mcpRpc("tools/list", {});
      state.tools = list.tools || [];
      const chips = $("tool-list"); chips.replaceChildren();
      state.tools.forEach(t => chips.appendChild(h("span", { class: "tool-chip", text: t.name })));
      const sel = $("pg-tool"); sel.replaceChildren();
      state.tools.forEach(t => sel.appendChild(h("option", { value: t.name, text: t.name })));
      fillPlaygroundArgs();
    } catch (e) { $("tool-list").textContent = "Could not load tools: " + e.message; }
  }

  /* ---------- tabs ---------- */
  $("mcp-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".mcp-tab"); if (!btn) return;
    document.querySelectorAll(".mcp-tab").forEach(b => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".mcp-view").forEach(v => { v.hidden = v.id !== "view-" + btn.dataset.view; });
    if (btn.dataset.view === "clock") { loadSchedules(); loadRuns(); }
  });

  /* ---------- AI agent console ---------- */
  const DEMO = { target: "https://ionity.co.za/", competitors: "https://synthesis.co.za/\nhttps://dataprophet.com/\nhttps://praelexis.com/", keywords: "ai company south africa, ai automation south africa, custom mcp server", city: "Centurion, Pretoria & Gauteng", brand: "Ionity Global" };
  $("ag-fill").addEventListener("click", () => { $("ag-target").value = DEMO.target; $("ag-competitors").value = DEMO.competitors; $("ag-keywords").value = DEMO.keywords; $("ag-city").value = DEMO.city; $("ag-brand").value = DEMO.brand; setMsg($("ag-msg"), "Demo loaded — press Run agent cycle."); });

  $("agent-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const target = normUrl($("ag-target").value);
    if (!target) { setMsg($("ag-msg"), "Enter a valid target URL.", "err"); return; }
    const competitors = linesToArr($("ag-competitors").value).map(normUrl).filter(Boolean).slice(0, 5);
    const keywords = csvToArr($("ag-keywords").value);
    const city = $("ag-city").value.trim(); const brand = $("ag-brand").value.trim();
    state.agent = { target, competitors, keywords, city, brand };
    $("ag-run").disabled = true; $("agent-result").hidden = true;
    $("agent-log").replaceChildren();
    setMsg($("ag-msg"), "Agent running…");
    try {
      logLine(`Starting agent cycle for ${target}`);
      const [audit, ci] = await Promise.all([
        callTool("aeo_audit", { url: target }).catch(e => ({ error: e.message })),
        callTool("competitor_tags", { targetUrl: target, competitorUrls: competitors, targetKeywords: keywords, brandName: brand, city: city }).catch(e => ({ error: e.message }))
      ]);
      if (audit.error) { logLine("Audit warning: " + audit.error, "err"); } else { $("ag-geo").textContent = audit.geoScore ?? "–"; $("ag-popia").textContent = audit.popiaScore ?? "–"; logLine(`Site audit complete — GEO/AEO ${audit.geoScore}/100 · POPIA ${audit.popiaScore}/100 · ${audit.sitemapCount || 0} sitemap URLs`, "ok"); }
      if (ci.error) throw new Error("Competitor analysis failed: " + ci.error);
      state.agent.ci = ci;
      renderCompetitorTable(target, ci);
      renderRecommendation(ci);
      $("ag-count").textContent = (ci.competitors || []).length;
      $("agent-result").hidden = false;
      logLine(`Crawled ${(ci.competitors || []).length} competitor page(s) and compared <head> tags`, "ok", (ci.competitors || []).map(c => ({ url: c.url, title: c.title, description: c.description, h1: c.h1, weaknesses: c.weaknesses })));
      if (ci.missingKeywords && ci.missingKeywords.length) logLine("Keywords missing from your current tags: " + ci.missingKeywords.join(", "), "ok");
      logLine("AI recommendation ready — review the fields below, then Apply or Schedule.", "ok");
      setMsg($("ag-msg"), "Agent cycle complete.", "ok");
    } catch (e) { logLine("Agent error: " + (e && e.message ? e.message : e), "err"); setMsg($("ag-msg"), "Agent cycle failed: " + (e && e.message ? e.message : e), "err"); }
    finally { $("ag-run").disabled = false; }
  });

  function renderCompetitorTable(target, ci) {
    const tb = $("ag-table").querySelector("tbody"); tb.replaceChildren();
    const rows = [{ url: target, ...(ci.target || {}), self: true }, ...(ci.competitors || [])];
    for (const r of rows) {
      const tr = h("tr", { class: r.self ? "self" : "" });
      tr.appendChild(h("td", null, h("strong", { text: r.self ? "You — " : "" }), r.url || ""));
      tr.appendChild(h("td", { text: `${(r.title || "—").slice(0, 120)} (${(r.title || "").length})` }));
      tr.appendChild(h("td", { text: `${(r.description || "—").slice(0, 140)} (${(r.description || "").length})` }));
      tr.appendChild(h("td", { text: r.h1 || "—" }));
      const weak = Array.isArray(r.weaknesses) ? r.weaknesses : [];
      tr.appendChild(h("td", { class: "cell-weak", text: weak.join(" · ") || "—" }));
      tb.appendChild(tr);
    }
  }

  function updateRecCounters() {
    $("ag-title-len").textContent = `${$("ag-rec-title").value.length} chars (ideal 50–65)`;
    $("ag-desc-len").textContent = `${$("ag-rec-desc").value.length} chars (ideal 145–160)`;
  }
  ["ag-rec-title", "ag-rec-desc"].forEach(id => $(id).addEventListener("input", updateRecCounters));

  function renderRecommendation(ci) {
    const rec = ci.recommendation || {};
    $("ag-why").textContent = rec.whyItWins || "Workers AI generated an outranking metadata package from your page and competitor signals.";
    $("ag-rec-title").value = rec.title || "";
    $("ag-rec-desc").value = rec.description || "";
    $("ag-rec-keywords").value = rec.keywords || "";
    $("ag-rec-h1").value = rec.h1 || "";
    updateRecCounters();
    const chips = $("ag-spokes"); chips.replaceChildren();
    for (const s of Array.isArray(rec.spokeIdeas) ? rec.spokeIdeas.slice(0, 8) : []) chips.appendChild(h("span", { class: "tool-chip", text: (s.slug || s.title || "") + (s.focusKeyword ? " · " + s.focusKeyword : "") }));
  }

  $("ag-rerun-ai").addEventListener("click", async () => {
    if (!state.agent) return;
    setMsg($("ag-apply-msg"), "Asking the competitor AI again…");
    try {
      const { target, competitors, keywords, city, brand } = state.agent;
      const ci = await callTool("competitor_tags", { targetUrl: target, competitorUrls: competitors, targetKeywords: keywords, brandName: brand, city });
      state.agent.ci = ci; renderCompetitorTable(target, ci); renderRecommendation(ci);
      logLine("Re-ran competitor AI — fresh recommendation loaded.", "ok");
      setMsg($("ag-apply-msg"), "Recommendation refreshed.", "ok");
    } catch (e) { setMsg($("ag-apply-msg"), "Re-run failed: " + e.message, "err"); }
  });

  $("ag-apply").addEventListener("click", async () => {
    if (!state.agent) return;
    const title = $("ag-rec-title").value.trim(), desc = $("ag-rec-desc").value.trim();
    if (!title || !desc) { setMsg($("ag-apply-msg"), "Title and description are required.", "err"); return; }
    if (!requireKey($("ag-apply-msg"))) return;
    $("ag-apply").disabled = true; setMsg($("ag-apply-msg"), "Saving to edge injector…");
    try {
      const a = state.agent, rec = (a.ci && a.ci.recommendation) || {};
      const comps = (a.ci && a.ci.competitors) || [];
      const res = await callTool("apply_meta_tags", {
        domain: originOf(a.target), path: pathOf(a.target), title, description: desc,
        keywords: $("ag-rec-keywords").value.trim(), ogTitle: title, ogDescription: desc, h1Target: $("ag-rec-h1").value.trim(),
        jsonld: rec.jsonld ? JSON.stringify(rec.jsonld) : "", targetQueries: ((a.ci && a.ci.missingKeywords) || []).join(", ") || a.keywords.join(", "),
        competitorsJson: JSON.stringify(comps.map(c => ({ url: c.url, title: c.title, description: c.description }))).slice(0, 16000)
      });
      if (!res.saved) throw new Error("Injector did not confirm save");
      $("ag-snippet").textContent = "Live pickup script for " + originOf(a.target) + ": " + (res.scriptSnippet || "");
      logLine("Metadata payload saved to edge injector for " + res.domain + res.path + " at " + fmtDate(res.updatedAt), "ok", res);
      setMsg($("ag-apply-msg"), "Saved to the edge injector payload. Add the inject.js snippet to your site to serve it live.", "ok");
    } catch (e) { setMsg($("ag-apply-msg"), "Apply failed: " + (e && e.message ? e.message : e), "err"); logLine("Apply failed: " + e.message, "err"); }
    finally { $("ag-apply").disabled = false; }
  });

  $("ag-schedule").addEventListener("click", async () => {
    if (!state.agent) return;
    const a = state.agent;
    if (!requireKey($("ag-apply-msg"))) return;
    setMsg($("ag-apply-msg"), "Scheduling every 4 hours…");
    try {
      const res = await callTool("schedule_watch", { domain: originOf(a.target), path: pathOf(a.target), competitors: a.competitors, keywords: a.keywords, brandName: a.brand, city: a.city, mode: "monitor", intervalHours: 4 });
      logLine(`Scheduled watch ${res.schedule.id} — every ${res.schedule.interval_hours}h (${res.schedule.mode}) · next run ${fmtDate(res.schedule.next_run_at)}`, "ok", res.schedule);
      setMsg($("ag-apply-msg"), `Scheduled every 4 hours — id ${res.schedule.id}. Manage it in the 4-Hour Clock tab.`, "ok");
      prefillClock(res.schedule);
    } catch (e) { setMsg($("ag-apply-msg"), "Schedule failed: " + (e && e.message ? e.message : e), "err"); }
  });

  /* ---------- 4-hour clock ---------- */
  function prefillClock(s) {
    if (!s) return;
    $("ck-domain").value = s.domain || ""; $("ck-path").value = s.path || "/";
    $("ck-competitors").value = String(s.competitors || "").split(",").map(x => x.trim()).filter(Boolean).join("\n");
    $("ck-keywords").value = s.keywords || ""; $("ck-mode").value = s.mode || "monitor"; $("ck-interval").value = String(s.interval_hours || 4);
    $("ck-brand").value = s.brand_name || ""; $("ck-city").value = s.city || "";
  }

  $("clock-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const domain = originOf($("ck-domain").value);
    if (!domain) { setMsg($("ck-msg"), "Enter a valid target domain, e.g. https://yourbusiness.co.za", "err"); return; }
    if (!requireKey($("ck-msg"))) return;
    $("ck-save").disabled = true; setMsg($("ck-msg"), "Saving schedule…");
    try {
      const res = await callTool("schedule_watch", {
        domain, path: $("ck-path").value.trim() || "/", competitors: linesToArr($("ck-competitors").value), keywords: csvToArr($("ck-keywords").value),
        brandName: $("ck-brand").value.trim(), city: $("ck-city").value.trim(), mode: $("ck-mode").value, intervalHours: Number($("ck-interval").value) || 4
      });
      const s = res.schedule;
      setMsg($("ck-msg"), `Saved — ${s.id} runs every ${s.interval_hours}h (${s.mode}). Next run ${fmtDate(s.next_run_at)}.`, "ok");
      logLine(`Schedule saved: ${s.id} · every ${s.interval_hours}h · mode ${s.mode}`, "ok");
      await loadSchedules();
    } catch (e) { setMsg($("ck-msg"), "Save failed: " + (e && e.message ? e.message : e), "err"); }
    finally { $("ck-save").disabled = false; }
  });

  async function loadSchedules() {
    const tb = $("ck-table").querySelector("tbody");
    if (!hasAuth()) { tb.replaceChildren(h("tr", null, h("td", { colspan: "6", class: "muted", text: "Add your SEOPilot access key or sign in with Ionity SSO above to load and manage schedules." }))); return; }
    tb.replaceChildren(h("tr", null, h("td", { colspan: "6", class: "muted", text: "Loading…" })));
    try {
      const res = await callTool("list_schedules", {});
      tb.replaceChildren();
      if (!res.count) { tb.appendChild(h("tr", null, h("td", { colspan: "6", class: "muted", text: "No schedules yet — create one on the left, or press 'Schedule every 4 hours' in the AI Agent Console." }))); return; }
      for (const s of res.schedules) {
        const tr = h("tr");
        tr.appendChild(h("td", null, h("strong", { text: s.id }), h("br"), h("span", { class: "cell-weak", text: s.domain + (s.path && s.path !== "/" ? s.path : "") })));
        tr.appendChild(h("td", null, h("span", { class: "pill-mode " + (s.mode === "apply" ? "apply" : "monitor"), text: s.mode })));
        tr.appendChild(h("td", { text: `every ${s.interval_hours}h` }));
        tr.appendChild(h("td", { text: fmtDate(s.next_run_at) + (s.enabled ? "" : " · disabled") }));
        tr.appendChild(h("td", null, h("span", { class: (s.last_status === "error" ? "cell-weak" : "cell-weak"), text: (s.last_run_at ? fmtDate(s.last_run_at) + " · " : "") + (s.last_status || "not run yet") }), h("br"), h("span", { class: "cell-weak", text: String(s.last_summary || "").slice(0, 120) })));
        const act = h("td");
        act.appendChild(h("button", { class: "tiny-btn", type: "button", text: "Run now", "data-action": "run", "data-id": s.id }));
        act.appendChild(h("button", { class: "tiny-btn", type: "button", text: "Edit", "data-action": "edit", "data-id": s.id }));
        act.appendChild(h("button", { class: "tiny-btn", type: "button", text: "Remove", "data-action": "remove", "data-id": s.id }));
        tr.appendChild(act); tb.appendChild(tr);
      }
      state.schedules = res.schedules;
    } catch (e) { tb.replaceChildren(h("tr", null, h("td", { colspan: "6", class: "muted", text: "Could not load schedules: " + e.message }))); }
  }

  $("ck-table").addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]"); if (!btn) return;
    const id = btn.dataset.id, action = btn.dataset.action;
    if (action === "edit") { const s = (state.schedules || []).find(x => x.id === id); if (s) { prefillClock(s); $("ck-msg").textContent = "Loaded into the form — change interval or mode and press Save schedule."; window.scrollTo({ top: $("ck-domain").getBoundingClientRect().top + window.scrollY - 90, behavior: "smooth" }); } return; }
    if (action === "remove") { if (!confirm("Remove schedule " + id + "?")) return; }
    if (action === "run" || action === "remove") {
      btn.disabled = true; $("ck-table-msg").textContent = action === "run" ? "Running " + id + " now…" : "Removing " + id + "…";
      try {
        if (action === "run") { const res = await callTool("run_schedule_now", { id }); $("ck-table-msg").textContent = `Run ${res.status}: ${res.summary || ""}`.slice(0, 300); logLine(`Schedule ${id} run: ${res.status} — ${res.summary || ""}`.slice(0, 400), res.status === "error" ? "err" : "ok", res); }
        else { await callTool("remove_schedule", { id }); $("ck-table-msg").textContent = "Removed " + id + "."; }
        await loadSchedules(); await loadRuns();
      } catch (err) { $("ck-table-msg").textContent = "Failed: " + (err && err.message ? err.message : err); }
      finally { btn.disabled = false; }
    }
  });
  $("ck-refresh").addEventListener("click", loadSchedules);
  $("ck-log-refresh").addEventListener("click", loadRuns);

  async function loadRuns() {
    const box = $("ck-runs");
    if (!hasAuth()) { box.replaceChildren(h("div", { class: "agent-line muted", text: "Add your SEOPilot access key or sign in with Ionity SSO above to load the run log." })); return; }
    box.replaceChildren(h("div", { class: "agent-line muted", text: "Loading run log…" }));
    try {
      const res = await callTool("get_run_log", { limit: 8 });
      box.replaceChildren();
      if (!res.count) { box.appendChild(h("div", { class: "agent-line muted", text: "No runs yet." })); return; }
      for (const r of res.runs) {
        const line = h("div", { class: "agent-line " + (r.status === "ok" ? "ok" : r.status === "error" ? "err" : "") });
        line.appendChild(h("small", { text: fmtDate(r.finished_at || r.started_at) }));
        line.appendChild(h("b", { text: ` ${r.schedule_id || r.domain} — ${r.status}` }));
        line.appendChild(document.createTextNode(" · " + (r.summary || "")));
        if (r.detail) { const d = h("details"); d.appendChild(h("summary", { text: "recommendation & competitors" })); d.appendChild(h("pre", { text: r.detail })); line.appendChild(d); }
        box.appendChild(line);
      }
    } catch (e) { box.replaceChildren(h("div", { class: "agent-line err", text: "Could not load run log: " + e.message })); }
  }

  /* ---------- IndexNow ---------- */
  $("in-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const host = $("in-host").value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
    const key = $("in-key").value.trim();
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) { setMsg($("in-msg"), "Enter a valid host, e.g. yourbusiness.co.za", "err"); return; }
    if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) { setMsg($("in-msg"), "IndexNow key must be 8–128 letters, numbers or dashes.", "err"); return; }
    const urls = linesToArr($("in-urls").value).map(x => { try { const u = new URL(x); return (u.protocol === "https:" && u.hostname.replace(/^www\./, "") === host) ? u.href : null; } catch { return null; } }).filter(Boolean);
    if (!urls.length) { setMsg($("in-msg"), "Add at least one https URL on " + host + ".", "err"); return; }
    if (!requireKey($("in-msg"))) return;
    $("in-btn").disabled = true; setMsg($("in-msg"), "Submitting through MCP indexnow_submit…"); $("in-result").hidden = true;
    try {
      const res = await callTool("indexnow_submit", { host, key, urlList: [...new Set(urls)].slice(0, 500) });
      renderIndexNow(res); setMsg($("in-msg"), res.syndicatedAcrossNetwork ? "Accepted — IndexNow network notified." : (res.note || "Submitted — see engine statuses."), res.syndicatedAcrossNetwork ? "ok" : ""); $("in-result").hidden = false;
      logLine("IndexNow submitted via MCP: " + (res.submittedCount || urls.length) + " URL(s) for " + host, "ok", res);
    } catch (e) { setMsg($("in-msg"), "Submit failed: " + (e && e.message ? e.message : e), "err"); }
    finally { $("in-btn").disabled = false; }
  });
  function renderIndexNow(data) {
    const ul = $("in-engines"); ul.replaceChildren();
    const add = (cls, mark, title, note) => { const li = h("li", { class: cls }); li.appendChild(h("span", { class: "mk", text: mark })); const d = h("div"); d.appendChild(h("b", { text: title })); if (note) d.appendChild(h("small", { text: note })); li.appendChild(d); ul.appendChild(li); };
    add(data.keyVerified !== false ? "ok" : "no", data.keyVerified !== false ? "✓" : "✗", data.keyVerified !== false ? "Key file verified at keyLocation" : "Key file NOT verified — publish it at " + (data.keyLocation || "keyLocation"));
    const results = Array.isArray(data.results) ? data.results : [];
    if (results.length) results.forEach(r => add(r.accepted ? "ok" : "no", r.accepted ? "✓" : "✗", `${r.engine || "Engine"} — HTTP ${r.status || 0}${r.accepted ? " accepted" : ""}`, r.error || ""));
    else add(data.syndicatedAcrossNetwork ? "ok" : "warn", data.syndicatedAcrossNetwork ? "✓" : "!", data.note || "Submitted.");
  }

  /* ---------- Playground ---------- */
  const SAMPLES = {
    aeo_audit: { url: "https://ionity.co.za/" }, crawl_page_tags: { urls: ["https://ionity.co.za/", "https://synthesis.co.za/"] }, sitemap_urls: { domain: "ionity.co.za", limit: 20 },
    competitor_tags: { targetUrl: "https://ionity.co.za/", competitorUrls: ["https://synthesis.co.za/"], targetKeywords: ["ai company south africa"], brandName: "Ionity Global", city: "Centurion" },
    apply_meta_tags: { domain: "https://demo.ionity.co.za", path: "/", title: "Demo title", description: "Demo description for the edge injector payload." }, get_meta_tags: { domain: "https://demo.ionity.co.za" },
    indexnow_submit: { host: "yourbusiness.co.za", key: "your-indexnow-key", urlList: ["https://yourbusiness.co.za/"] }, schedule_watch: { domain: "https://yourbusiness.co.za", competitors: ["https://competitor.co.za/"], keywords: ["your keyword"], intervalHours: 4, mode: "monitor" },
    list_schedules: {}, run_schedule_now: { id: "ionity-co-za" }, remove_schedule: { id: "schedule-id" }, get_run_log: { limit: 5 },
    create_api_key: { label: "Client name", ownerEmail: "client@example.co.za", domains: ["https://client.co.za"], isAdmin: false }, list_api_keys: {}, revoke_api_key: { id: "mk_xxxxxxxx" },
    neuro_math_prioritize: { actions: [{ label: "Fix schema + llms.txt gaps", impact: 9, confidence: 9, effort: 3, risk: 1, hours: 6 }, { label: "Publish 10 thin pages", impact: 5, confidence: 5, effort: 8, risk: 5, hours: 14 }], budgetHours: 12, guidance: true },
    neuro_math_tradeoff: { criteria: [{ key: "traffic", label: "Traffic potential", weight: 40, direction: "max" }, { key: "effort", label: "Effort", weight: 30, direction: "min" }], options: [{ name: "4 deep answer pages", traffic: 8, effort: 6 }, { name: "10 thin pages fast", traffic: 5, effort: 3 }], guidance: true },
    neuro_math_autoplan: { url: "https://yourbusiness.co.za/", budgetHours: 20, months: 3, guidance: true },
    neuro_math_roi: { sessions: 1200, liftPct: 25, conversionPct: 2.5, avgValue: 8500, hours: 20, hourlyRate: 650, toolsCost: 450, guidance: true },
    presence_kit: { brand: "Ionity Global", legalName: "Ionity Global (Pty) Ltd", url: "https://ionity.co.za/", category: "AI automation, custom software & edge IoT", services: "AI automation, custom software, edge IoT, AEO & SEO", keywords: "AI company South Africa, AI automation South Africa", audience: "SMEs and enterprises", city: "Centurion", region: "Gauteng", country: "South Africa", tone: "professional" },
    gsc_readiness: { url: "https://yourbusiness.co.za/" },
    sitemap_update: { sitemapUrl: "https://yourbusiness.co.za/sitemap.xml", update: true }
  };
  function fillPlaygroundArgs() { const name = $("pg-tool").value; $("pg-args").value = JSON.stringify(SAMPLES[name] || {}, null, 2); }
  $("pg-tool").addEventListener("change", fillPlaygroundArgs);
  $("pg-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    let args; try { args = JSON.parse($("pg-args").value || "{}"); } catch (e) { setMsg($("pg-msg"), "Arguments must be valid JSON.", "err"); return; }
    setMsg($("pg-msg"), "Calling " + $("pg-tool").value + "…");
    try {
      const res = await callTool($("pg-tool").value, args);
      $("pg-out").textContent = JSON.stringify(res, null, 2); $("pg-out").hidden = false; setMsg($("pg-msg"), "Tool returned.", "ok");
    } catch (e) { $("pg-out").textContent = "Error: " + (e && e.message ? e.message : e); $("pg-out").hidden = false; setMsg($("pg-msg"), "Tool call failed.", "err"); }
  });

  refreshOAuthUi(); ssoHandleCallback();
  init();
  if (location.hash === "#clock") { document.querySelector('.mcp-tab[data-view="clock"]').click(); }
})();
