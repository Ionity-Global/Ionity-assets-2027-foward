/* AEDi Neuro-Math SEO Advisor v1.1 — client for /api/neuro-math (prioritise, simulate, autoplan, tradeoff, roi). */
(function () {
  const CUSTOM = location.hostname === "seo.ionity.co.za" || location.hostname === "www.seo.ionity.co.za";
  const API = (CUSTOM ? "" : "https://seo.ionity.co.za") + "/api/neuro-math";
  const $ = (id) => document.getElementById(id);
  const STORE = "nm_scenarios_v1";
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) { if (v == null) continue; if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v); else if (k === "value") e.value = v; else e.setAttribute(k, v); }
    for (const k of kids.flat()) { if (k == null || k === false) continue; e.appendChild(typeof k === "string" ? document.createTextNode(k) : k); }
    return e;
  }
  function setMsg(node, t, k) { if (!node) return; node.textContent = t || ""; node.className = "tool-msg" + (k ? " " + k : ""); }
  function num(v, d) { const n = Number(v); return Number.isFinite(n) ? n : d; }
  function fmt(n, d = 1) { return (n === null || n === undefined || Number.isNaN(Number(n))) ? "–" : Number(n).toLocaleString("en-ZA", { maximumFractionDigits: d }); }
  async function postJson(body) { const res = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const j = await res.json().catch(() => ({})); if (!res.ok || j.ok === false) throw new Error(j.error || ("HTTP " + res.status)); return j; }

  /* ---------------- tabs ---------------- */
  $("nm-tabs").addEventListener("click", (e) => {
    const b = e.target.closest(".nm-tab"); if (!b) return;
    document.querySelectorAll(".nm-tab").forEach(x => x.classList.toggle("active", x === b));
    document.querySelectorAll(".nm-view").forEach(v => { v.hidden = v.id !== "view-" + b.dataset.view; });
  });

  /* ================= PRIORITISE ================= */
  const PRESETS = {
    "sa-smb": { budget: 20, months: 3, weights: { impact: 35, confidence: 20, effort: 30, risk: 15 }, actions: [
      { label: "Fix schema + llms.txt gaps", impact: 9, confidence: 9, effort: 3, risk: 1, hours: 6 },
      { label: "Apply competitor meta tags", impact: 7, confidence: 8, effort: 2, risk: 3, hours: 3 },
      { label: "Publish 4 deep answer pages", impact: 8, confidence: 8, effort: 6, risk: 2, hours: 12 },
      { label: "Localise /af/ + one more language", impact: 7, confidence: 7, effort: 6, risk: 2, hours: 12 },
      { label: "Claim 5 directory citations", impact: 6, confidence: 8, effort: 3, risk: 2, hours: 5 }
    ] },
    "agency": { budget: 30, months: 3, weights: { impact: 30, confidence: 20, effort: 25, risk: 15 }, actions: [
      { label: "Fix crawler files for client sites", impact: 11, confidence: 9, effort: 2, risk: 1, hours: 5 },
      { label: "Build 10 answer-page templates", impact: 8, confidence: 8, effort: 5, risk: 2, hours: 10 },
      { label: "Competitor tag refresh every 4h", impact: 7, confidence: 7, effort: 2, risk: 2, hours: 2 },
      { label: "Pitch AEO sprints to 20 prospects", impact: 9, confidence: 6, effort: 5, risk: 2, hours: 8 },
      { label: "White-label report pack", impact: 7, confidence: 8, effort: 4, risk: 1, hours: 6 }
    ] },
    "technical": { budget: 8, months: 1, weights: { impact: 35, confidence: 25, effort: 25, risk: 15 }, actions: [
      { label: "Publish robots.txt + sitemap", impact: 9, confidence: 10, effort: 1, risk: 1, hours: 1 },
      { label: "Add llms.txt + llms-full.txt", impact: 8, confidence: 9, effort: 1, risk: 1, hours: 1 },
      { label: "Fix fake hreflang cluster", impact: 8, confidence: 9, effort: 2, risk: 1, hours: 3 },
      { label: "Add agent-card.json + ARD", impact: 7, confidence: 9, effort: 2, risk: 1, hours: 2 },
      { label: "Submit IndexNow batch", impact: 7, confidence: 10, effort: 1, risk: 1, hours: 1 }
    ] }
  };
  const tbody = $("nm-actions-table").querySelector("tbody");
  const last = { p: null, sim: null };

  function addActionRow(a) {
    const tr = h("tr");
    tr.appendChild(h("td", null, h("input", { type: "text", class: "a-label", value: a.label || "", placeholder: "Action description", "aria-label": "Action label" })));
    for (const [cls, val, max] of [["a-impact", a.impact, 10], ["a-conf", a.confidence, 10], ["a-effort", a.effort, 10], ["a-risk", a.risk, 10], ["a-hours", a.hours, 500]]) {
      tr.appendChild(h("td", null, h("input", { type: "number", class: cls, min: cls === "a-hours" ? "0.25" : "0", max: String(max), step: cls === "a-hours" ? "0.5" : "1", value: val ?? 5, "aria-label": cls })));
    }
    tr.appendChild(h("td", null, h("button", { type: "button", class: "nm-del", title: "Remove action", text: "×", onclick: () => { if (tbody.children.length > 1) tr.remove(); } })));
    tbody.appendChild(tr);
  }
  function setWeights(w) { $("w-impact").value = w.impact; $("w-confidence").value = w.confidence; $("w-effort").value = w.effort; $("w-risk").value = w.risk; }
  function getWeights() { return { impact: num($("w-impact").value, 35), confidence: num($("w-confidence").value, 20), effort: num($("w-effort").value, 30), risk: num($("w-risk").value, 15) }; }
  function setActions(actions) { tbody.replaceChildren(); actions.forEach(addActionRow); }
  function loadPreset(name) {
    const p = PRESETS[name]; if (!p) return;
    setActions(p.actions); setWeights(p.weights); $("nm-budget").value = p.budget; $("nm-months").value = String(p.months);
    $("nm-result").hidden = true; setMsg($("nm-msg"), "Preset loaded — press Solve with steps.");
  }
  document.querySelectorAll(".nm-preset").forEach(b => b.addEventListener("click", () => loadPreset(b.dataset.preset)));
  $("nm-add-action").addEventListener("click", () => addActionRow({ label: "", impact: 5, confidence: 5, effort: 5, risk: 3, hours: 4 }));
  loadPreset("sa-smb");

  function collectActions() { return [...tbody.children].map((tr, i) => ({ id: "a" + (i + 1), label: tr.querySelector(".a-label").value.trim() || "Action " + (i + 1), impact: num(tr.querySelector(".a-impact").value, 5), confidence: num(tr.querySelector(".a-conf").value, 5), effort: num(tr.querySelector(".a-effort").value, 5), risk: num(tr.querySelector(".a-risk").value, 5), hours: num(tr.querySelector(".a-hours").value, 4) })); }

  function rankRow(r) {
    const row = h("div", { class: "nm-rank-row" + (r.rank === 1 ? " top" : "") });
    row.appendChild(h("span", { class: "pos", text: "#" + r.rank }));
    const mid = h("div");
    mid.appendChild(h("div", { class: "name", text: r.label }));
    mid.appendChild(h("div", { class: "meta", text: `B=${r.benefit} · C=${r.cost} · risk×${r.riskFactor} · ${r.hours}h · score/hour ${r.scorePerHour}${r.category ? " · " + r.category : ""}` }));
    const bar = h("div", { class: "nm-bar" }); const fill = h("i"); fill.style.width = Math.max(2, Math.min(100, r.score)) + "%"; bar.appendChild(fill); mid.appendChild(bar);
    row.appendChild(mid); row.appendChild(h("span", { class: "sc", text: Number(r.score).toFixed(1) }));
    return row;
  }

  function renderPrioritizeResult(j) {
    $("nm-guidance-text").textContent = (j.guidance && j.guidance.text) || "";
    $("nm-guidance-by").textContent = " · " + ((j.guidance && j.guidance.generatedBy) || "");
    const rank = $("nm-ranking"); rank.replaceChildren(); const box = h("div", { class: "nm-rank" }); (j.ranking || []).forEach(r => box.appendChild(rankRow(r))); rank.appendChild(box);
    const alloc = $("nm-allocation"); alloc.replaceChildren();
    if (j.budget) {
      alloc.appendChild(h("div", { class: "nm-sub", text: `Budget options · ${fmt(j.budget.budgetHours, 0)} h · greedy fractional gain ${fmt(j.budget.expectedGain)} (leftover ${fmt(j.budget.leftoverHours)} h)` }));
      const chips = h("div", { class: "nm-chips" });
      (j.budget.allocation || []).forEach(a => chips.appendChild(h("span", { class: "nm-chip", text: `${a.label} — ${fmt(a.hoursAllocated)}h → gain ${fmt(a.expectedGain)}` })));
      alloc.appendChild(chips);
      if (j.budget.optimal) {
        alloc.appendChild(h("div", { class: "nm-sub", text: `Optimal 0/1 knapsack (indivisible actions, 0.5h granularity) · gain ${fmt(j.budget.optimal.expectedGain)} · used ${fmt(j.budget.optimal.usedHours)} h · leftover ${fmt(j.budget.optimal.leftoverHours)} h` }));
        const c2 = h("div", { class: "nm-chips" }); (j.budget.optimal.allocation || []).forEach(a => c2.appendChild(h("span", { class: "nm-chip", text: `${a.label} — ${fmt(a.hoursAllocated)}h → gain ${fmt(a.expectedGain)}` }))); alloc.appendChild(c2);
        if ((j.budget.optimal.notFunded || []).length) alloc.appendChild(h("p", { class: "nm-note", text: "Not funded optimally: " + j.budget.optimal.notFunded.map(a => a.label + " (" + a.hours + "h, score " + a.score + ")").join("; ") }));
      }
    }
    const rm = $("nm-roadmap"); rm.replaceChildren();
    if (j.roadmap && j.roadmap.roadmap) {
      rm.appendChild(h("div", { class: "nm-sub", text: `Roadmap · ${j.roadmap.months} months × ${fmt(j.roadmap.monthlyBudgetHours, 0)} h/month` }));
      const chips = h("div", { class: "nm-chips" });
      j.roadmap.roadmap.forEach(m => chips.appendChild(h("span", { class: "nm-chip", text: `Month ${m.month}: ` + (m.allocation.length ? m.allocation.map(a => a.label + " (" + fmt(a.hoursAllocated) + "h)").join(" + ") : "—") + ` · gain ${fmt(m.expectedGain)}` })));
      rm.appendChild(chips);
      if ((j.roadmap.remainingUnfunded || []).length) rm.appendChild(h("p", { class: "nm-note", text: "Still unfunded after roadmap: " + j.roadmap.remainingUnfunded.map(a => a.label).join("; ") }));
    }
    const steps = $("nm-steps"); steps.replaceChildren(); (j.steps || []).forEach(s => steps.appendChild(h("li", { text: s })));
    const sens = $("nm-sensitivity"); sens.replaceChildren();
    sens.appendChild(h("div", { class: "nm-sub", text: "If effort weight +25%" })); const c1 = h("div", { class: "nm-chips" }); ((j.sensitivity && j.sensitivity.effortWeightPlus25) || []).forEach(x => c1.appendChild(h("span", { class: "nm-chip", text: "#" + x.label + " " + x.score }))); sens.appendChild(c1);
    sens.appendChild(h("div", { class: "nm-sub", text: "If impact weight +25%" })); const c2 = h("div", { class: "nm-chips" }); ((j.sensitivity && j.sensitivity.impactWeightPlus25) || []).forEach(x => c2.appendChild(h("span", { class: "nm-chip", text: "#" + x.label + " " + x.score }))); sens.appendChild(c2);
    const asm = $("nm-assumptions"); asm.replaceChildren(); (j.assumptions || []).forEach(a => asm.appendChild(h("li", { text: a })));
    $("nm-raw").textContent = JSON.stringify(j, null, 2);
    $("nm-result").hidden = false;
  }

  function renderSimulation(s) {
    const box = $("nm-sim"); box.replaceChildren(); $("nm-sim-note").textContent = ` · ${s.iterations} runs · ±${s.uncertaintyPct}% · seed ${s.seed}`;
    (s.results || []).forEach(r => {
      const row = h("div", { class: "nm-sim-row" });
      const left = h("div"); left.appendChild(h("div", { class: "lbl", text: r.label })); left.appendChild(h("div", { class: "meta", text: `base score ${r.baseScore} · mean ${r.meanScore} · P10–P90 ${r.p10}–${r.p90}` })); row.appendChild(left);
      const bars = h("div", { class: "nm-sim-bars" });
      bars.appendChild(document.createTextNode(`#1 ${r.win1Pct}% · top-3 ${r.top3Pct}%`));
      const b1 = h("div", { class: "b" }); const f1 = h("i"); f1.style.width = Math.max(1, r.win1Pct) + "%"; b1.appendChild(f1); bars.appendChild(b1);
      const b2 = h("div", { class: "b" }); const f2 = h("i"); f2.style.width = Math.max(1, r.top3Pct) + "%"; f2.style.opacity = "0.55"; b2.appendChild(f2); bars.appendChild(b2);
      row.appendChild(bars); box.appendChild(row);
    });
  }
  async function runSimulation(actions, weights) {
    try { const s = await postJson({ mode: "simulate", actions, weights, iterations: 500, uncertaintyPct: 25, guidance: false }); last.sim = s; renderSimulation(s); }
    catch (e) { $("nm-sim").replaceChildren(h("p", { class: "nm-note", text: "Simulation failed: " + (e && e.message ? e.message : e) })); }
  }

  function markdownReport() {
    const L = last.p; if (!L) return "";
    const j = L.result; const out = [];
    out.push("# AEDi Neuro-Math SEO Plan", "", `Generated: ${new Date().toLocaleString("en-ZA")} · SEOPilot (Ionity Global) · Policy 986 AED`, "");
    if (L.url) out.push(`**Audited URL:** ${L.url}`, "");
    out.push("## Guidance", "", (j.guidance && j.guidance.text) || "—", "");
    out.push("## Ranking (risk-adjusted ICE)", "", "| # | Action | Score | Benefit | Cost | Risk× | Hours | Score/h |", "|---|---|---|---|---|---|---|---|");
    (j.ranking || []).forEach(r => out.push(`| ${r.rank} | ${r.label} | ${r.score} | ${r.benefit} | ${r.cost} | ${r.riskFactor} | ${r.hours} | ${r.scorePerHour} |`));
    out.push("", `Weights: impact ${L.weights.impact}, confidence ${L.weights.confidence}, effort ${L.weights.effort}, risk ${L.weights.risk} · Budget ${L.budgetHours} h · Roadmap ${L.months} month(s)`, "");
    if (j.budget) {
      out.push("## Budget allocation", "", `Greedy fractional gain: ${j.budget.expectedGain} (leftover ${j.budget.leftoverHours} h)`);
      (j.budget.allocation || []).forEach(a => out.push(`- ${a.label}: ${a.hoursAllocated} h → gain ${a.expectedGain}`));
      if (j.budget.optimal) { out.push("", `Optimal 0/1 knapsack gain: ${j.budget.optimal.expectedGain} (used ${j.budget.optimal.usedHours} h, leftover ${j.budget.optimal.leftoverHours} h)`); (j.budget.optimal.allocation || []).forEach(a => out.push(`- ${a.label}: ${a.hoursAllocated} h → gain ${a.expectedGain}`)); }
      out.push("");
    }
    if (j.roadmap && j.roadmap.roadmap) { out.push(`## ${j.roadmap.months}-month roadmap (${j.roadmap.monthlyBudgetHours} h/month)`, ""); j.roadmap.roadmap.forEach(m => out.push(`- Month ${m.month}: ${m.allocation.map(a => a.label + " (" + a.hoursAllocated + "h)").join(" + ") || "—"} → gain ${m.expectedGain}`)); out.push(""); }
    if (last.sim) { out.push("## Risk simulation (Monte Carlo)", "", `| Action | #1 % | Top-3 % | Mean | P10–P90 |`, "|---|---|---|---|---|"); last.sim.results.forEach(r => out.push(`| ${r.label} | ${r.win1Pct} | ${r.top3Pct} | ${r.meanScore} | ${r.p10}–${r.p90} |`)); out.push(""); }
    out.push("## Step-by-step working", ""); (j.steps || []).forEach((s, i) => out.push(`${i + 1}. ${s}`)); out.push("");
    out.push("## Sensitivity", ""); out.push("- Effort +25%: " + ((j.sensitivity && j.sensitivity.effortWeightPlus25) || []).map(x => x.label + " (" + x.score + ")").join(", ")); out.push("- Impact +25%: " + ((j.sensitivity && j.sensitivity.impactWeightPlus25) || []).map(x => x.label + " (" + x.score + ")").join(", ")); out.push("");
    out.push("## Assumptions", ""); (j.assumptions || []).forEach(a => out.push("- " + a)); out.push("", "_Decision-support estimates, not guarantees. Computed deterministically; narrative by Workers AI from the computed JSON._");
    return out.join("\n");
  }

  async function solvePrioritize(actions, weights, budgetHours, months, guidance) {
    const j = await postJson({ mode: "prioritize", actions, weights, budgetHours, months, guidance: guidance !== false });
    last.p = { actions, weights, budgetHours, months, result: j };
    renderPrioritizeResult(j); setMsg($("nm-msg"), "Solved — guidance, trade-offs, roadmap and steps below.", "ok");
    await runSimulation(actions, weights);
    return j;
  }

  $("nm-solve").addEventListener("click", async () => {
    const btn = $("nm-solve"); btn.disabled = true; setMsg($("nm-msg"), "Solving…"); $("nm-result").hidden = true; last.sim = null;
    try { await solvePrioritize(collectActions(), getWeights(), num($("nm-budget").value, 20), num($("nm-months").value, 1), true); }
    catch (e) { setMsg($("nm-msg"), "Error: " + (e && e.message ? e.message : e), "err"); }
    finally { btn.disabled = false; }
  });

  /* ---------- Auto-plan from live URL ---------- */
  $("ap-run").addEventListener("click", async () => {
    const url = $("ap-url").value.trim(); if (!url) { setMsg($("ap-msg"), "Enter a website URL, e.g. https://yourbusiness.co.za", "err"); return; }
    const btn = $("ap-run"); btn.disabled = true; setMsg($("ap-msg"), "Running the live 100-point audit and building your plan…"); $("nm-result").hidden = true; last.sim = null;
    try {
      const budget = num($("ap-budget").value, 20), months = num($("nm-months").value, 1), weights = getWeights();
      const j = await postJson({ mode: "autoplan", url, weights, budgetHours: budget, months, guidance: true });
      const a = j.auditSummary || {};
      const sum = $("ap-summary"); sum.replaceChildren(); sum.hidden = false;
      [["GEO/AEO", a.geoScore + "/100"], ["POPIA hygiene", a.popiaScore + "/100"], ["Sitemap URLs", String(a.sitemapCount)], ["Missing files", (a.missingDiscoveryFiles || []).length ? a.missingDiscoveryFiles.join(", ") : "none"]].forEach(([k, v]) => sum.appendChild(h("span", { class: "nm-chip", text: k + ": " + v })));
      const dl = $("ap-derived"); dl.replaceChildren(); dl.hidden = false;
      (j.derivedActions || []).forEach(d => { const li = h("li"); li.appendChild(h("b", { text: d.label })); li.appendChild(document.createTextNode(" — " + d.because + " ")); li.appendChild(h("small", { text: `[impact ${d.impact}, confidence ${d.confidence}, effort ${d.effort}, risk ${d.risk}, ${d.hours}h]` })); dl.appendChild(li); });
      const actions = (j.derivedActions || []).map((d, i) => ({ label: d.label, impact: d.impact, confidence: d.confidence, effort: d.effort, risk: d.risk, hours: d.hours }));
      setActions(actions); $("nm-budget").value = budget;
      last.p = { actions, weights, budgetHours: budget, months, url: j.url, result: j };
      renderPrioritizeResult(j); await runSimulation(actions, weights);
      setMsg($("ap-msg"), `Plan built from the live audit of ${j.url} — ${actions.length} actions derived. Adjust and re-solve any time.`, "ok");
    } catch (e) { setMsg($("ap-msg"), "Auto-plan failed: " + (e && e.message ? e.message : e), "err"); }
    finally { btn.disabled = false; }
  });

  /* ---------- Export / share / saved scenarios ---------- */
  $("nm-copy-md").addEventListener("click", async () => { const md = markdownReport(); if (!md) return; try { await navigator.clipboard.writeText(md); setMsg($("nm-export-msg"), "Markdown report copied.", "ok"); } catch (e) { setMsg($("nm-export-msg"), "Clipboard blocked — download instead.", "err"); } });
  $("nm-download-md").addEventListener("click", () => { const md = markdownReport(); if (!md) return; const blob = new Blob([md], { type: "text/markdown;charset=utf-8" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "neuro-math-seo-plan.md"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); setMsg($("nm-export-msg"), "Downloaded neuro-math-seo-plan.md", "ok"); });
  function b64uEncode(obj) { return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64uDecode(s) { try { let t = s.replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "="; return JSON.parse(decodeURIComponent(escape(atob(t)))); } catch (e) { return null; } }
  $("nm-share").addEventListener("click", async () => { if (!last.p) return; const payload = { k: "p", a: last.p.actions, w: last.p.weights, b: last.p.budgetHours, m: last.p.months }; const url = location.origin + location.pathname + "#p=" + b64uEncode(payload); history.replaceState(null, "", "#p=" + b64uEncode(payload)); try { await navigator.clipboard.writeText(url); setMsg($("nm-export-msg"), "Share link copied — opening it reloads and re-solves this scenario.", "ok"); } catch (e) { setMsg($("nm-export-msg"), "Link is in the address bar (clipboard blocked).", ""); } });

  function savedList() { try { return JSON.parse(localStorage.getItem(STORE) || "[]"); } catch (e) { return []; } }
  function renderSaved() {
    const box = $("nm-saved"); box.replaceChildren(); const list = savedList();
    if (!list.length) { box.appendChild(h("span", { class: "nm-note", text: "No saved scenarios yet." })); return; }
    list.forEach(s => { const chip = h("span", { class: "nm-chip" }); chip.appendChild(document.createTextNode(s.name)); chip.appendChild(h("button", { type: "button", text: "Load", onclick: () => { setActions(s.actions); setWeights(s.weights); $("nm-budget").value = s.budgetHours; $("nm-months").value = String(s.months || 1); $("nm-solve").click(); } })); chip.appendChild(h("button", { type: "button", text: "×", title: "Delete", onclick: () => { const l = savedList().filter(x => x.id !== s.id); localStorage.setItem(STORE, JSON.stringify(l)); renderSaved(); } })); box.appendChild(chip); });
  }
  $("nm-save").addEventListener("click", () => { if (!last.p) return; const list = savedList(); const name = (last.p.url ? last.p.url.replace(/^https?:\/\//, "") + " · " : "") + new Date().toLocaleDateString("en-ZA") + " " + new Date().toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" }); list.unshift({ id: Date.now().toString(36), name, actions: last.p.actions, weights: last.p.weights, budgetHours: last.p.budgetHours, months: last.p.months }); try { localStorage.setItem(STORE, JSON.stringify(list.slice(0, 12))); } catch (e) {} renderSaved(); setMsg($("nm-export-msg"), "Scenario saved in this browser.", "ok"); });
  renderSaved();

  /* ---------- share-link hydration ---------- */
  (function hydrateHash() {
    const m = /[#&]p=([A-Za-z0-9_\-]+)/.exec(location.hash || ""); if (!m) return;
    const p = b64uDecode(m[1]); if (!p || !Array.isArray(p.a)) return;
    setActions(p.a); setWeights(p.w || PRESETS["sa-smb"].weights); $("nm-budget").value = p.b || 20; $("nm-months").value = String(p.m || 1);
    setTimeout(() => $("nm-solve").click(), 50);
  })();

  /* ================= TRADEOFF ================= */
  const DEFAULT_CRITERIA = [
    { key: "traffic", label: "Traffic potential", weight: 35, direction: "max" },
    { key: "speed", label: "Time to result", weight: 25, direction: "max" },
    { key: "effort", label: "Effort", weight: 20, direction: "min" },
    { key: "risk", label: "Risk", weight: 10, direction: "min" },
    { key: "longevity", label: "Longevity", weight: 10, direction: "max" }
  ];
  const DEFAULT_OPTIONS = [
    { name: "4 deep answer pages", vals: { traffic: 8, speed: 5, effort: 6, risk: 2, longevity: 9 } },
    { name: "10 thin pages fast", vals: { traffic: 5, speed: 9, effort: 3, risk: 6, longevity: 3 } },
    { name: "Afrikaans cluster first", vals: { traffic: 6, speed: 6, effort: 5, risk: 2, longevity: 8 } },
    { name: "Fix technical AEO gaps", vals: { traffic: 7, speed: 8, effort: 3, risk: 1, longevity: 9 } }
  ];
  let critState = JSON.parse(JSON.stringify(DEFAULT_CRITERIA));
  let optState = JSON.parse(JSON.stringify(DEFAULT_OPTIONS));
  function renderCriteria() {
    const tb = $("nm-crit-table").querySelector("tbody"); tb.replaceChildren();
    critState.forEach((c, i) => {
      const tr = h("tr");
      tr.appendChild(h("td", null, h("input", { type: "text", value: c.label, "aria-label": "Criterion label", oninput: (e) => { c.label = e.target.value; renderOptionHeader(); } })));
      tr.appendChild(h("td", null, h("input", { type: "text", value: c.key, "aria-label": "Criterion key", oninput: (e) => { c.key = e.target.value.trim(); renderOptionHeader(); } })));
      tr.appendChild(h("td", null, h("input", { type: "number", min: "0", max: "100", value: c.weight, "aria-label": "Weight", oninput: (e) => { c.weight = num(e.target.value, 1); } })));
      const sel = h("select", { "aria-label": "Direction", onchange: (e) => { c.direction = e.target.value; } });
      sel.appendChild(h("option", { value: "max", text: "max (higher is better)", selected: c.direction === "max" ? "selected" : null }));
      sel.appendChild(h("option", { value: "min", text: "min (lower is better)", selected: c.direction === "min" ? "selected" : null }));
      tr.appendChild(h("td", null, sel));
      tr.appendChild(h("td", null, h("button", { type: "button", class: "nm-del", text: "×", title: "Remove criterion", onclick: () => { if (critState.length > 1) { critState.splice(i, 1); renderCriteria(); renderOptions(); } } })));
      tb.appendChild(tr);
    });
  }
  function renderOptionHeader() {
    const table = $("nm-options-table"); const thead = table.querySelector("thead"); thead.replaceChildren();
    const tr = h("tr"); tr.appendChild(h("th", { text: "Option", style: "min-width:190px" }));
    critState.forEach(c => tr.appendChild(h("th", { text: (c.label || c.key) + (c.direction === "min" ? " ↓" : " ↑") })));
    tr.appendChild(h("th")); thead.appendChild(tr);
  }
  function renderOptions() {
    renderOptionHeader();
    const tb = $("nm-options-table").querySelector("tbody"); tb.replaceChildren();
    optState.forEach((o, oi) => {
      const tr = h("tr");
      tr.appendChild(h("td", null, h("input", { type: "text", value: o.name, "aria-label": "Option name", oninput: (e) => { o.name = e.target.value; } })));
      critState.forEach(c => tr.appendChild(h("td", null, h("input", { type: "number", step: "0.5", value: o.vals[c.key] ?? 0, "aria-label": (c.label || c.key) + " for " + o.name, oninput: (e) => { o.vals[c.key] = num(e.target.value, 0); } }))));
      tr.appendChild(h("td", null, h("button", { type: "button", class: "nm-del", text: "×", title: "Remove option", onclick: () => { if (optState.length > 1) { optState.splice(oi, 1); renderOptions(); } } })));
      tb.appendChild(tr);
    });
  }
  $("nm-add-crit").addEventListener("click", () => { const n = critState.length + 1; critState.push({ key: "c" + n, label: "Criterion " + n, weight: 10, direction: "max" }); renderCriteria(); renderOptions(); });
  $("nm-reset-crit").addEventListener("click", () => { critState = JSON.parse(JSON.stringify(DEFAULT_CRITERIA)); optState = JSON.parse(JSON.stringify(DEFAULT_OPTIONS)); renderCriteria(); renderOptions(); setMsg($("nm-tradeoff-msg"), "Defaults restored."); });
  $("nm-add-opt").addEventListener("click", () => { const o = { name: "New option", vals: {} }; critState.forEach(c => o.vals[c.key] = 5); optState.push(o); renderOptions(); });
  renderCriteria(); renderOptions();

  $("nm-tradeoff-solve").addEventListener("click", async () => {
    const btn = $("nm-tradeoff-solve"); btn.disabled = true; setMsg($("nm-tradeoff-msg"), "Comparing…"); $("nm-tradeoff-result").hidden = true;
    try {
      const j = await postJson({ mode: "tradeoff", criteria: critState.map(c => ({ key: c.key, label: c.label, weight: num(c.weight, 1), direction: c.direction })), options: optState.map(o => ({ name: o.name, ...o.vals })), guidance: true });
      $("nm-t-guidance").textContent = (j.guidance && j.guidance.text) || ""; $("nm-t-guidance-by").textContent = " · " + ((j.guidance && j.guidance.generatedBy) || "");
      const rank = $("nm-t-ranking"); rank.replaceChildren(); const box = h("div", { class: "nm-rank" });
      (j.ranking || []).forEach(r => { const row = h("div", { class: "nm-rank-row" + (r.rank === 1 ? " top" : "") }); row.appendChild(h("span", { class: "pos", text: "#" + r.rank })); const mid = h("div"); mid.appendChild(h("div", { class: "name", text: r.name })); mid.appendChild(h("div", { class: "meta", text: "weighted sum " + r.rawWeightedSum })); const bar = h("div", { class: "nm-bar" }); const f = h("i"); f.style.width = Math.max(2, Math.min(100, r.index)) + "%"; bar.appendChild(f); mid.appendChild(bar); row.appendChild(mid); row.appendChild(h("span", { class: "sc", text: Number(r.index).toFixed(1) })); box.appendChild(row); });
      rank.appendChild(box); if (j.whenRunnerUpWins) rank.appendChild(h("p", { class: "nm-note", text: j.whenRunnerUpWins }));
      const tbl = $("nm-t-table"); tbl.replaceChildren(); tbl.appendChild(h("div", { class: "nm-sub", text: "Normalised criteria values (1 = best on that criterion)" }));
      const scroll = h("div", { class: "tbl-scroll" }); const t = h("table", { class: "nm-table" }); const th = h("tr"); th.appendChild(h("th", { text: "Option" })); (j.criteria || []).forEach(c => { const key = critState.find(x => x.key === c.key); th.appendChild(h("th", { text: (key ? key.label : c.key) + " · w " + c.weight + (c.direction === "min" ? " ↓" : " ↑") })); }); t.appendChild(h("thead", null, th)); const tb = h("tbody");
      (j.table || []).forEach(row => { const tr = h("tr"); tr.appendChild(h("td", { text: row.name })); (j.criteria || []).forEach(c => tr.appendChild(h("td", { text: (row.normalized && row.normalized[c.key] != null ? row.normalized[c.key] : "–") + " → " + (row.weighted && row.weighted[c.key] != null ? row.weighted[c.key] : "–") }))); tb.appendChild(tr); }); t.appendChild(tb); scroll.appendChild(t); tbl.appendChild(scroll);
      const sens = $("nm-t-sens"); sens.replaceChildren(); sens.appendChild(h("div", { class: "nm-sub", text: "Sensitivity — top option when each weight is increased 25%" }));
      const chips = h("div", { class: "nm-chips" }); (j.sensitivity || []).forEach(s => chips.appendChild(h("span", { class: "nm-chip", text: s.criterion + " ↑ → " + s.topOptionWhenPlus25 }))); sens.appendChild(chips);
      $("nm-t-steps").textContent = JSON.stringify({ steps: j.steps, assumptions: j.assumptions }, null, 2);
      $("nm-tradeoff-result").hidden = false; setMsg($("nm-tradeoff-msg"), "Compared — winner, table and sensitivity below.", "ok");
    } catch (e) { setMsg($("nm-tradeoff-msg"), "Error: " + (e && e.message ? e.message : e), "err"); }
    finally { btn.disabled = false; }
  });

  /* ================= ROI ================= */
  $("nm-roi-solve").addEventListener("click", async () => {
    const btn = $("nm-roi-solve"); btn.disabled = true; setMsg($("nm-roi-msg"), "Calculating…"); $("nm-roi-result").hidden = true;
    try {
      const j = await postJson({ mode: "roi", sessions: num($("roi-sessions").value, 0), liftPct: num($("roi-lift").value, 0), conversionPct: num($("roi-conv").value, 0), avgValue: num($("roi-value").value, 0), currency: ($("roi-currency").value || "ZAR").slice(0, 6), hours: num($("roi-hours").value, 0), hourlyRate: num($("roi-rate").value, 0), toolsCost: num($("roi-tools").value, 0), guidance: true });
      const o = j.outputs || {}; const cur = j.currency || "ZAR";
      $("roi-out-value").textContent = fmt(o.extraMonthlyValue, 0); $("roi-out-cur").textContent = cur + " / month · " + fmt(o.extraLeads, 2) + " extra leads";
      $("roi-out-cost").textContent = fmt(o.cost, 0); $("roi-out-net").textContent = fmt(o.netMonthly, 0); $("roi-out-roi").textContent = o.roiPct == null ? "ROI n/a" : "ROI " + fmt(o.roiPct, 1) + "%" + (o.paybackDays != null ? " · payback ≈ " + fmt(o.paybackDays, 1) + " days" : "");
      $("nm-r-guidance").textContent = (j.guidance && j.guidance.text) || ""; $("nm-r-guidance-by").textContent = " · " + ((j.guidance && j.guidance.generatedBy) || "");
      const st = $("nm-r-steps"); st.replaceChildren(); (j.steps || []).forEach(s => st.appendChild(h("li", { text: s })));
      const as = $("nm-r-assumptions"); as.replaceChildren(); (j.assumptions || []).forEach(a => as.appendChild(h("li", { text: a })));
      const ex = j.extra || {}; const eb = $("roi-extra"); eb.replaceChildren();
      eb.appendChild(h("span", { class: "nm-chip", text: "Breakeven lift: " + (ex.breakevenLiftPct == null ? "n/a" : fmt(ex.breakevenLiftPct, 2) + "%") }));
      eb.appendChild(h("span", { class: "nm-chip", text: "Leads to break even: " + (ex.leadsToBreakEven == null ? "n/a" : fmt(ex.leadsToBreakEven, 2) + "/month") }));
      const ec = $("roi-extra-chips"); ec.replaceChildren(); (ex.sensitivity || []).forEach(s => ec.appendChild(h("span", { class: "nm-chip", text: s.scenario + ": net " + fmt(s.netMonthly, 0) + (s.roiPct == null ? "" : " (" + fmt(s.roiPct, 1) + "% ROI)") })));
      $("nm-roi-result").hidden = false; setMsg($("nm-roi-msg"), "Calculated.", "ok");
    } catch (e) { setMsg($("nm-roi-msg"), "Error: " + (e && e.message ? e.message : e), "err"); }
    finally { btn.disabled = false; }
  });
})();
