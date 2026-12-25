/* Sitemap Lastmod Updater & Validator — page controller (POST /api/sitemap/update) */
(function () {
  "use strict";
  const CUSTOM = location.hostname === "seo.ionity.co.za" || location.hostname === "www.seo.ionity.co.za";
  const API = (CUSTOM ? "" : "https://seo.ionity.co.za") + "/api/sitemap/update";
  const $ = (id) => document.getElementById(id);
  const form = $("sm-form"), input = $("sm-url"), apply = $("sm-apply"), limit = $("sm-limit"), btn = $("sm-btn"), msg = $("sm-msg"), result = $("sm-result");
  function setMsg(t, k) { if (!msg) return; msg.textContent = t || ""; msg.className = "tool-msg" + (k ? " " + k : ""); }
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) { if (v == null || v === false) continue; if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : String(v)); }
    for (const k of kids.flat()) { if (k == null || k === false) continue; e.appendChild(typeof k === "string" ? document.createTextNode(k) : k); }
    return e;
  }
  function chip(label, kind) { const c = h("span", { class: "sm-chip" + (kind ? " " + kind : "") }); const parts = String(label).split(":"); if (parts.length > 1) { c.appendChild(h("b", { text: parts[0] + ":" })); c.appendChild(document.createTextNode(parts.slice(1).join(":"))); } else c.textContent = label; return c; }
  async function copyText(text, b) { let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { try { const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); ta.remove(); } catch (e2) {} } if (ok && b) { const old = b.textContent; b.textContent = "Copied"; setTimeout(() => { b.textContent = old; }, 1300); } return ok; }
  function download(name, text) { const blob = new Blob([text], { type: "application/xml;charset=utf-8" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  let lastXml = "", lastUrl = "";

  function render(d) {
    lastXml = d.updatedXml || ""; lastUrl = d.sitemapUrl || "";
    const s = d.summary || {}; const sum = $("sm-summary"); sum.replaceChildren();
    if (d.type === "sitemapindex") {
      sum.appendChild(chip("Sitemap index", "warn")); sum.appendChild(chip("Child sitemaps: " + (d.childCount || 0)));
    } else {
      sum.appendChild(chip("Total URLs: " + s.totalUrls, "")); sum.appendChild(chip("Checked: " + s.checked, ""));
      sum.appendChild(chip("Lastmod updated: " + s.lastmodUpdated, s.lastmodUpdated > 0 ? "ok" : ""));
      if (s.missingLastmod) sum.appendChild(chip("Missing lastmod: " + s.missingLastmod, "warn"));
      if (s.futureDates) sum.appendChild(chip("Future dates: " + s.futureDates, "warn"));
      if (s.duplicateLocs) sum.appendChild(chip("Duplicate URLs: " + s.duplicateLocs, "warn"));
      if (s.wwwMixed) sum.appendChild(chip("Mixed www / non-www", "warn"));
      if (s.unreachableOrNoHeader) sum.appendChild(chip("No Last-Modified: " + s.unreachableOrNoHeader));
    }
    const acts = $("sm-actions"); acts.replaceChildren();
    if (d.type === "sitemapindex") {
      $("sm-kind").textContent = "This is a sitemap index. Pick a child sitemap to check and update:";
      (d.children || []).forEach((c) => { const b = h("button", { type: "button", class: "tbtn tbtn-ghost sm-child", text: c.replace(/^https?:\/\//, "") }); b.addEventListener("click", () => { input.value = c; run(); }); acts.appendChild(b); });
    } else {
      if (d.updatedXml) {
        const cp = h("button", { type: "button", class: "tbtn tbtn-primary", text: "Copy updated sitemap.xml" });
        cp.addEventListener("click", async () => { const ok = await copyText(d.updatedXml, cp); setMsg(ok ? "Updated sitemap copied." : "Clipboard blocked — download instead.", ok ? "ok" : "err"); });
        acts.appendChild(cp);
        const dl = h("button", { type: "button", class: "tbtn tbtn-ghost", text: "Download sitemap.xml" });
        dl.addEventListener("click", () => { let host = "site"; try { host = new URL(lastUrl).hostname.replace(/^www\./, "").replace(/[^a-z0-9.-]/g, ""); } catch (e) {} download("sitemap-" + host + "-updated.xml", d.updatedXml); setMsg("Downloaded updated sitemap.", "ok"); });
        acts.appendChild(dl);
      } else { acts.appendChild(h("span", { class: "tool-msg", text: "Validation only — tick 'Return updated sitemap' and run again to get the XML." })); }
      $("sm-kind").textContent = "";
    }
    const cw = $("sm-changes-wrap"), tb = $("sm-changes"); tb.replaceChildren();
    if (d.changed && d.changed.length) {
      cw.hidden = false; $("sm-changes-count").textContent = "(" + d.changed.length + " URL" + (d.changed.length === 1 ? "" : "s") + ")";
      d.changed.slice(0, 80).forEach((c) => {
        const tr = h("tr"); tr.appendChild(h("td", null, h("a", { href: c.url, target: "_blank", rel: "noopener noreferrer external", text: c.url })));
        tr.appendChild(h("td", null, h("span", { class: "sm-old", text: c.old || "—" })));
        tr.appendChild(h("td", null, h("span", { class: "sm-new", text: c.new })));
        tb.appendChild(tr);
      });
    } else cw.hidden = true;
    const v = $("sm-validation"); v.replaceChildren();
    if (d.type === "urlset") {
      const notes = [];
      if (s.duplicateLocs) notes.push(s.duplicateLocs + " duplicate URL(s) — remove duplicates so Google sees each URL once.");
      if (s.futureDates) notes.push(s.futureDates + " lastmod date(s) are in the future — fix them; Google distrusts future dates.");
      if (s.wwwMixed) notes.push("The sitemap mixes www and non-www hosts — pick one canonical host and redirect the other.");
      if (s.missingLastmod && !d.unverified.length) notes.push(s.missingLastmod + " URL(s) have no lastmod and no Last-Modified header was available.");
      if (!notes.length) notes.push("Validation passed: no duplicate URLs, no future dates, consistent host, valid lastmod values.");
      v.appendChild(h("p", { text: notes.join(" ") }));
    } else v.replaceChildren();
    const xw = $("sm-xml-wrap"); if (d.updatedXml) { xw.hidden = false; $("sm-xml").textContent = d.updatedXml; } else { xw.hidden = true; $("sm-xml").textContent = ""; }
    const nx = $("sm-next");
    if (d.type === "urlset") {
      nx.replaceChildren();
      nx.appendChild(document.createTextNode((d.updatedXml ? "Next: upload the downloaded sitemap.xml to your site root, " : "Next: ")));
      nx.appendChild(h("a", { href: "https://search.google.com/search-console", target: "_blank", rel: "noopener noreferrer external", text: "open Google Search Console → Sitemaps → Resubmit" }));
      nx.appendChild(document.createTextNode(" (and submit any secondary sitemap), then ping "));
      nx.appendChild(h("a", { href: "/tools/indexnow-submitter/", text: "IndexNow" }));
      nx.appendChild(document.createTextNode(" for Bing/ChatGPT Search/Copilot. For Google URL-level checks use the "));
      nx.appendChild(h("a", { href: "/tools/search-console-helper/", text: "Search Console Assistant" }));
      nx.appendChild(document.createTextNode("."));
    } else nx.replaceChildren();
    result.hidden = false;
  }

  async function run() {
    const url = String(input.value || "").trim();
    if (!url) { setMsg("Enter a sitemap URL, e.g. https://yourdomain.co.za/sitemap.xml", "err"); input.focus(); return; }
    btn.disabled = true; setMsg("Fetching sitemap and checking Last-Modified headers…");
    try {
      const res = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sitemapUrl: url, update: apply.checked === true, limit: Number(limit.value) || 150 }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) throw new Error(d.error || ("HTTP " + res.status));
      render(d);
      setMsg(d.type === "sitemapindex" ? "Sitemap index found — pick a child sitemap below." : (d.summary && d.summary.lastmodUpdated ? "Done — " + d.summary.lastmodUpdated + " lastmod date(s) refreshed." : "Done — sitemap validated."), "ok");
      if (result.scrollIntoView) result.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (e) { setMsg("Failed: " + (e && e.message ? e.message : e), "err"); }
    finally { btn.disabled = false; }
  }

  if (form) form.addEventListener("submit", (ev) => { ev.preventDefault(); run(); });
  if ($("sm-demo")) $("sm-demo").addEventListener("click", () => { input.value = "https://ionity.co.za/sitemap.xml"; run(); });
  try {
    const q = new URLSearchParams(location.search);
    const pre = q.get("sitemap") || q.get("url");
    if (pre) { input.value = pre; run(); }
    else if (q.get("domain")) { input.value = (q.get("domain").startsWith("http") ? q.get("domain") : "https://" + q.get("domain")).replace(/\/$/, "") + "/sitemap.xml"; run(); }
  } catch (e) {}
})();
