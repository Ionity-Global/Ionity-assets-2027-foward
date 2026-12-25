/* Free AEO Score Checker — calls the SEOPilot edge auditor (/api/audit) and renders the public result. No data is stored. */
(function () {
  const $ = (id) => document.getElementById(id);
  const API_BASE = (location.hostname === "seo.ionity.co.za" || location.hostname === "www.seo.ionity.co.za") ? "" : "https://seo.ionity.co.za";
  const form = $("chk-form"), msg = $("chk-msg"), btn = $("chk-btn"), wrap = $("chk-result");
  const DISCOVERY = [
    ["robotsTxt", "robots.txt"], ["sitemapXml", "sitemap.xml"], ["llmsTxt", "llms.txt"], ["llmsFullTxt", "llms-full.txt"],
    ["a2aAgentCard", "agent-card.json"], ["ardJson", "ard.json"], ["didJson", "did.json"], ["securityTxt", "security.txt"], ["humansTxt", "humans.txt"]
  ];
  function setMsg(t, k) { msg.textContent = t || ""; msg.className = "tool-msg" + (k ? " " + k : ""); }
  function normUrl(raw) {
    let s = String(raw || "").trim(); if (!s) return null;
    if (!/^https?:\/\//i.test(s)) s = "https://" + s;
    try { const u = new URL(s); if ((u.protocol !== "https:" && u.protocol !== "http:") || !u.hostname.includes(".")) return null; return u.href; } catch { return null; }
  }
  function li(cls, mark, title, note) {
    const el = document.createElement("li"); el.className = cls;
    const mk = document.createElement("span"); mk.className = "mk"; mk.textContent = mark;
    const d = document.createElement("div");
    const b = document.createElement("b"); b.textContent = title; d.appendChild(b);
    if (note) { const sm = document.createElement("small"); sm.textContent = note; d.appendChild(sm); }
    el.append(mk, d); return el;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = normUrl($("chk-url").value);
    if (!url) { setMsg("Enter a valid public website URL, e.g. https://yourbusiness.co.za", "err"); return; }
    btn.disabled = true; wrap.hidden = true;
    setMsg("Scanning " + url + " … this can take up to 30 seconds.");
    try {
      const res = await fetch(API_BASE + "/api/audit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ targetUrl: url }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false || data.error) throw new Error(data.error || ("Audit failed (HTTP " + res.status + ")"));
      render(data); setMsg("Scan complete for " + (data.base || url) + ".", "ok");
    } catch (err) { setMsg("Scan failed: " + (err && err.message ? err.message : "unknown error"), "err"); }
    finally { btn.disabled = false; }
  });

  function render(data) {
    $("c-geo").textContent = Number(data.geoScore) || 0;
    $("c-popia").textContent = Number(data.popiaScore) || 0;
    const disc = data.discovery || {};
    $("c-files").textContent = DISCOVERY.filter(([k]) => disc[k]).length;

    const chips = $("c-chips"); chips.replaceChildren();
    for (const [k, label] of DISCOVERY) {
      const s = document.createElement("span"); s.className = "chip " + (disc[k] ? "ok" : "no");
      s.textContent = label + (disc[k] ? " ✓" : " ✗"); chips.appendChild(s);
    }

    const geo = $("c-geochecks"); geo.replaceChildren();
    for (const c of Array.isArray(data.geoChecks) ? data.geoChecks : []) {
      const pts = Number(c.pts) || 0, max = Number(c.max) || 0, ratio = max ? pts / max : 0;
      const cls = ratio >= 0.8 ? "ok" : (pts > 0 ? "warn" : "no");
      geo.appendChild(li(cls, ratio >= 0.8 ? "✓" : (pts > 0 ? "!" : "✗"), (c.name || "check") + " — " + pts + "/" + max, c.note || ""));
    }
    const pop = $("c-popiachecks"); pop.replaceChildren();
    for (const c of Array.isArray(data.popiaChecks) ? data.popiaChecks : []) {
      pop.appendChild(li(c.ok ? "ok" : "no", c.ok ? "✓" : "✗", c.name || "check", ""));
    }
    wrap.hidden = false;
  }
})();
