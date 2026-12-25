/* Google Search Console Setup Assistant — page controller (uses /assets/gsc-helper.js + /api/gsc/check) */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const form = $("gsc-form"), input = $("gsc-url"), btn = $("gsc-btn"), msg = $("gsc-msg"), result = $("gsc-result"), report = $("gsc-report");
  function setMsg(t, k) { if (!msg) return; msg.textContent = t || ""; msg.className = "tool-msg" + (k ? " " + k : ""); }

  async function run(raw) {
    const url = String(raw || "").trim();
    if (!url) { setMsg("Enter a website URL or domain, e.g. https://yourbusiness.co.za", "err"); input.focus(); return; }
    btn.disabled = true; setMsg("Checking DNS, robots.txt, sitemap.xml and homepage…");
    try {
      const d = await window.SEOGscHelper.check(url);
      window.SEOGscHelper.render(report, d);
      result.hidden = false;
      setMsg(d.ready ? "Verified signals found — see the remaining steps." : "Checked " + d.host + " — follow the steps below.", d.ready ? "ok" : "");
      if (result.scrollIntoView) result.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (e) {
      setMsg("Check failed: " + (e && e.message ? e.message : e), "err");
    } finally { btn.disabled = false; }
  }

  if (form) form.addEventListener("submit", (ev) => { ev.preventDefault(); run(input.value); });
  if ($("gsc-demo")) $("gsc-demo").addEventListener("click", () => { input.value = "https://ionity.co.za/"; run(input.value); });

  // Prefill from ?url= / ?domain= (e.g. linked from the presence launchpad)
  try {
    const q = new URLSearchParams(location.search);
    const pre = q.get("url") || q.get("domain");
    if (pre) { input.value = pre; run(pre); }
  } catch (e) {}
})();
