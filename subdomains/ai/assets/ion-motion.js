/* Ionity Global · SEOPilot motion layer (Dec 2026)
 * Mouse-follow 3D depth, card tilt + cursor-tracked gloss, and headline glare.
 * Desktop pointer-fine only; respects prefers-reduced-motion; no layout thrash (rAF); no dependencies.
 */
(function () {
  "use strict";
  if (window.__ionMotionLoaded) return;
  window.__ionMotionLoaded = true;
  const fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduce) return;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const tiltBound = new WeakSet();
  const depthBound = new WeakSet();
  let raf = 0, lastEvent = null;

  function ensureGloss(el) {
    if (el.querySelector(":scope > .ion-gloss")) return;
    const g = document.createElement("span");
    g.className = "ion-gloss";
    g.setAttribute("aria-hidden", "true");
    el.appendChild(g);
  }

  function bindTilt(el) {
    if (tiltBound.has(el)) return;
    tiltBound.add(el);
    ensureGloss(el);
    el.addEventListener("pointerenter", () => el.classList.add("is-tilting"));
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = clamp((e.clientX - r.left) / r.width, 0, 1);
      const py = clamp((e.clientY - r.top) / r.height, 0, 1);
      el.style.setProperty("--rx", ((0.5 - py) * 7).toFixed(2) + "deg");
      el.style.setProperty("--ry", ((px - 0.5) * 9).toFixed(2) + "deg");
      el.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
      el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
    });
    const leave = () => {
      el.classList.remove("is-tilting");
      el.style.removeProperty("--rx"); el.style.removeProperty("--ry");
      el.style.removeProperty("--gx"); el.style.removeProperty("--gy");
    };
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointercancel", leave);
  }

  function bindDepth(el) {
    if (depthBound.has(el)) return;
    depthBound.add(el);
    el.addEventListener("pointerenter", () => el.classList.add("is-depth"));
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = clamp((e.clientX - r.left) / r.width, 0, 1);
      const py = clamp((e.clientY - r.top) / r.height, 0, 1);
      el.style.setProperty("--drx", ((0.5 - py) * 3.4).toFixed(2) + "deg");
      el.style.setProperty("--dry", ((px - 0.5) * 4.2).toFixed(2) + "deg");
      el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      el.querySelectorAll(".gate-title, .sp-home-hello").forEach((h) => {
        const hr = h.getBoundingClientRect(); if (!hr.width) return;
        h.style.setProperty("--mx", (clamp((e.clientX - hr.left) / hr.width, 0, 1) * 100).toFixed(1) + "%");
        h.style.setProperty("--my", (clamp((e.clientY - hr.top) / hr.height, 0, 1) * 100).toFixed(1) + "%");
      });
    });
    const leave = () => {
      el.classList.remove("is-depth");
      ["--drx", "--dry", "--mx", "--my"].forEach((k) => el.style.removeProperty(k));
      el.querySelectorAll(".gate-title, .sp-home-hello").forEach((h) => { h.style.removeProperty("--mx"); h.style.removeProperty("--my"); });
    };
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointercancel", leave);
  }

  function bind(root) {
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll("[data-tilt], .sp-strip-card, .sp-home-card").forEach(bindTilt);
    scope.querySelectorAll(".gate-center, .sp-home-top").forEach(bindDepth);
  }

  function refresh() { bind(document); }

  // Track pointer position on hero headlines even before the pointer enters the container (mouse-follow glare on load).
  document.addEventListener("pointermove", (e) => {
    lastEvent = e;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const ev = lastEvent; if (!ev) return;
      document.querySelectorAll(".gate-title, .sp-home-hello").forEach((h) => {
        const r = h.getBoundingClientRect(); if (!r.width || !r.height) return;
        if (ev.clientY < r.top - 160 || ev.clientY > r.bottom + 160) return;
        h.style.setProperty("--mx", (clamp((ev.clientX - r.left) / r.width, 0, 1) * 100).toFixed(1) + "%");
        h.style.setProperty("--my", (clamp((ev.clientY - r.top) / r.height, 0, 1) * 100).toFixed(1) + "%");
      });
    });
  }, { passive: true });

  const start = () => {
    bind(document);
    try {
      const mo = new MutationObserver((muts) => {
        for (const m of muts) if (m.addedNodes && m.addedNodes.length) { bind(document); break; }
      });
      mo.observe(document.body || document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.IonMotion = { refresh, bind };
})();
