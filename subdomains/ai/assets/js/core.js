/* ============================================================================
   IONITY · core.js — navigation, scroll choreography, reveals, the "adventure"
   Vanilla JS. No dependencies. Progressive-enhancement first.
   ========================================================================== */
(() => {
  'use strict';
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- loader out → glitch.js detects #loader.done and fires the
         randomized static-glitch burst (single source of glitch truth) ----- */
  const root = document.documentElement;
  window.addEventListener('load', () => {
    const l = $('#loader');
    if (!l) return;
    setTimeout(() => {
      l.classList.add('done');
      // CRT "tune-in": the page resolves from blocky pixels to clear once.
      if (!reduce) {
        root.classList.add('crt-boot');
        setTimeout(() => root.classList.remove('crt-boot'), 1100);
      }
    }, reduce ? 250 : 320);
  });

  /* ---- CRT scanline shimmer while scrolling (brief, faint) --------------- */
  if (!reduce) {
    let crtT = 0;
    addEventListener('scroll', () => {
      root.classList.add('crt-scroll');
      clearTimeout(crtT);
      crtT = setTimeout(() => root.classList.remove('crt-scroll'), 220);
    }, { passive: true });
  }

  /* ---- nav: scrolled state + mobile menu -------------------------------- */
  const nav = $('.nav');
  const onScroll = () => {
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 24);
    const p = $('#progressTop');
    if (p) {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      p.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
    }
  };
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger = $('#burger'), links = $('#navLinks');
  if (burger && links) {
    burger.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      burger.setAttribute('aria-expanded', open);
      document.body.classList.toggle('nav-open', open);
    });
    $$('a', links).forEach(a => a.addEventListener('click', () => {
      links.classList.remove('open'); burger.setAttribute('aria-expanded', false);
      document.body.classList.remove('nav-open');
    }));
    // tap outside the centred panel (or Esc) closes it
    document.addEventListener('click', (e) => {
      if (!links.classList.contains('open')) return;
      if (links.contains(e.target) || burger.contains(e.target)) return;
      links.classList.remove('open'); burger.setAttribute('aria-expanded', false);
      document.body.classList.remove('nav-open');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && links.classList.contains('open')) {
        links.classList.remove('open'); burger.setAttribute('aria-expanded', false);
        document.body.classList.remove('nav-open');
      }
    });
  }

  /* ---- top-nav "Explore" dropdown: click/tap toggle + Esc/outside close ---- */
  $$('.nav-dd').forEach(dd => {
    const btn = $('.nav-dd-btn', dd);
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = dd.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen);
    });
    document.addEventListener('click', (e) => {
      if (!dd.contains(e.target)) {
        dd.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        dd.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  });

  /* ---- hero ecosystem video: pause when off-screen ---------------------- */
  const heroVid = $('.sheet-video__media');
  if (heroVid && 'IntersectionObserver' in window) {
    const vio = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { heroVid.play && heroVid.play().catch(() => {}); }
        else { heroVid.pause && heroVid.pause(); }
      });
    }, { threshold: 0.1 });
    vio.observe(heroVid);
  }

  /* ---- Latest: lazy YouTube embed — autoplay (muted) on scroll-in or click - */
  const yt = $('#ytEmbed');
  if (yt) {
    const ids = (yt.dataset.yt || '').split(',').map(s => s.trim()).filter(Boolean);
    const id = ids[0];
    let loaded = false;
    const load = (auto) => {
      if (loaded || !id) return; loaded = true;
      const f = document.createElement('iframe');
      f.className = 'yt-frame'; f.title = 'Ionity video';
      f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
      f.setAttribute('allowfullscreen', '');
      const playlistParam = ids.length > 1 ? '&loop=1&playlist=' + ids.join(',') : '';
      f.src = 'https://www.youtube-nocookie.com/embed/' + id +
        '?rel=0&modestbranding=1&playsinline=1' + playlistParam + (auto ? '&autoplay=1&mute=1' : '&autoplay=1');
      yt.appendChild(f); yt.classList.add('loaded');
    };
    yt.addEventListener('click', () => load(false));   // click = with sound
    yt.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); load(false); } });
    if (!reduce && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach(e => { if (e.isIntersecting) { load(true); io.disconnect(); } });   // scroll-in = muted autoplay
      }, { threshold: 0.5 });
      io.observe(yt);
    }
  }

  /* ---- portal "Access System" opens the AEDi assistant ------------------ */
  const access = $('#portalAccess');

  /* ---- Bulletproof sticky marquee banner on scroll ---------------------- */
  const mq = document.querySelector('.marquee.marquee-sticky');
  if (mq) {
    const ph = document.createElement('div');
    ph.style.display = 'none';
    mq.parentNode.insertBefore(ph, mq);
    const navEl = document.getElementById('nav');
    const onScrollMq = () => {
      const navH = navEl ? navEl.offsetHeight : 76;
      const triggerY = ph.style.display === 'none'
        ? mq.getBoundingClientRect().top + window.scrollY - navH
        : ph.getBoundingClientRect().top + window.scrollY - navH;
      if (window.scrollY >= triggerY) {
        if (ph.style.display === 'none') {
          ph.style.height = mq.offsetHeight + 'px';
          ph.style.display = 'block';
          mq.style.position = 'fixed';
          mq.style.top = navH + 'px';
          mq.style.left = '0';
          mq.style.right = '0';
          mq.style.zIndex = '800';
        }
      } else if (ph.style.display !== 'none') {
        ph.style.display = 'none';
        mq.style.position = '';
        mq.style.top = '';
        mq.style.left = '';
        mq.style.right = '';
        mq.style.zIndex = '';
      }
    };
    window.addEventListener('scroll', onScrollMq, { passive: true });
    window.addEventListener('resize', onScrollMq, { passive: true });
    onScrollMq();
  }
  if (access) access.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();   // else this click bubbles to AEDi's outside-click handler and re-closes it
    const t = document.getElementById('aediToggle');
    if (t) t.click();
  });

  /* ---- reveal on scroll -------------------------------------------------- */
  const reveals = $$('.reveal');
  if (reveals.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      reveals.forEach(el => el.classList.add('in'));
    } else {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
      reveals.forEach(el => io.observe(el));
    }
  }

  /* ---- adventure scroll-rail (active section dot) ----------------------- */
  const acts = $$('[data-act]');
  const rail = $('#scrollRail');
  if (acts.length && rail) {
    rail.innerHTML = acts.map(a =>
      `<a href="#${a.id}" data-for="${a.id}" aria-label="${a.dataset.act}"><span>${a.dataset.act}</span></a>`
    ).join('');
    const dots = $$('a', rail);
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            dots.forEach(d => d.classList.toggle('active', d.dataset.for === e.target.id));
          }
        });
      }, { threshold: 0.5 });
      acts.forEach(a => io.observe(a));
    }
  }

  /* ---- count-up numbers -------------------------------------------------- */
  const counters = $$('[data-count]');
  if (counters.length && !reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const el = e.target, end = parseFloat(el.dataset.count), suf = el.dataset.suffix || '';
        const dec = (el.dataset.count.split('.')[1] || '').length;
        let t0 = null;
        const tick = (t) => {
          if (!t0) t0 = t;
          const p = Math.min((t - t0) / 1400, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = (end * eased).toFixed(dec) + suf;
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    counters.forEach(c => io.observe(c));
  } else { counters.forEach(c => c.textContent = c.dataset.count + (c.dataset.suffix || '')); }

  /* ---- hero parallax (pointer) ------------------------------------------ */
  const orbit = $('.orbit-field');
  if (orbit && !reduce && matchMedia('(pointer:fine)').matches) {
    addEventListener('pointermove', (e) => {
      const x = (e.clientX / innerWidth - .5), y = (e.clientY / innerHeight - .5);
      orbit.style.transform = `translate(${x * 18}px, ${y * 18}px)`;
    }, { passive: true });
  }

  /* ---- year stamp -------------------------------------------------------- */
  $$('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

  /* ---- expose tiny event bus for blips ---------------------------------- */
  window.Ionity = window.Ionity || {};
  $$('a.btn, .nav-cta .btn, .icon-btn').forEach(b => {
    b.addEventListener('mouseenter', () => window.Ionity.blip && window.Ionity.blip('hover'));
    b.addEventListener('click',      () => window.Ionity.blip && window.Ionity.blip('click'));
  });

  /* ---- PWA: register the service worker (installable + offline) ---------- */
  if ('serviceWorker' in navigator) {
    addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
  }
})();


/* ============================================================================
   Glossy 3D Mouse-Follow Engine (Ionity Enterprise SSO tactile depth)
   Applies smooth damped 3D perspective tilt + dynamic glossy specular glare
   to all cards/blocks across every page while visible in viewport.
   ========================================================================== */
(() => {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const SELECTOR = '.card, .anatomy-card, .feature, .hud, .team-card, .free-card, .browser';

  function initGlossy3D() {
    const els = Array.from(document.querySelectorAll(SELECTOR)).filter(
      (el) => !el.parentElement || !el.parentElement.closest(SELECTOR)
    );
    if (!els.length) return;

    const items = els.map((el) => {
      el.classList.add('ion-tilt-block');
      if (!el.querySelector(':scope > .ion-gloss-layer')) {
        const gloss = document.createElement('span');
        gloss.className = 'ion-gloss-layer';
        gloss.setAttribute('aria-hidden', 'true');
        el.appendChild(gloss);
      }
      const isLarge = el.classList.contains('feature') || el.classList.contains('wide');
      return {
        el,
        maxDeg: isLarge ? 3.4 : 5.6,
        rx: 0, ry: 0,
        trx: 0, try_: 0,
        gx: 50, gy: 18,
        tgx: 50, tgy: 18,
        visible: true
      };
    });

    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          const it = items.find((x) => x.el === entry.target);
          if (it) it.visible = entry.isIntersecting;
        }
      }, { rootMargin: '120px' });
      items.forEach((it) => io.observe(it.el));
    }

    let mouseX = window.innerWidth * 0.5;
    let mouseY = window.innerHeight * 0.35;
    let active = false;
    let rafId = 0;

    function step() {
      let moving = false;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;

      for (const it of items) {
        if (!it.visible) continue;
        if (it.el.classList.contains('reveal') && !it.el.classList.contains('in')) continue;
        const rect = it.el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;

        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const dx = mouseX - cx;
        const dy = mouseY - cy;
        const dist = Math.hypot(dx, dy);
        const radius = Math.max(vw, vh) * 0.72;

        if (active && dist < radius) {
          // Attenuate smoothly with distance; strongest when cursor is over or right next to block (just like SSO video)
          const inside =
            mouseX >= rect.left && mouseX <= rect.right &&
            mouseY >= rect.top && mouseY <= rect.bottom;
          const falloff = inside ? 1 : Math.pow(Math.max(0, 1 - dist / radius), 1.35) * 0.72;

          const nx = Math.max(-1.25, Math.min(1.25, dx / (rect.width * 0.6 + 140)));
          const ny = Math.max(-1.25, Math.min(1.25, dy / (rect.height * 0.6 + 140)));

          it.try_ = nx * it.maxDeg * falloff;
          it.trx = -ny * it.maxDeg * falloff;

          // Specular light position (% across card)
          it.tgx = Math.max(-15, Math.min(115, ((mouseX - rect.left) / rect.width) * 100));
          it.tgy = Math.max(-15, Math.min(115, ((mouseY - rect.top) / rect.height) * 100));
        } else {
          it.trx = 0;
          it.try_ = 0;
          it.tgx = 50;
          it.tgy = 18;
        }

        it.rx += (it.trx - it.rx) * 0.09;
        it.ry += (it.try_ - it.ry) * 0.09;
        it.gx += (it.tgx - it.gx) * 0.11;
        it.gy += (it.tgy - it.gy) * 0.11;

        if (
          Math.abs(it.trx - it.rx) > 0.015 ||
          Math.abs(it.try_ - it.ry) > 0.015 ||
          Math.abs(it.tgx - it.gx) > 0.15 ||
          Math.abs(it.tgy - it.gy) > 0.15
        ) {
          moving = true;
        }

        it.el.style.transform = `perspective(1100px) rotateX(${it.rx.toFixed(2)}deg) rotateY(${it.ry.toFixed(2)}deg)`;
        it.el.style.setProperty('--gx', `${it.gx.toFixed(1)}%`);
        it.el.style.setProperty('--gy', `${it.gy.toFixed(1)}%`);
      }

      if (moving) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = 0;
      }
    }

    function kick() {
      if (!rafId) rafId = requestAnimationFrame(step);
    }

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      active = true;
      kick();
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      active = false;
      kick();
    }, { passive: true });

    window.addEventListener('scroll', kick, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGlossy3D);
  } else {
    initGlossy3D();
  }
})();
