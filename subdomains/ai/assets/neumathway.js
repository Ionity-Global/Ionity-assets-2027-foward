/* Ionity Global · Neumathway — static neuro-symbolic advisor (v1.0.0, 25 Dec 2026)
 * ---------------------------------------------------------------------------------------
 * Symbolic layer: deterministic production rules over workspace state (GEO gap, Search
 * Console connection, directory coverage, generated files, indexing key).
 * Neural layer: a frozen graph-attention-style scorer — each tool has a fixed attention
 * vector over 6 context features; the attention is normalised with softmax and scored with
 * a logistic link. No network calls, no model download, sub-millisecond, fully client-side.
 * Personalisation: cookie / localStorage read only when explicit consent is present.
 * No browsing history, no fingerprinting, no third-party transmission.
 * ---------------------------------------------------------------------------------------
 * Policy 986 AED · Licence AED 900 · (c) 2018-2026 Antwerp Designs | Ionity Global (Pty) Ltd
 */
(function () {
  "use strict";
  var VERSION = "1.0.0";
  var FEATURES = ["scanGap", "gscGap", "dirGap", "indexGap", "contentGap", "prefBias"];
  // Fixed attention-affinity matrix: rows = tools, cols = FEATURES (0..1 affinity).
  var TOOLS = [
    { go: "autopilot", label: "Run 8-Stage Autopilot", reason: "Run the full audit and fix pass to get a baseline.",
      W: [0.95, 0.30, 0.25, 0.45, 0.55, 0.25], b: 0.55, rule: function (c) { return c.scanGap > 0.8 ? 0.55 : 0; } },
    { go: "telemetry", label: "Connect Search Console & GA4", reason: "See the real queries and AI referrals behind your site.",
      W: [0.25, 0.98, 0.20, 0.25, 0.45, 0.30], b: 0.55, rule: function (c) { return c.gscGap > 0.9 ? 0.5 : 0; } },
    { go: "directories", label: "Open the 60-Directory Desk", reason: "Build consistent citations and ready-to-paste profiles.",
      W: [0.20, 0.20, 0.95, 0.20, 0.35, 0.25], b: 0.45, rule: function (c) { return c.dirGap > 0.75 ? 0.42 : 0; } },
    { go: "indexing", label: "Open Indexing & Watchdog", reason: "Submit URLs and watch indexing health automatically.",
      W: [0.25, 0.30, 0.25, 0.95, 0.35, 0.25], b: 0.4, rule: function (c) { return c.indexGap > 0.7 ? 0.38 : 0; } },
    { go: "injector", label: "Open Competitor Injector", reason: "Close metadata gaps against the pages ranking above you.",
      W: [0.25, 0.30, 0.20, 0.30, 0.80, 0.25], b: 0.35, rule: function (c) { return c.contentGap > 0.55 ? 0.22 : 0; } },
    { go: "additive", label: "Open Files & CI", reason: "Generate the additive AEO files and push them through CI.",
      W: [0.20, 0.20, 0.15, 0.45, 0.70, 0.20], b: 0.3, rule: function (c) { return c.filesGap > 0.7 ? 0.3 : 0; } },
    { go: "connectors", label: "Open Connections", reason: "Connect GitHub, WordPress, Wix or Google in one place.",
      W: [0.15, 0.35, 0.15, 0.20, 0.25, 0.20], b: 0.25, rule: function (c) { return c.connGap > 0.8 ? 0.35 : 0; } },
    { go: "copilot", label: "Ask AEDi", reason: "Ask for a plan or draft grounded in your site data.",
      W: [0.35, 0.35, 0.30, 0.30, 0.40, 0.55], b: 0.22, rule: function (c) { return c.prefBias > 0.8 ? 0.32 : 0; } }
  ];

  function clamp01(v) { v = Number(v); if (!isFinite(v)) return 0; return v < 0 ? 0 : v > 1 ? 1 : v; }
  function sigmoid(z) { return 1 / (1 + Math.exp(-z)); }

  function hasConsent() {
    try {
      var c = document.cookie || "";
      if (/(?:^|;\s*)(?:sp_consent|cookie_consent|ionity_consent)=([^;]+)/i.test(c)) {
        var m = c.match(/(?:^|;\s*)(?:sp_consent|cookie_consent|ionity_consent)=([^;]+)/i);
        var v = decodeURIComponent(m[1] || "").toLowerCase();
        if (/(1|true|all|accepted|essential\+analytics)/.test(v)) return true;
      }
      var ls = localStorage.getItem("sp_consent") || localStorage.getItem("cookie_consent") || "";
      return /^(1|true|all|accepted)$/i.test(String(ls).trim());
    } catch (e) { return false; }
  }
  function lastTool() { try { return localStorage.getItem("sp_nm_last") || ""; } catch (e) { return ""; } }
  function record(go) { if (!hasConsent()) return; try { localStorage.setItem("sp_nm_last", String(go || "")); } catch (e) {} }

  function features(ctx) {
    var site = ctx.site || {}; var st = ctx.state || {}; var doneDirs = Number(ctx.doneDirs) || 0;
    var geo = Number(site.geoScore) || 0;
    var connected = Boolean(st.googleAccessToken || st.gscSummary);
    var generated = Array.isArray(st.generatedFiles) ? st.generatedFiles.length : 0;
    var last = ctx.consent ? lastTool() : "";
    return {
      scanGap: geo <= 0 ? 1 : geo < 70 ? 0.75 : clamp01((100 - geo) / 120),
      gscGap: connected ? 0.12 : 1,
      dirGap: clamp01(1 - doneDirs / 5),
      indexGap: clamp01(1 - (Array.isArray(st.runs) ? st.runs.length : 0) / 4) * 0.7 + (site.indexNowKey ? 0.1 : 0.25),
      contentGap: geo >= 100 ? 0.35 : 0.62,
      filesGap: generated > 0 ? 0.15 : 0.85,
      connGap: (site.connectorType && site.connectorType !== "manual") ? 0.15 : 0.85,
      prefBias: last && ctx.lastHint && last === ctx.lastHint ? 1 : (last ? 0.55 : 0),
      consent: Boolean(ctx.consent),
      lastTool: last
    };
  }

  function softmax(arr) {
    var m = Math.max.apply(null, arr); var ex = arr.map(function (v) { return Math.exp(v - m); });
    var s = ex.reduce(function (a, b) { return a + b; }, 0) || 1; return ex.map(function (v) { return v / s; });
  }

  /** Compute tool ranking. Returns { version, features, top, ranked[] }. */
  function recommend(ctx) {
    ctx = ctx || {};
    var f = features(ctx);
    var x = FEATURES.map(function (k) { return k === "prefBias" ? f.prefBias : clamp01(f[k]); });
    var ranked = TOOLS.map(function (t) {
      // frozen attention: softmax over (affinity * feature) then logistic score
      var att = softmax(t.W.map(function (w, i) { return w * (0.25 + x[i]); }));
      var z = t.b;
      for (var i = 0; i < x.length; i++) z += 2.05 * t.W[i] * x[i] * att[i] + 0.65 * t.W[i] * x[i];
      var rule = clamp01(t.rule(f) || 0);
      var score = clamp01(sigmoid(z) * 0.78 + rule * 0.35 + 0.0001);
      return { go: t.go, label: t.label, reason: t.reason, score: Math.round(score * 1000) / 10, symbolic: rule > 0, attention: att.map(function (a) { return Math.round(a * 100) / 100; }) };
    }).sort(function (a, b) { return b.score - a.score; });
    return { version: VERSION, features: f, top: ranked[0], ranked: ranked };
  }

  function modelCard() {
    return { name: "Neumathway", version: VERSION, kind: "static neuro-symbolic advisor", symbolic: "deterministic production rules over site state", neural: "frozen graph-attention scorer (softmax attention over 6 features, logistic link)", features: FEATURES, tools: TOOLS.map(function (t) { return { go: t.go, label: t.label }; }), personalisation: "only with explicit cookie/localStorage consent", networkCalls: 0, publisher: "Ionity Global (Pty) Ltd · Policy 986 AED · Licence AED 900" };
  }

  window.Neumathway = { version: VERSION, recommend: recommend, features: features, consent: hasConsent, record: record, modelCard: modelCard };
})();
