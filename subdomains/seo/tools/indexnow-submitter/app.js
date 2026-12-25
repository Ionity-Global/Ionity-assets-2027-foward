/* Free IndexNow Submitter — sends the user's own URLs through the SEOPilot edge proxy (/api/indexnow). */
(function () {
  const $ = (id) => document.getElementById(id);
  const API_BASE = (location.hostname === "seo.ionity.co.za" || location.hostname === "www.seo.ionity.co.za") ? "" : "https://seo.ionity.co.za";
  const form = $("in-form"), msg = $("in-msg"), btn = $("in-btn"), result = $("in-result");
  let lastHost = "";

  function setMsg(text, kind) { msg.textContent = text || ""; msg.className = "tool-msg" + (kind ? " " + kind : ""); }
  function normHost(raw) {
    let s = String(raw || "").trim().toLowerCase();
    s = s.replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
    return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(s) ? s : null;
  }
  function updateKeyloc() {
    const host = normHost($("in-host").value), key = $("in-key").value.trim();
    if (host && key) $("in-keyloc").placeholder = `https://${host}/${key}.txt`;
  }
  $("in-host").addEventListener("input", updateKeyloc);
  $("in-key").addEventListener("input", updateKeyloc);

  $("in-fill").addEventListener("click", () => {
    const host = normHost($("in-host").value) || "yourbusiness.co.za";
    if (!$("in-host").value) $("in-host").value = host;
    if (!$("in-urls").value) $("in-urls").value = `https://${host}/\nhttps://${host}/services/`;
    updateKeyloc();
    setMsg("Example URLs filled in — add your real IndexNow key and press Submit.");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const host = normHost($("in-host").value);
    const key = $("in-key").value.trim();
    if (!host) { setMsg("Enter a valid domain, e.g. yourbusiness.co.za", "err"); return; }
    if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) { setMsg("IndexNow key must be 8–128 letters, numbers or dashes.", "err"); return; }

    const lines = $("in-urls").value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const urls = [], skipped = [];
    for (const line of lines) {
      try {
        const u = new URL(line);
        if (u.protocol !== "https:" || u.hostname.replace(/^www\./, "") !== host) { skipped.push(line); continue; }
        urls.push(u.href);
      } catch { skipped.push(line); }
    }
    const unique = [...new Set(urls)];
    if (!unique.length) { setMsg("Add at least one https URL on " + host + ".", "err"); return; }
    if (unique.length > 500) { setMsg("Maximum 500 URLs per submission — split into batches.", "err"); return; }

    const keyLocation = $("in-keyloc").value.trim() || `https://${host}/${key}.txt`;
    if (!/^https:\/\//i.test(keyLocation)) { setMsg("keyLocation must start with https://", "err"); return; }

    btn.disabled = true;
    setMsg(`Submitting ${unique.length} URL(s) for ${host}…`);
    result.hidden = true;
    try {
      const res = await fetch(API_BASE + "/api/indexnow", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ host, key, keyLocation, urlList: unique })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false || data.error) throw new Error(data.error || ("IndexNow request failed (HTTP " + res.status + ")"));
      renderResult(data, unique.length, skipped.length);
      setMsg(data.syndicatedAcrossNetwork ? "Accepted — IndexNow network notified." : (data.note || "Submitted — check engine statuses below."), data.syndicatedAcrossNetwork ? "ok" : "");
      lastHost = host;
    } catch (err) {
      setMsg("Could not submit: " + (err && err.message ? err.message : "unknown error"), "err");
    } finally { btn.disabled = false; }
  });

  function renderResult(data, count, skipped) {
    $("in-summary").textContent = `${count} URL(s) submitted for ${data.host || ""}` + (skipped ? ` · ${skipped.length} line(s) skipped (not https or wrong domain)` : "");
    const ul = $("in-engines"); ul.replaceChildren();
    const keyOk = data.keyVerified !== false;
    const keyLi = document.createElement("li"); keyLi.className = keyOk ? "ok" : "no";
    const mk = document.createElement("span"); mk.className = "mk"; mk.textContent = keyOk ? "✓" : "✗";
    const body = document.createElement("div");
    const b = document.createElement("b"); b.textContent = keyOk ? "Key file verified at keyLocation" : "Key file NOT verified — publish it at " + (data.keyLocation || "your keyLocation");
    body.appendChild(b); keyLi.append(mk, body); ul.appendChild(keyLi);
    const results = Array.isArray(data.results) ? data.results : [];
    for (const r of results) {
      const li = document.createElement("li"); li.className = r.accepted ? "ok" : "no";
      const m = document.createElement("span"); m.className = "mk"; m.textContent = r.accepted ? "✓" : "✗";
      const d = document.createElement("div");
      const bb = document.createElement("b"); bb.textContent = `${r.engine || "Engine"} — HTTP ${r.status || 0}${r.accepted ? " accepted" : ""}`;
      const sm = document.createElement("small"); sm.textContent = r.error ? r.error : "";
      if (r.error) d.append(bb, sm); else d.appendChild(bb);
      li.append(m, d); ul.appendChild(li);
    }
    if (!results.length) {
      const li = document.createElement("li"); li.className = data.syndicatedAcrossNetwork ? "ok" : "warn";
      const m = document.createElement("span"); m.className = "mk"; m.textContent = data.syndicatedAcrossNetwork ? "✓" : "!";
      const b = document.createElement("b"); b.textContent = data.note || "Submitted.";
      li.append(m, b); ul.appendChild(li);
    }
    $("in-note").textContent = "IndexNow notifies Bing, ChatGPT Search, Copilot, DuckDuckGo, Yandex, Seznam and Naver. Google is not an IndexNow participant — use Search Console for Google.";
    result.hidden = false;
  }
})();
