// IONITY Scraper — 3D mouse-follow tilt + specular glare (shared with the Ionity Global site feel).
// Pointer-fine only; silent on touch and prefers-reduced-motion. No layout thrash: reads rects once per frame.
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (reduce) return;

  function init() {
    var els = Array.prototype.slice.call(document.querySelectorAll(".card, .glare-title"));
    if (!els.length) return;

    var items = els.map(function (el) {
      var isTitle = el.classList.contains("glare-title");
      return { el: el, isTitle: isTitle, maxDeg: isTitle ? 5.2 : 4.6, rx: 0, ry: 0, trx: 0, tryy: 0, mx: 50, my: 15, tmx: 50, tmy: 15, visible: true };
    });

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var it = items.find(function (x) { return x.el === e.target; });
          if (it) it.visible = e.isIntersecting;
        });
      }, { rootMargin: "120px" });
      items.forEach(function (it) { io.observe(it.el); });
    }

    // Touch/coarse: keep cards static (CSS already does this); still allow subtle press glare.
    if (!fine) {
      els.forEach(function (el) {
        el.addEventListener("pointerdown", function (ev) {
          var r = el.getBoundingClientRect();
          el.style.setProperty("--mx", (((ev.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
          el.style.setProperty("--my", (((ev.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
        }, { passive: true });
      });
      return;
    }

    var mouseX = window.innerWidth * 0.5, mouseY = window.innerHeight * 0.35, active = false, raf = 0;

    function step() {
      var moving = false, vw = window.innerWidth || 1, vh = window.innerHeight || 1;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.visible) continue;
        var rect = it.el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        var cx = rect.left + rect.width * 0.5, cy = rect.top + rect.height * 0.5;
        var dx = mouseX - cx, dy = mouseY - cy, dist = Math.hypot(dx, dy), radius = Math.max(vw, vh) * 0.72;
        if (active && dist < radius) {
          var inside = mouseX >= rect.left && mouseX <= rect.right && mouseY >= rect.top && mouseY <= rect.bottom;
          var falloff = inside ? 1 : Math.pow(Math.max(0, 1 - dist / radius), 1.35) * 0.72;
          var nx = Math.max(-1.25, Math.min(1.25, dx / (rect.width * 0.6 + 140)));
          var ny = Math.max(-1.25, Math.min(1.25, dy / (rect.height * 0.6 + 140)));
          it.tryy = nx * it.maxDeg * falloff;
          it.trx = -ny * it.maxDeg * falloff;
          it.tmx = Math.max(-15, Math.min(115, ((mouseX - rect.left) / rect.width) * 100));
          it.tmy = Math.max(-15, Math.min(115, ((mouseY - rect.top) / rect.height) * 100));
        } else {
          it.trx = 0; it.tryy = 0; it.tmx = 50; it.tmy = 15;
        }
        it.rx += (it.trx - it.rx) * 0.09;
        it.ry += (it.tryy - it.ry) * 0.09;
        it.mx += (it.tmx - it.mx) * 0.11;
        it.my += (it.tmy - it.my) * 0.11;
        if (Math.abs(it.trx - it.rx) > 0.015 || Math.abs(it.tryy - it.ry) > 0.015 || Math.abs(it.tmx - it.mx) > 0.15 || Math.abs(it.tmy - it.my) > 0.15) moving = true;
        var tr = it.isTitle
          ? "perspective(900px) rotateX(" + it.rx.toFixed(2) + "deg) rotateY(" + it.ry.toFixed(2) + "deg)"
          : "perspective(1100px) rotateX(" + it.rx.toFixed(2) + "deg) rotateY(" + it.ry.toFixed(2) + "deg) translateZ(0)";
        it.el.style.transform = tr;
        it.el.style.setProperty("--mx", it.mx.toFixed(1) + "%");
        it.el.style.setProperty("--my", it.my.toFixed(1) + "%");
      }
      if (moving && active) { raf = requestAnimationFrame(step); } else { raf = 0; }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(step); }

    window.addEventListener("mousemove", function (e) { mouseX = e.clientX; mouseY = e.clientY; active = true; kick(); }, { passive: true });
    window.addEventListener("mouseleave", function () { active = false; kick(); }, { passive: true });
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick, { passive: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
