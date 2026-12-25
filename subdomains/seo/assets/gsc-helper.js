/* SEOPilot — Google Search Console Setup Assistant shared client (Dec 2026)
 * Used by /tools/search-console-helper/ and /presence/ (Search Console step).
 * Calls POST /api/gsc/check (no API key) and renders the readiness report + plan.
 */
(function () {
  "use strict";
  const CUSTOM = location.hostname === "seo.ionity.co.za" || location.hostname === "www.seo.ionity.co.za";
  const API = (CUSTOM ? "" : "https://seo.ionity.co.za") + "/api/gsc/check";

  async function check(url) {
    const res = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.ok) throw new Error(j.error || ("HTTP " + res.status));
    return j;
  }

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

  async function copyText(text, btn, restore) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      try { const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); ta.remove(); } catch (e2) { ok = false; }
    }
    if (ok && btn) { const old = btn.textContent; btn.classList.add("gsc-copied"); btn.textContent = "Copied"; setTimeout(() => { btn.classList.remove("gsc-copied"); btn.textContent = restore || old; }, 1300); }
    return ok;
  }

  const BADGE = { ok: "OK", warn: "FIX", todo: "ACTION", info: "INFO" };
  function extLink(href, label) { return h("a", { class: "gsc-act gsc-act-primary", href, target: "_blank", rel: "noopener noreferrer external", text: label }); }

  function planText(d) {
    const s = d.summary || {}; const out = [];
    out.push("# Google Search Console setup plan — " + d.host);
    out.push("", "Checked " + new Date(d.checkedAt || Date.now()).toLocaleString("en-ZA") + " · SEOPilot with AEDi (Ionity Global) · Policy 986 AED", "");
    out.push("## Status", "");
    out.push("- Ready for verification: " + (d.ready ? "yes" : "not yet") + " (TXT verification " + (s.dnsVerificationFound ? "found" : "not found") + ", sitemap " + (s.sitemapFound ? s.sitemapUrls + " URLs" : "missing") + ", noindex " + (s.noindex ? "present" : "none") + ")");
    out.push("- DNS provider: " + (s.provider || "unknown") + (s.isCloudflare ? " (Cloudflare)" : ""));
    out.push("- Sitemap: " + (d.links && d.links.sitemapUrl ? d.links.sitemapUrl : "—"));
    out.push("", "## Steps", "");
    (d.checks || []).forEach((c, i) => out.push((i + 1) + ". [" + (BADGE[c.status] || c.status.toUpperCase()) + "] " + c.label + " — " + c.detail));
    out.push("", "## Links", "");
    if (d.links) { for (const [k, v] of Object.entries(d.links)) if (v) out.push("- " + k + ": " + v); }
    if (d.automation) { out.push("", "## Automation", ""); for (const v of Object.values(d.automation)) if (v) out.push("- " + v); }
    out.push("", "_Readiness is inferred from public DNS, HTML, robots.txt and sitemap.xml. Search Console verification and indexing decisions are made by Google._");
    return out.join("\n");
  }

  function chip(text, kind) { return h("span", { class: "gsc-chip " + (kind || ""), text }); }

  function render(container, d, opts) {
    const o = opts || {};
    if (!container) return;
    const s = d.summary || {}; const links = d.links || {};
    container.replaceChildren();
    const summary = h("div", { class: "gsc-summary" });
    summary.appendChild(chip(d.ready ? "Ready: verification + sitemap OK" : "Setup needed — follow the steps", d.ready ? "gsc-chip-ok" : "gsc-chip-warn"));
    summary.appendChild(chip("DNS: " + (s.provider || "unknown") + (s.isCloudflare && s.provider !== "Cloudflare" ? " (Cloudflare)" : ""), s.isCloudflare ? "gsc-chip-cf" : ""));
    summary.appendChild(chip("TXT verification: " + (s.dnsVerificationFound ? "found" : "not found"), s.dnsVerificationFound ? "gsc-chip-ok" : "gsc-chip-warn"));
    if (s.htmlVerificationFound) summary.appendChild(chip("HTML tag verification: found", "gsc-chip-ok"));
    summary.appendChild(chip("Sitemap: " + (s.sitemapFound ? s.sitemapUrls + " URLs" : "not found"), s.sitemapFound ? "gsc-chip-ok" : "gsc-chip-warn"));
    summary.appendChild(chip("robots.txt: " + (s.robotsFound ? (s.robotsBlocksAll ? "blocks all crawlers" : "OK") : "missing"), s.robotsFound && !s.robotsBlocksAll ? "gsc-chip-ok" : "gsc-chip-warn"));
    if (s.noindex) summary.appendChild(chip("Homepage noindex: YES", "gsc-chip-warn"));
    container.appendChild(summary);

    const msg = h("span", { class: "tool-msg", role: "status", "aria-live": "polite" });
    const bar = h("div", { class: "gsc-bar" });
    const cp = h("button", { type: "button", class: "tbtn tbtn-ghost gsc-btn", text: "Copy full plan" });
    cp.addEventListener("click", async () => { const ok = await copyText(planText(d), cp, "Copy full plan"); msg.textContent = ok ? "Plan copied." : "Clipboard blocked — select the text manually."; msg.className = "tool-msg " + (ok ? "ok" : "err"); });
    bar.appendChild(cp);
    bar.appendChild(extLink(links.searchConsole || "https://search.google.com/search-console", "Open Google Search Console ↗"));
    if (links.cloudflareAddRecord) bar.appendChild(extLink(links.cloudflareAddRecord, "Open Cloudflare DNS ↗"));
    bar.appendChild(msg);
    container.appendChild(bar);

    const steps = h("ol", { class: "gsc-steps" });
    (d.checks || []).forEach((c) => {
      const li = h("li", { class: "gsc-step gsc-" + c.status });
      li.appendChild(h("div", { class: "gsc-step-head" }, h("span", { class: "gsc-badge gsc-badge-" + c.status, text: BADGE[c.status] || c.status }), h("strong", { text: c.label })));
      li.appendChild(h("p", { class: "gsc-step-detail", text: c.detail }));
      const acts = h("div", { class: "gsc-step-actions" });
      const add = (el) => { if (el) acts.appendChild(el); };
      if (c.id === "dns_verification" && c.status !== "ok") {
        add(extLink(links.searchConsoleAdd || links.searchConsole, "Get TXT record in Search Console ↗"));
        if (links.cloudflareAddRecord) add(extLink(links.cloudflareAddRecord, "Add TXT record in Cloudflare ↗"));
      }
      if (c.id === "gsc_property" || c.id === "gsc_monitor") add(extLink(c.id === "gsc_property" ? (links.searchConsoleAdd || links.searchConsole) : links.searchConsole, "Open Google Search Console ↗"));
      if (c.id === "gsc_sitemap" && links.sitemapUrl) {
        const b = h("button", { type: "button", class: "gsc-act", text: "Copy sitemap URL" });
        b.addEventListener("click", async () => { const ok = await copyText(links.sitemapUrl, b, "Copy sitemap URL"); if (ok) msg.textContent = "Sitemap URL copied."; });
        add(b);
      }
      if (c.id === "gsc_inspect") {
        if (links.indexNowTool) add(extLink(links.indexNowTool, "Bulk-submit to IndexNow ↗"));
        (d.site && d.site.sitemap && d.site.sitemap.sampleUrls || []).slice(0, 4).forEach((u) => {
          const b = h("button", { type: "button", class: "gsc-mini", text: "Copy " + u.replace(/^https?:\/\//, "").slice(0, 46), title: u });
          b.addEventListener("click", async () => { const ok = await copyText(u, b, "Copy " + u.replace(/^https?:\/\//, "").slice(0, 46)); if (ok) msg.textContent = "URL copied."; });
          add(b);
        });
      }
      if (c.id === "gsc_automate") {
        add(extLink(links.seopilotWorkspace || "/", "Open SEOPilot — connect Search Console with Google OAuth ↗"));
      }
      if (acts.childNodes.length) li.appendChild(acts);
      steps.appendChild(li);
    });
    container.appendChild(steps);

    if (d.automation) {
      const notes = h("div", { class: "gsc-notes" });
      notes.appendChild(h("p", { class: "gsc-notes-title", text: "More automated — no API key to paste" }));
      for (const t of Object.values(d.automation)) if (t) { const p = h("p", { text: t }); notes.appendChild(p); }
      if (o.moreLinkText && o.moreHref) { const p = h("p"); p.appendChild(h("a", { href: o.moreHref, text: o.moreLinkText })); notes.appendChild(p); }
      container.appendChild(notes);
    }
    return container;
  }

  window.SEOGscHelper = { check, render, planText };
})();
