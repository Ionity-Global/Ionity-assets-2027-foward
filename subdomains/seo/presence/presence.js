/* SEOPilot - Profile & Directory Presence Launchpad (Dec 2026)
 * 25 platforms, AI profile kit (POST /api/presence/kit), secure new-tab opening, AI Fill dialog, local tracker, exports.
 * No dependencies. All user/AI text is written with textContent.
 */
(function () {
  "use strict";
  const CUSTOM = location.hostname === "seo.ionity.co.za" || location.hostname === "www.seo.ionity.co.za";
  const API_URL = (CUSTOM ? "" : "https://seo.ionity.co.za") + "/api/presence/kit";
  const $ = (id) => document.getElementById(id);
  const DATA = JSON.parse($("presence-data").textContent);
  const BY_ID = Object.fromEntries(DATA.entries.map((e) => [e.id, e]));
  const ASSET_KEYS = Object.keys(DATA.assets);
  const ASSET_LABELS = DATA.assets;
  const ASSET_SHORT = { tagline: "Tagline", short: "Short bio", citation: "Citation bio", description: "Directory description", about: "Long about" };
  const ASSET_LIMIT = { tagline: 80, short: 160, description: 320 };
  const STORE = "seopilot_presence_v1";
  const DEFAULT_FACTS = {
    brand: "Ionity Global", legalName: "Ionity Global (Pty) Ltd", url: "https://ionity.co.za/",
    category: "AI automation, 3D scanning, custom software & edge IoT",
    services: "AI automation, 3D scanning & LiDAR mapping, custom software, edge IoT, AEO & SEO",
    keywords: "AI company South Africa, 3D scanning South Africa, AI automation South Africa, custom software Centurion",
    audience: "SMEs and enterprises", city: "Centurion", region: "Gauteng", country: "South Africa",
    email: "ai@ionity.today", phone: "+27 64 699 9877", tone: "professional"
  };
  const FACT_INPUTS = { brand: "ps-brand", legalName: "ps-legal", url: "ps-url", category: "ps-category", services: "ps-services", keywords: "ps-keywords", audience: "ps-audience", tone: "ps-tone", city: "ps-city", region: "ps-region", country: "ps-country", email: "ps-email", phone: "ps-phone" };

  function loadSaved() { try { const s = JSON.parse(localStorage.getItem(STORE) || "null"); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; } }
  const saved = loadSaved();
  const state = {
    facts: { ...DEFAULT_FACTS, ...(saved.facts || {}) },
    kit: saved.kit && typeof saved.kit === "object" ? saved.kit : null,
    kitSource: saved.kitSource || "",
    kitGuidance: saved.kitGuidance || "",
    status: saved.status && typeof saved.status === "object" ? saved.status : {},
    active: null, tab: saved.tab === "social" ? "social" : "business", cat: "all", prio: "all", q: "", hideDone: false
  };
  function persist() {
    try { localStorage.setItem(STORE, JSON.stringify({ facts: state.facts, kit: state.kit, kitSource: state.kitSource, kitGuidance: state.kitGuidance, status: state.status, tab: state.tab })); } catch (e) {}
  }
  function groupOf(e) { return (e && e.group) || "business"; }
  function inTab(e, tab) { const g = groupOf(e); return tab === "social" ? (g === "social" || g === "both") : (g === "business" || g === "both"); }

  /* ---------------- helpers ---------------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : String(v));
    }
    for (const k of kids.flat()) { if (k == null || k === false) continue; el.appendChild(typeof k === "string" ? document.createTextNode(k) : k); }
    return el;
  }
  function setMsg(node, text, kind) { if (!node) return; node.textContent = text || ""; node.className = "tool-msg" + (kind ? " " + kind : ""); }
  function words(s) { return String(s || "").trim().split(/\s+/).filter(Boolean); }
  function listJoin(arr) { const a = arr.map((x) => String(x).trim()).filter(Boolean); if (!a.length) return ""; if (a.length === 1) return a[0]; return a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function trimTo(s, max) { s = String(s || "").replace(/\s+/g, " ").trim(); if (s.length <= max) return s; let cut = s.slice(0, max); const sp = cut.lastIndexOf(" "); if (sp > max * 0.55) cut = cut.slice(0, sp); return cut.replace(/[\s,.;:&–-]+$/g, ""); }
  function trimWords(s, max) { const w = words(s); if (w.length <= max) return w.join(" "); return w.slice(0, max).join(" ").replace(/[\s,.;:&–-]+$/g, ""); }
  function aOrAn(w) { return /^[aeiou]/i.test(String(w || "").trim()) ? "an" : "a"; }
  function lowerFirst(cat) { const str = String(cat || "").trim(); const first = str.split(/\s+/)[0] || ""; if (first.length > 1 && first === first.toUpperCase() && /[A-Z]/.test(first)) return str; return str.charAt(0).toLowerCase() + str.slice(1); }
  function clampAsset(asset, value) { const v = String(value == null ? "" : value).replace(/\s+/g, " ").trim(); if (asset === "tagline") return trimTo(v, 80); if (asset === "short") return trimTo(v, 160); if (asset === "description") return trimTo(v, 320); return v; }

  function templateKit(f) {
    const brand = String(f.brand || "Your business").trim();
    const legal = String(f.legalName || brand).trim();
    const cat = String(f.category || "specialist services").trim();
    const catLower = lowerFirst(cat);
    const svcs = String(f.services || "").split(",").map((s) => s.trim()).filter(Boolean);
    const kws = String(f.keywords || "").split(",").map((s) => s.trim()).filter(Boolean);
    const aud = String(f.audience || "businesses and organisations").trim();
    const city = String(f.city || "").trim(), region = String(f.region || "").trim(), country = String(f.country || "").trim();
    const where = [city, region, country].filter(Boolean).join(", ");
    const web = String(f.url || "").trim().replace(/\/+$/, "");
    const svcList = listJoin(svcs.length ? svcs : [catLower]);
    const focus = listJoin(kws.slice(0, 3));
    const tagline = trimTo(brand + " — " + cat + (city ? " in " + city : ""), 80);
    let short = brand + " helps " + aud + " with " + svcList + (city ? " from " + city : "") + ".";
    const shortExtra = " Focused on " + listJoin(kws.slice(0, 2)) + ".";
    if (kws.length && (short + shortExtra).length <= 160) short += shortExtra;
    short = trimTo(short, 160);
    const citation = legal + " is " + aOrAn(catLower) + " " + catLower + " provider" + (where ? " based in " + where : "") + ". The company helps " + aud + " with " + svcList + "." + (web ? " Learn more at " + web + "." : "");
    let description = brand + " helps " + aud + " with " + svcList + "." + (where ? " Based in " + where + ". " : " ") + (focus ? "Focused on " + focus + ". " : "") + (web ? "Visit " + web + " to see how we can help." : "");
    description = trimTo(description, 320);
    const s1 = legal + " is " + aOrAn(catLower) + " " + catLower + " provider" + (where ? " based in " + where : "") + ". We help " + aud + " with " + svcList + ".";
    const s2 = focus ? "Our work focuses on " + focus + ", so clients get practical solutions rather than generic one-size-fits-all packages." : "Our work focuses on practical, measurable outcomes rather than generic one-size-fits-all packages.";
    const s3 = "Every engagement starts with understanding how your organisation actually works, then designing and delivering the right mix of " + (svcs.slice(0, 3).join(", ") || "services and support") + ".";
    const s4 = "We believe in clear communication, realistic timelines and long-term support" + (web ? ", and we publish our services and contact details at " + web : "") + ".";
    const s5 = "If you are looking for a dependable partner" + (city ? " in " + city : "") + (region ? " and " + region : "") + ", " + brand + " is ready to help.";
    let about = [s1, s2, s3, s4, s5].join(" ");
    if (words(about).length > 112) about = [s1, s3, s4, s5].join(" ");
    if (words(about).length > 112) about = [s1, s3, s4].join(" ");
    if (words(about).length < 90) about += " Contact " + brand + " to discuss your requirements, request a quote or learn more about how we work with " + aud + ".";
    if (words(about).length > 114) about = s1 + " " + s3 + " Contact " + brand + " to discuss your requirements.";
    return { tagline, short, citation, description, about };
  }

  async function copyText(text, btn) {
    const t = String(text || "");
    if (!t) return false;
    let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {
      try { const ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); ta.remove(); } catch (e2) { ok = false; }
    }
    if (ok && btn) { const old = btn.textContent; btn.classList.add("copied"); btn.textContent = "Copied"; setTimeout(() => { btn.classList.remove("copied"); if (btn.dataset.copy) btn.textContent = "Copy"; else if (btn.dataset.rowcopy) btn.textContent = "Copy text"; else btn.textContent = old || "Copy"; }, 1300); }
    return ok;
  }
  function download(filename, text, mime) {
    const blob = new Blob([text], { type: (mime || "text/plain") + ";charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---------------- facts ---------------- */
  function fillFactsInputs() { for (const [key, id] of Object.entries(FACT_INPUTS)) { const el = $(id); if (el) el.value = state.facts[key] || ""; } }
  function collectFacts() { const f = {}; for (const [key, id] of Object.entries(FACT_INPUTS)) { const el = $(id); f[key] = el ? el.value.trim() : (state.facts[key] || ""); } return f; }
  Object.entries(FACT_INPUTS).forEach(([key, id]) => {
    const el = $(id); if (!el) return;
    el.addEventListener("input", () => { state.facts[key] = el.value; persist(); });
    el.addEventListener("change", () => { state.facts[key] = el.value; persist(); });
  });
  $("ps-facts-reset").addEventListener("click", () => {
    state.facts = { ...DEFAULT_FACTS }; fillFactsInputs(); persist();
    setMsg($("ps-facts-msg"), "Facts reset to the Ionity Global example. Edit them for your own business.");
  });

  /* ---------------- kit ---------------- */
  function kitCounters() {
    const k = state.kit || {};
    $("kit-tagline-n").textContent = String((k.tagline || "").length) + "/80";
    $("kit-short-n").textContent = String((k.short || "").length) + "/160";
    $("kit-description-n").textContent = String((k.description || "").length) + "/320";
    $("kit-citation-n").textContent = words(k.citation).length + " words";
    $("kit-about-n").textContent = words(k.about).length + " words";
  }
  function kitFieldInputs() { for (const a of ASSET_KEYS) { const el = $("kit-" + a); if (el && state.kit) el.value = state.kit[a] || ""; } }
  function applyKit(kit, source, guidance, quiet) {
    state.kit = {};
    for (const a of ASSET_KEYS) state.kit[a] = clampAsset(a, kit ? kit[a] : "");
    state.kitSource = source || "local-template";
    state.kitGuidance = guidance || "";
    persist(); renderKit();
    if (quiet !== true) setMsg($("ps-kit-msg"), "Kit ready — edit any field, then copy. Saved in this browser.", "ok");
  }
  function renderKit() {
    const has = Boolean(state.kit);
    $("ps-kit-empty").hidden = has;
    $("ps-kit-body").hidden = !has;
    if (!has) return;
    kitFieldInputs(); kitCounters();
    const by = state.kitSource === "workers-ai" ? "Workers AI (AEDi), with the local template filling any field the AI did not return" : state.kitSource === "local-template" ? "Local template (no AI)" : state.kitSource;
    $("ps-kit-source").textContent = "Source: " + by + " · uses only your facts · editable. Saved locally in this browser.";
    const box = $("ps-kit-guidance-box"); if (state.kitGuidance) { box.hidden = false; $("ps-kit-guidance").textContent = state.kitGuidance; } else box.hidden = true;
  }
  ASSET_KEYS.forEach((a) => {
    const el = $("kit-" + a); if (!el) return;
    el.addEventListener("input", () => {
      if (!state.kit) state.kit = {};
      state.kit[a] = a === "tagline" || a === "short" || a === "description" ? trimTo(el.value, ASSET_LIMIT[a]) : el.value;
      if ((a === "tagline" || a === "short" || a === "description") && el.value.length > ASSET_LIMIT[a]) el.value = state.kit[a];
      persist(); kitCounters(); renderTracker();
      if ($("ps-fill").open) renderFill();
    });
  });
  document.querySelectorAll(".ps-copy-btn").forEach((btn) => btn.addEventListener("click", async () => {
    const a = btn.dataset.copy; const text = state.kit ? state.kit[a] : "";
    if (!text) { setMsg($("ps-kit-msg"), "Nothing to copy yet — draft your kit first.", "err"); return; }
    const ok = await copyText(text, btn); setMsg($("ps-kit-msg"), ok ? ASSET_SHORT[a] + " copied." : "Clipboard blocked — select and copy manually.", ok ? "ok" : "err");
  }));

  async function draftWithAI() {
    const btn = $("ps-draft"); if (btn.disabled) return;
    btn.disabled = true; setMsg($("ps-facts-msg"), "AEDi is drafting your profile kit from these facts…");
    const facts = collectFacts();
    if (!facts.brand) { btn.disabled = false; setMsg($("ps-facts-msg"), "Brand name is required.", "err"); $("ps-brand").focus(); return; }
    try {
      const res = await fetch(API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...facts, platform: state.active || undefined, guidance: true }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.ok || !j.kit) throw new Error(j.error || ("HTTP " + res.status));
      applyKit(j.kit, j.generatedBy || "workers-ai", j.guidance || "", true);
      setMsg($("ps-facts-msg"), "Profile kit drafted with " + (j.generatedBy === "workers-ai" ? "AEDi (Workers AI)" : "a clean template") + ". Edit any field, then copy.", "ok");
      setMsg($("ps-kit-msg"), "AI draft ready — review before pasting. Saved in this browser.", "ok");
    } catch (e) {
      applyKit(templateKit(facts), "local-template", "", true);
      setMsg($("ps-facts-msg"), "AI service unavailable (" + (e && e.message ? e.message : e) + ") — a clean local draft was generated so you can keep going.", "err");
    } finally { btn.disabled = false; }
  }
  $("ps-draft").addEventListener("click", draftWithAI);
  $("ps-local").addEventListener("click", () => {
    const facts = collectFacts();
    if (!facts.brand) { setMsg($("ps-facts-msg"), "Brand name is required.", "err"); $("ps-brand").focus(); return; }
    applyKit(templateKit(facts), "local-template", "", true);
    setMsg($("ps-facts-msg"), "Local template draft created — no AI call was made.", "ok");
    setMsg($("ps-kit-msg"), "Local draft ready. Edit any field, then copy.", "ok");
  });

  /* ---------------- rows / tracker ---------------- */
  function statusOf(id) { return state.status[id] && typeof state.status[id] === "object" ? state.status[id] : { done: false, url: "" }; }
  function setStatus(id, patch) { state.status[id] = { ...statusOf(id), ...patch }; persist(); }
  function doneCount() { return DATA.entries.filter((e) => statusOf(e.id).done).length; }
  function updateProgress() {
    const done = doneCount();
    $("ps-progress-count").textContent = done + " / " + DATA.entries.length;
    $("ps-progress-bar").style.width = Math.round((done / DATA.entries.length) * 100) + "%";
    renderTracker();
  }
  function renderTracker() {
    const done = doneCount(); const withUrls = DATA.entries.filter((e) => /^https?:\/\//i.test(String(statusOf(e.id).url || "").trim())).length;
    const nextP0 = DATA.entries.find((e) => e.priority === "P0" && !statusOf(e.id).done);
    const next = nextP0 || DATA.entries.find((e) => !statusOf(e.id).done);
    const sum = $("ps-tracker-summary");
    if (!done && !withUrls) sum.textContent = "No platforms registered yet. Tick rows above as you complete them — start with " + (next ? next.name : "any P0 platform") + ".";
    else sum.textContent = done + " of " + DATA.entries.length + " platforms registered · " + withUrls + " profile URL" + (withUrls === 1 ? "" : "s") + " recorded" + (next ? " · next up: " + next.name + " (" + next.priority + ")" : " · all done — re-check after 30 days.") + ".";
    $("ps-sameas-preview").textContent = JSON.stringify(buildSameAs(), null, 2);
  }
  document.querySelectorAll("#ps-rows .ps-done").forEach((cb) => cb.addEventListener("change", () => {
    const id = cb.dataset.id; setStatus(id, { done: cb.checked });
    const tr = cb.closest("tr"); if (tr) tr.classList.toggle("done", cb.checked);
    updateProgress(); if ($("ps-fill").open) renderFill();
  }));
  document.querySelectorAll("#ps-rows .ps-url").forEach((inp) => inp.addEventListener("input", () => { setStatus(inp.dataset.id, { url: inp.value.trim() }); renderTracker(); }));
  document.querySelectorAll("#ps-rows .ps-copy-row").forEach((btn) => btn.addEventListener("click", async () => {
    const e = BY_ID[btn.dataset.rowcopy]; if (!e) return;
    const kit = state.kit || templateKit(collectFacts());
    const a = e.assets[0];
    const ok = await copyText(kit[a] || "", btn);
    if (ok && btn.dataset.rowcopy && !btn.classList.contains("copied")) { /* visual handled by copyText */ }
    if (!state.kit) setMsg($("ps-export-msg"), "Copied a quick draft from a local template — press Draft with AEDi for the full kit.", "ok");
  }));

  /* ---------------- tabs + filters ---------------- */
  function applyFilters() {
    let shown = 0; let inTabCount = 0;
    document.querySelectorAll("#ps-rows .ps-row").forEach((tr) => {
      const e = BY_ID[tr.dataset.id]; if (!e) return;
      const okTab = inTab(e, state.tab); if (okTab) inTabCount++;
      const okCat = state.cat === "all" || e.category === state.cat;
      const okPrio = state.prio === "all" || e.priority === state.prio;
      const okQ = !state.q || String(tr.dataset.search || "").includes(state.q);
      const okHide = !state.hideDone || Boolean(statusOf(e.id).done);
      const show = okTab && okCat && okPrio && okQ && okHide;
      tr.hidden = !show; if (show) shown++;
    });
    $("ps-visible-count").textContent = "Showing " + shown + " of " + inTabCount;
  }
  function renderCategoryButtons() {
    const box = $("ps-cats"); if (!box) return;
    const list = DATA.entries.filter((e) => inTab(e, state.tab));
    const counts = {}; list.forEach((e) => { counts[e.category] = (counts[e.category] || 0) + 1; });
    const cats = DATA.categories.filter((c) => counts[c]);
    if (state.cat !== "all" && !cats.includes(state.cat)) state.cat = "all";
    box.replaceChildren();
    const mk = (cat, label) => { const b = h("button", { type: "button", class: "ps-cat" + (state.cat === cat ? " active" : ""), "data-cat": cat, text: label }); b.addEventListener("click", () => { state.cat = cat; renderCategoryButtons(); applyFilters(); }); box.appendChild(b); };
    mk("all", "All (" + list.length + ")");
    cats.forEach((c) => mk(c, c + " (" + counts[c] + ")"));
  }
  function setTab(tab, save) {
    state.tab = tab === "social" ? "social" : "business";
    if (save) persist();
    document.querySelectorAll("#ps-tabs .ps-tab").forEach((x) => { const on = x.dataset.tab === state.tab; x.classList.toggle("active", on); x.setAttribute("aria-selected", on ? "true" : "false"); });
    renderCategoryButtons();
    applyFilters();
  }
  const tabsBox = $("ps-tabs");
  if (tabsBox) tabsBox.addEventListener("click", (ev) => { const b = ev.target.closest(".ps-tab"); if (!b) return; state.cat = "all"; setTab(b.dataset.tab, true); });
  $("ps-prio").addEventListener("change", (ev) => { state.prio = ev.target.value; applyFilters(); });
  $("ps-search").addEventListener("input", (ev) => { state.q = ev.target.value.trim().toLowerCase(); applyFilters(); });
  $("ps-hide-done").addEventListener("change", (ev) => { state.hideDone = ev.target.checked; applyFilters(); });

  /* ---------------- AI Fill dialog ---------------- */
  const dlg = $("ps-fill");
  function openDialog() { if (!dlg) return; try { if (typeof dlg.showModal === "function") { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", ""); } catch (e) { dlg.setAttribute("open", ""); } }
  function closeDialog() { if (!dlg) return; try { if (typeof dlg.close === "function" && dlg.open) dlg.close(); else dlg.removeAttribute("open"); } catch (e) { dlg.removeAttribute("open"); } }
  $("ps-fill-close").addEventListener("click", closeDialog);
  dlg.addEventListener("click", (ev) => { if (ev.target === dlg) closeDialog(); });

  function goDraft() {
    closeDialog();
    const f = $("facts"); if (f && f.scrollIntoView) f.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => { const b = $("ps-brand"); if (b) b.focus({ preventScroll: true }); }, 250);
    const db = $("ps-draft"); if (db) { db.classList.add("ps-pulse"); setTimeout(() => db.classList.remove("ps-pulse"), 1600); }
  }
  function fillBlock(asset, primary) {
    const text = state.kit ? state.kit[asset] || "" : "";
    const label = ASSET_LABELS[asset] || asset;
    const copyBtn = h("button", { type: "button", class: "ps-copy-btn", text: "Copy" });
    copyBtn.addEventListener("click", async () => { const ok = await copyText(text, copyBtn); if (!ok) setMsg($("ps-export-msg"), "Clipboard blocked — select the text and copy manually.", "err"); });
    const wrap = h("div", { class: "ps-fill-block" + (primary ? " primary" : "") });
    wrap.appendChild(h("div", { class: "ps-fill-block-head" }, h("div", null, h("b", { text: (primary ? "Paste this: " : "") + label }), h("small", { text: primary ? "Recommended for this platform" : "Secondary / optional" })), copyBtn));
    wrap.appendChild(h("p", { class: "ps-fill-text", text: text || "— (empty — edit your kit)" }));
    return wrap;
  }
  function renderFill() {
    const id = state.active; if (!id) return; const e = BY_ID[id]; if (!e) return;
    $("ps-fill-title").textContent = e.name;
    $("ps-fill-sub").textContent = e.domain + " · " + e.priority + " · " + e.category + " · ~" + e.timeMin + " min · DR est. " + e.authority + " · " + e.linkType;
    const body = $("ps-fill-body"); body.replaceChildren();
    const note = h("p", { class: "ps-fill-note" }, h("b", { text: e.name + " opens in a new secure tab. " }), "Sign in only on " + e.domain + " and never share your password. Paste the text below into the matching fields, submit, then tick the row in this tab.");
    body.appendChild(note);
    const fieldsBox = h("div", { class: "ps-fill-fields" });
    fieldsBox.appendChild(h("span", { class: "ps-fill-field", text: "Asks for:" }));
    (e.fields || []).forEach((f) => fieldsBox.appendChild(h("span", { class: "ps-fill-field", text: f })));
    body.appendChild(fieldsBox);
    if (!state.kit) {
      const empty = h("div", { class: "ps-fill-empty" }, h("p", { text: "Draft your profile kit first — AEDi will write the tagline, short bio, citation bio, directory description and long about from your business facts, then this dialog shows the exact text for " + e.name + "." }));
      empty.appendChild(h("button", { type: "button", class: "tbtn tbtn-primary", text: "Go to business facts", onclick: goDraft }));
      body.appendChild(empty);
    } else {
      const primary = e.assets[0] || "description";
      body.appendChild(fillBlock(primary, true));
      const rest = e.assets.slice(1).concat(ASSET_KEYS.filter((a) => a !== primary && !e.assets.slice(1).includes(a)));
      if (rest.length) {
        const more = h("details", { class: "ps-fill-more" });
        more.appendChild(h("summary", { text: "Other kit fields (" + (ASSET_KEYS.length - 1) + ")" }));
        rest.forEach((a) => more.appendChild(fillBlock(a, false)));
        body.appendChild(more);
      }
    }
    const tip = h("p", { class: "ps-fill-tip" }); tip.appendChild(h("b", { text: "Tips for " + e.name + ": " })); tip.appendChild(document.createTextNode(e.tips || "")); body.appendChild(tip);
    if (e.why) { const why = h("p", { class: "ps-fill-tip" }); why.appendChild(h("b", { text: "Why it matters: " })); why.appendChild(document.createTextNode(e.why)); body.appendChild(why); }

    const acts = h("div", { class: "ps-fill-actions" });
    if (state.kit) {
      const primary = e.assets[0] || "description";
      const cp = h("button", { type: "button", class: "tbtn tbtn-primary", text: "Copy " + (ASSET_SHORT[primary] || primary).toLowerCase() });
      cp.addEventListener("click", async () => { const ok = await copyText(state.kit[primary] || "", cp); if (ok) { cp.textContent = "Copied"; setTimeout(() => { cp.textContent = "Copy " + (ASSET_SHORT[primary] || primary).toLowerCase(); }, 1400); } });
      acts.appendChild(cp);
    }
    acts.appendChild(h("a", { class: "tbtn tbtn-ghost", href: e.url, target: "_blank", rel: "noopener noreferrer external", text: "Open " + e.domain + " ↗" }));
    const doneId = "ps-fill-done";
    const cb = h("input", { type: "checkbox", id: doneId });
    cb.checked = Boolean(statusOf(id).done);
    cb.addEventListener("change", () => {
      setStatus(id, { done: cb.checked });
      const rowCb = document.querySelector('#ps-rows .ps-done[data-id="' + id + '"]'); if (rowCb) rowCb.checked = cb.checked;
      const tr = document.querySelector('#ps-rows .ps-row[data-id="' + id + '"]'); if (tr) tr.classList.toggle("done", cb.checked);
      updateProgress();
    });
    acts.appendChild(h("label", { class: "ps-fill-done", for: doneId }, cb, "Mark as registered"));
    body.appendChild(acts);
    body.scrollTop = 0;
  }

  /* ---------------- exports ---------------- */
  function liveUrlOf(id) { const u = String(statusOf(id).url || "").trim(); return /^https?:\/\//i.test(u) ? u : ""; }
  function buildSameAs() {
    const f = state.facts || {};
    const urls = [];
    const add = (u) => { const v = String(u || "").trim(); if (/^https?:\/\//i.test(v) && !urls.includes(v)) urls.push(v); };
    add(f.url);
    DATA.entries.forEach((e) => add(liveUrlOf(e.id)));
    const obj = { "@context": "https://schema.org", "@type": "Organization", name: (f.legalName || f.brand || "Your business").trim() };
    if (f.url) obj.url = String(f.url).trim();
    if (f.email) obj.email = String(f.email).trim();
    if (f.phone) obj.telephone = String(f.phone).trim();
    obj.sameAs = urls;
    return obj;
  }
  function buildChecklistMd() {
    const f = state.facts || {}; const now = new Date().toLocaleString("en-ZA");
    const done = doneCount();
    const out = [];
    out.push("# Profile & Directory Presence Checklist — " + (f.brand || "Your business"));
    out.push("", "Generated " + now + " · SEOPilot with AEDi (Ionity Global) · Policy 986 AED", "");
    out.push("- **Website:** " + (f.url || "—"), "- **Legal name:** " + (f.legalName || "—"), "- **Location:** " + [f.city, f.region, f.country].filter(Boolean).join(", "), "- **Progress:** " + done + " / " + DATA.entries.length + " registered", "");
    if (state.kit) {
      out.push("## Profile kit", "");
      for (const a of ASSET_KEYS) out.push("**" + ASSET_LABELS[a] + "**", "", state.kit[a] || "—", "");
    }
    for (const cat of DATA.categories) {
      const list = DATA.entries.filter((e) => e.category === cat); if (!list.length) continue;
      out.push("## " + cat, "");
      for (const e of list) {
        const st = statusOf(e.id);
        out.push("- [" + (st.done ? "x" : " ") + "] **" + e.name + "** (" + e.priority + ", DR est. " + e.authority + ", " + e.linkType + ") — " + e.url + (liveUrlOf(e.id) ? " — live profile: " + liveUrlOf(e.id) : ""));
      }
      out.push("");
    }
    out.push("## sameAs JSON-LD", "", "```json", JSON.stringify(buildSameAs(), null, 2), "```", "");
    out.push("_Most profile links are nofollow: value comes from entity grounding, consistent NAP, referral traffic and AI corroboration. Never buy reviews or invent credentials._");
    return out.join("\n");
  }
  function safeDownloadName(s) { return String(s || "business").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "business"; }
  $("ps-copy-md").addEventListener("click", async () => { const ok = await copyText(buildChecklistMd()); setMsg($("ps-export-msg"), ok ? "Markdown checklist copied." : "Clipboard blocked — use Download checklist.md instead.", ok ? "ok" : "err"); });
  $("ps-download-md").addEventListener("click", () => { download("presence-checklist-" + safeDownloadName(state.facts.brand) + ".md", buildChecklistMd(), "text/markdown"); setMsg($("ps-export-msg"), "Downloaded checklist.", "ok"); });
  $("ps-copy-sameas").addEventListener("click", async () => { const ok = await copyText(JSON.stringify(buildSameAs(), null, 2)); setMsg($("ps-export-msg"), ok ? "sameAs JSON-LD copied." : "Clipboard blocked — use Download sameAs.json instead.", ok ? "ok" : "err"); });
  $("ps-download-sameas").addEventListener("click", () => { download("sameas-" + safeDownloadName(state.facts.brand) + ".json", JSON.stringify(buildSameAs(), null, 2), "application/json"); setMsg($("ps-export-msg"), "Downloaded sameAs JSON.", "ok"); });
  $("ps-reset").addEventListener("click", () => {
    if (!confirm("Reset ticked platforms and profile URLs? Your facts and kit are kept.")) return;
    state.status = {}; persist();
    document.querySelectorAll("#ps-rows .ps-done").forEach((cb) => { cb.checked = false; const tr = cb.closest("tr"); if (tr) tr.classList.remove("done"); });
    document.querySelectorAll("#ps-rows .ps-url").forEach((inp) => { inp.value = ""; });
    updateProgress(); applyFilters(); if (dlg.open) renderFill();
    setMsg($("ps-export-msg"), "Progress reset.", "ok");
  });

  /* ---------------- open & fill wiring ---------------- */
  document.querySelectorAll(".ps-open").forEach((a) => a.addEventListener("click", () => {
    const id = a.dataset.open; if (!BY_ID[id]) return;
    state.active = id; renderFill(); openDialog();
  }));

  /* ---------------- Google Search Console check ---------------- */
  (function gscWiring() {
    const form = $("ps-gsc-form"), input = $("ps-gsc-url"), btn = $("ps-gsc-btn"), msg = $("ps-gsc-msg"), result = $("ps-gsc-result"), report = $("ps-gsc-report");
    if (!form || !window.SEOGscHelper) return;
    if (input && !input.value) input.value = String(state.facts.url || "").trim() || "https://ionity.co.za/";
    async function run() {
      const url = String(input.value || "").trim();
      if (!url) { setMsg(msg, "Enter a website URL or domain, e.g. https://yourbusiness.co.za", "err"); input.focus(); return; }
      btn.disabled = true; setMsg(msg, "Checking DNS, robots.txt, sitemap.xml and homepage…");
      try {
        const d = await window.SEOGscHelper.check(url);
        window.SEOGscHelper.render(report, d, { moreLinkText: "Open the full Search Console Setup Assistant →", moreHref: "/tools/search-console-helper/" });
        result.hidden = false;
        setMsg(msg, d.ready ? "Verified signals found — see the remaining steps." : "Checked " + d.host + " — follow the steps below.", d.ready ? "ok" : "");
      } catch (e) { setMsg(msg, "Check failed: " + (e && e.message ? e.message : e), "err"); }
      finally { btn.disabled = false; }
    }
    form.addEventListener("submit", (ev) => { ev.preventDefault(); run(); });
  })();

  /* ---------------- init ---------------- */
  fillFactsInputs();
  DATA.entries.forEach((e) => {
    const st = statusOf(e.id);
    const cb = document.querySelector('#ps-rows .ps-done[data-id="' + e.id + '"]'); if (cb && st.done) { cb.checked = true; const tr = cb.closest("tr"); if (tr) tr.classList.add("done"); }
    const inp = document.querySelector('#ps-rows .ps-url[data-id="' + e.id + '"]'); if (inp && st.url) inp.value = st.url;
  });
  renderKit(); updateProgress(); setTab(state.tab, false);
})();
