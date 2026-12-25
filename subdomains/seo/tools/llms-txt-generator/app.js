/* Free llms.txt Generator — runs 100% in the browser (no data leaves the page). */
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $("gen-form"), out = $("gen-out"), msg = $("gen-msg");
  const btnCopy = $("gen-copy"), btnDl = $("gen-download"), btnExample = $("gen-example");
  let generated = "";

  function setMsg(text, kind) { msg.textContent = text || ""; msg.className = "tool-msg" + (kind ? " " + kind : ""); }
  function normUrl(raw) {
    let s = String(raw || "").trim();
    if (!s) return null;
    if (!/^https?:\/\//i.test(s)) s = "https://" + s;
    try { const u = new URL(s); if (u.protocol !== "https:" && u.protocol !== "http:") return null; return u.href; } catch { return null; }
  }
  function cleanInline(s) { return String(s || "").replace(/\s+/g, " ").replace(/[|]/g, "/").trim(); }

  function build() {
    const name = cleanInline($("biz-name").value);
    const url = normUrl($("biz-url").value);
    const summary = cleanInline($("biz-summary").value);
    if (!name) return { error: "Enter your business or website name." };
    if (!url) return { error: "Enter a valid website URL, e.g. https://yourbusiness.co.za" };
    if (!summary) return { error: "Enter a one-line summary of what the business does." };

    const contact = cleanInline($("biz-contact").value);
    const extra = cleanInline($("biz-extra").value);
    const host = new URL(url).host;

    const pageLines = $("biz-pages").value.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const pages = [];
    for (const line of pageLines) {
      const parts = line.split("|").map(p => p.trim());
      const u = normUrl(parts[0]);
      if (!u) continue;
      const title = cleanInline(parts[1] || "") || new URL(u).pathname.replace(/^\/|\/$/g, "").replace(/[-_]/g, " ").replace(/\b\w/g, c => c.toUpperCase()) || "Home";
      const desc = cleanInline(parts[2] || "");
      pages.push({ u, title, desc });
    }
    if (!pages.length) pages.push({ u: url, title: "Home", desc: summary });

    const lines = [];
    lines.push(`# ${name}`, "");
    lines.push(`> ${summary}`, "");
    lines.push("## Key facts", "");
    if (contact) lines.push(`- Contact: ${contact}`);
    if (extra) lines.push(`- ${extra}`);
    lines.push(`- Website: ${url}`);
    lines.push("", "## Key pages", "");
    for (const p of pages) {
      lines.push(`- [${p.title}](${p.u})${p.desc ? ": " + p.desc : ""}`);
    }
    lines.push("", "## Optional", "");
    lines.push(`- Sitemap: https://${host}/sitemap.xml`);
    lines.push(`- Full AI dossier: https://${host}/llms-full.txt`);
    lines.push("", `_Generated with the free llms.txt generator by SEOPilot (Ionity Global) — https://seo.ionity.co.za/tools/llms-txt-generator/_`, "");
    return { text: lines.join("\n") };
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const r = build();
    if (r.error) { setMsg(r.error, "err"); return; }
    generated = r.text;
    out.textContent = generated;
    out.hidden = false;
    btnCopy.disabled = false; btnDl.disabled = false;
    setMsg("llms.txt generated — copy it or download the file.", "ok");
  });

  btnCopy.addEventListener("click", async () => {
    if (!generated) return;
    try { await navigator.clipboard.writeText(generated); setMsg("Copied to clipboard.", "ok"); }
    catch { setMsg("Clipboard blocked by the browser — select the text and copy manually.", "err"); }
  });

  btnDl.addEventListener("click", () => {
    if (!generated) return;
    const blob = new Blob([generated], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "llms.txt";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setMsg("Downloaded llms.txt — upload it to your website root.", "ok");
  });

  btnExample.addEventListener("click", () => {
    $("biz-name").value = "Acme Logistics (Pty) Ltd";
    $("biz-url").value = "https://acme.co.za";
    $("biz-summary").value = "Acme Logistics is a Pretoria-based courier company delivering same-day freight across Gauteng.";
    $("biz-contact").value = "+27 12 345 6789 · hello@acme.co.za · Pretoria, Gauteng";
    $("biz-extra").value = "Serving Gauteng, North West and Mpumalanga since 2012";
    $("biz-pages").value = "https://acme.co.za/services/ | Services | Same-day courier, fleet and warehousing services\nhttps://acme.co.za/pricing/ | Pricing | Instant quote calculator and rate card\nhttps://acme.co.za/contact/ | Contact | Phone, email and depot addresses";
    setMsg("Example loaded — press Generate llms.txt.");
  });
})();
