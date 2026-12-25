/* ============================================================================
   IONITY GLOBAL · backdrop-3dscan.js
   Bespoke 3D Part Metrology & Blue-Laser Point-Cloud Backdrop
   Morphs smoothly between 3 precision mechanical parts:
     1. impeller — Helical Turbine Impeller / Rotor (±0.02 mm · Blue Laser)
     2. gear     — Precision Spur Gear & Spline Hub (±0.02 mm · Structured Light)
     3. housing  — CNC Machined Flange & Ribbed Housing (±0.03 mm · Hybrid)
   Zero external dependencies · High-DPI 60fps · Reduced-motion friendly.
   ========================================================================== */
(() => {
  'use strict';

  const canvas = document.getElementById('bg3d');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = matchMedia('(max-width: 760px)').matches;
  const COUNT = isMobile ? 950 : 1850;

  let seed = 9862026;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  /* ---------- 1. Helical Turbine Impeller / Rotor ------------------------- */
  function buildImpellerCloud(n) {
    const pts = [];
    const blades = 9;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      let x = 0, y = 0, z = 0, role = 0;

      if (u < 0.40) {
        const b = Math.floor(rand() * blades);
        const r = 0.42 + rand() * 1.18;
        const h = (rand() - 0.5) * 0.72;
        const twist = h * 0.78 + r * 0.34;
        const angle = (b / blades) * Math.PI * 2 + twist + (rand() - 0.5) * 0.05;
        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        y = h * (1.0 - (r - 0.4) * 0.25);
        role = r > 1.38 ? 2 : 0;
      } else if (u < 0.60) {
        const angle = rand() * Math.PI * 2;
        const band = rand();
        const r = band < 0.7 ? 1.62 + (rand() - 0.5) * 0.05 : 1.72 + (rand() - 0.5) * 0.04;
        const h = (rand() - 0.5) * (band < 0.7 ? 0.52 : 0.14);
        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        y = band < 0.7 ? h : -0.26 + h;
        role = band < 0.7 ? 1 : 3;
      } else if (u < 0.78) {
        const angle = rand() * Math.PI * 2;
        const isInner = rand() < 0.45;
        const r = isInner ? 0.24 : 0.44 + (rand() - 0.5) * 0.03;
        const h = (rand() - 0.5) * (isInner ? 0.92 : 0.84);
        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        y = h;
        role = isInner ? 2 : 3;
      } else if (u < 0.90) {
        const hole = Math.floor(rand() * 12);
        const a0 = (hole / 12) * Math.PI * 2;
        const ba = rand() * Math.PI * 2;
        x = Math.cos(a0) * 1.48 + Math.cos(ba) * 0.065;
        z = Math.sin(a0) * 1.48 + Math.sin(ba) * 0.065;
        y = -0.28 + (rand() - 0.5) * 0.12;
        role = 2;
      } else {
        const edge = Math.floor(rand() * 12);
        const t = (rand() - 0.5) * 3.7;
        const s = 1.85, h = 0.68;
        if (edge < 4) { x = t; z = (edge % 2 ? 1 : -1) * s; y = (edge < 2 ? 1 : -1) * h; }
        else if (edge < 8) { z = t; x = (edge % 2 ? 1 : -1) * s; y = (edge < 6 ? 1 : -1) * h; }
        else { y = (rand() - 0.5) * (h * 2); x = ((edge - 8) % 2 ? 1 : -1) * s; z = ((edge - 8) < 2 ? 1 : -1) * s; }
        role = 3;
      }
      pts.push({ x: x * 1.06, y: y * 1.06, z: z * 1.06, role });
    }
    return pts;
  }

  /* ---------- 2. Precision Spur Gear & Spline Hub ------------------------- */
  function buildGearCloud(n) {
    const pts = [];
    const teeth = 20;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      let x = 0, y = 0, z = 0, role = 0;

      if (u < 0.44) {
        // Involute outer gear teeth perimeter
        const a = rand() * Math.PI * 2;
        const toothWave = Math.sin(a * teeth);
        const r = toothWave > 0.12 ? 1.72 : (toothWave < -0.15 ? 1.42 : 1.42 + (toothWave + 0.15) * 1.1);
        const h = (rand() - 0.5) * 0.42;
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
        y = h;
        role = toothWave > 0.2 ? 2 : 0;
      } else if (u < 0.64) {
        // Recessed web faces with 6 circular weight-reduction pockets
        const a = rand() * Math.PI * 2;
        const r = 0.55 + rand() * 0.84;
        let skip = false;
        for (let k = 0; k < 6; k++) {
          const ka = (k / 6) * Math.PI * 2;
          const dx = Math.cos(a) * r - Math.cos(ka) * 0.96;
          const dz = Math.sin(a) * r - Math.sin(ka) * 0.96;
          if (dx * dx + dz * dz < 0.048) { skip = true; break; }
        }
        if (skip) {
          // Put point along the pocket bore rim
          const k = Math.floor(rand() * 6);
          const ka = (k / 6) * Math.PI * 2;
          const pa = rand() * Math.PI * 2;
          x = Math.cos(ka) * 0.96 + Math.cos(pa) * 0.22;
          z = Math.sin(ka) * 0.96 + Math.sin(pa) * 0.22;
          y = (rand() - 0.5) * 0.22;
          role = 3;
        } else {
          x = Math.cos(a) * r;
          z = Math.sin(a) * r;
          y = (rand() < 0.5 ? 1 : -1) * 0.11;
          role = 1;
        }
      } else if (u < 0.84) {
        // Stepped central boss & internal spline bore
        const a = rand() * Math.PI * 2;
        const inner = rand() < 0.5;
        const spline = inner ? (Math.sin(a * 12) > 0 ? 0.28 : 0.23) : 0.52;
        const h = (rand() - 0.5) * (inner ? 0.96 : 0.84);
        x = Math.cos(a) * spline;
        z = Math.sin(a) * spline;
        y = h;
        role = inner ? 2 : 3;
      } else {
        // Precision caliper datum rings above & below gear
        const a = rand() * Math.PI * 2;
        const r = rand() < 0.65 ? 1.88 : 1.15;
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
        y = (rand() < 0.5 ? 0.56 : -0.56);
        role = 0;
      }
      pts.push({ x: x * 1.04, y: y * 1.04, z: z * 1.04, role });
    }
    return pts;
  }

  /* ---------- 3. CNC Machined Housing & Ribbed Flange Block --------------- */
  function buildHousingCloud(n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const u = i / n;
      let x = 0, y = 0, z = 0, role = 0;

      if (u < 0.34) {
        // Rectangular base mounting flange with chamfered perimeter
        const side = Math.floor(rand() * 4);
        const t = (rand() - 0.5) * 3.1;
        const h = -0.62 + rand() * 0.26;
        if (side === 0) { x = t; z = -1.12; }
        else if (side === 1) { x = t; z = 1.12; }
        else if (side === 2) { x = -1.55; z = (rand() - 0.5) * 2.24; }
        else { x = 1.55; z = (rand() - 0.5) * 2.24; }
        y = h;
        role = 1;
      } else if (u < 0.56) {
        // Twin precision cylindrical bearing bosses (offset X)
        const boss = rand() < 0.5 ? -0.68 : 0.68;
        const a = rand() * Math.PI * 2;
        const inner = rand() < 0.42;
        const r = inner ? 0.36 : 0.62;
        const h = -0.36 + rand() * (inner ? 1.12 : 1.02);
        x = boss + Math.cos(a) * r;
        z = Math.sin(a) * r;
        y = h;
        role = inner ? 2 : 0;
      } else if (u < 0.74) {
        // Structural CNC bridge ribs connecting both housings
        const rib = Math.floor(rand() * 3) - 1;
        x = (rand() - 0.5) * 1.36;
        z = rib * 0.42 + (rand() - 0.5) * 0.05;
        y = -0.34 + rand() * 0.76;
        role = 3;
      } else if (u < 0.88) {
        // 4 corner counterbored mounting holes
        const cx = (rand() < 0.5 ? -1 : 1) * 1.24;
        const cz = (rand() < 0.5 ? -1 : 1) * 0.82;
        const a = rand() * Math.PI * 2;
        const r = 0.14;
        x = cx + Math.cos(a) * r;
        z = cz + Math.sin(a) * r;
        y = -0.64 + rand() * 0.32;
        role = 2;
      } else {
        // GD&T datum inspection frame & coordinate axes
        const edge = Math.floor(rand() * 12);
        const sx = 1.78, sz = 1.32, sy = 0.86;
        if (edge < 4) { x = (rand() - 0.5) * sx * 2; z = (edge % 2 ? 1 : -1) * sz; y = (edge < 2 ? 1 : -1) * sy; }
        else if (edge < 8) { z = (rand() - 0.5) * sz * 2; x = (edge % 2 ? 1 : -1) * sx; y = (edge < 6 ? 1 : -1) * sy; }
        else { y = (rand() - 0.5) * sy * 2; x = ((edge - 8) % 2 ? 1 : -1) * sx; z = ((edge - 8) < 2 ? 1 : -1) * sz; }
        role = 3;
      }
      pts.push({ x, y, z, role });
    }
    return pts;
  }

  const MODES = ['impeller', 'gear', 'housing'];
  const META = {
    impeller: { label: 'IMPELLER / ROTOR',  tol: '±0.02 mm', sensor: 'BLUE LASER METROLOGY',    pts: '4.8M PTS' },
    gear:     { label: 'PRECISION GEAR',    tol: '±0.02 mm', sensor: 'STRUCTURED LIGHT ARRAY',  pts: '5.6M PTS' },
    housing:  { label: 'CNC PART HOUSING',  tol: '±0.03 mm', sensor: 'HYBRID BLUE LASER + CAD', pts: '6.2M PTS' },
  };

  const clouds = {
    impeller: buildImpellerCloud(COUNT),
    gear:     buildGearCloud(COUNT),
    housing:  buildHousingCloud(COUNT),
  };

  let activeMode = 'impeller';
  let fromCloud = clouds.impeller;
  let toCloud = clouds.impeller;
  let morphT = 1;
  let autoSwitchTimer = 0;
  let userPinned = false;

  const curX = new Float32Array(COUNT);
  const curY = new Float32Array(COUNT);
  const curZ = new Float32Array(COUNT);
  const curRole = new Uint8Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    curX[i] = clouds.impeller[i].x;
    curY[i] = clouds.impeller[i].y;
    curZ[i] = clouds.impeller[i].z;
    curRole[i] = clouds.impeller[i].role;
  }

  function updateHud(mode) {
    const m = META[mode];
    if (!m) return;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('scanHudMode', m.label);
    set('scanHudTol', m.tol);
    set('scanHudSensor', m.sensor);
    set('scanHudPts', m.pts);
    document.querySelectorAll('[data-scan-mode]').forEach((btn) => {
      const isOn = btn.dataset.scanMode === mode;
      btn.classList.toggle('active', isOn);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });
  }

  function setMode(name, fromUser = false) {
    if (!clouds[name] || name === activeMode) return;
    fromCloud = new Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      fromCloud[i] = { x: curX[i], y: curY[i], z: curZ[i], role: curRole[i] };
    }
    toCloud = clouds[name];
    activeMode = name;
    morphT = 0;
    autoSwitchTimer = 0;
    if (fromUser) userPinned = true;
    updateHud(name);
  }

  window.IonityScan3D = { setMode, getMode: () => activeMode };

  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('[data-scan-mode]') : null;
    if (!btn) return;
    setMode(btn.dataset.scanMode, true);
  });

  /* ---------- pointer parallax + viewport sizing -------------------------- */
  let w = 0, h = 0, dpr = 1;
  let targetMx = 0, targetMy = 0, mx = 0, my = 0;
  let scrollNorm = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  window.addEventListener('pointermove', (e) => {
    targetMx = (e.clientX / Math.max(1, w) - 0.5) * 2;
    targetMy = (e.clientY / Math.max(1, h) - 0.5) * 2;
    document.documentElement.style.setProperty('--scan-mx', (e.clientX / Math.max(1, w) * 100).toFixed(1) + '%');
    document.documentElement.style.setProperty('--scan-my', (e.clientY / Math.max(1, h) * 100).toFixed(1) + '%');
  }, { passive: true });

  window.addEventListener('scroll', () => {
    const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollNorm = Math.min(1, Math.max(0, window.scrollY / maxS));
  }, { passive: true });

  const ROLE_RGB = [
    [0, 210, 255],   // 0: cyan
    [28, 132, 255],  // 1: ionity blue
    [255, 149, 0],   // 2: global orange
    [168, 224, 255], // 3: ice precision wireframe
  ];

  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  let rotY = 0.4;
  let lastTs = performance.now();
  let hudTick = 0;

  function drawFrame(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (!reduceMotion) {
      rotY += dt * 0.26;
      autoSwitchTimer += dt;
      if (!userPinned && autoSwitchTimer > 12.5) {
        const nextIdx = (MODES.indexOf(activeMode) + 1) % MODES.length;
        setMode(MODES[nextIdx], false);
      }
      if (morphT < 1) {
        morphT = Math.min(1, morphT + dt * 1.1);
      }
    }

    mx += (targetMx - mx) * 0.06;
    my += (targetMy - my) * 0.06;

    const eMorph = easeOutCubic(morphT);
    for (let i = 0; i < COUNT; i++) {
      const a = fromCloud[i];
      const b = toCloud[i];
      curX[i] = a.x + (b.x - a.x) * eMorph;
      curY[i] = a.y + (b.y - a.y) * eMorph;
      curZ[i] = a.z + (b.z - a.z) * eMorph;
      curRole[i] = eMorph > 0.5 ? b.role : a.role;
    }

    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5 + mx * -26;
    const cy = h * (isMobile ? 0.44 : 0.48) + my * -18 - scrollNorm * 34;
    const scale = Math.min(w, h) * (isMobile ? 0.36 : 0.39);
    const fov = 4.6;

    const radGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, scale * 1.45);
    radGrad.addColorStop(0, 'rgba(0, 180, 255, 0.15)');
    radGrad.addColorStop(0.45, 'rgba(0, 121, 227, 0.06)');
    radGrad.addColorStop(0.75, 'rgba(255, 149, 0, 0.03)');
    radGrad.addColorStop(1, 'rgba(7, 8, 13, 0)');
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, w, h);

    const yaw = rotY + mx * 0.52;
    const pitch = 0.36 + my * 0.24 + scrollNorm * 0.28;
    const cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    const sweepPhase = (now * 0.00055) % 1;
    const sweepY = -1.15 + sweepPhase * 2.3;

    // Turntable calibration ring + sweeping structured-light fringe ring
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 210, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let s = 0; s <= 64; s++) {
      const a = (s / 64) * Math.PI * 2;
      const rx0 = Math.cos(a) * 2.25, rz0 = Math.sin(a) * 2.25, ry0 = -0.88;
      const rx1 = rx0 * cyaw - rz0 * syaw, rz1 = rx0 * syaw + rz0 * cyaw;
      const ry2 = ry0 * cp - rz1 * sp, rz2 = ry0 * sp + rz1 * cp;
      const p = fov / (fov + rz2 + 2.4);
      const sx = cx + rx1 * scale * p, sy = cy - ry2 * scale * p;
      if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 232, 255, 0.24)';
    ctx.beginPath();
    for (let s = 0; s <= 48; s++) {
      const a = (s / 48) * Math.PI * 2;
      const rx0 = Math.cos(a) * 1.92, rz0 = Math.sin(a) * 1.92, ry0 = sweepY;
      const rx1 = rx0 * cyaw - rz0 * syaw, rz1 = rx0 * syaw + rz0 * cyaw;
      const ry2 = ry0 * cp - rz1 * sp, rz2 = ry0 * sp + rz1 * cp;
      const p = fov / (fov + rz2 + 2.4);
      const sx = cx + rx1 * scale * p, sy = cy - ry2 * scale * p;
      if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < COUNT; i++) {
      const px = curX[i], py = curY[i], pz = curZ[i];
      const x1 = px * cyaw - pz * syaw;
      const z1 = px * syaw + pz * cyaw;
      const y2 = py * cp - z1 * sp;
      const z2 = py * sp + z1 * cp;

      const depth = fov + z2 + 2.4;
      if (depth <= 0.3) continue;
      const persp = fov / depth;
      const sx = cx + x1 * scale * persp;
      const sy = cy - y2 * scale * persp;
      if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;

      const dist = Math.abs(py - sweepY);
      const hit = dist < 0.18 ? (1 - dist / 0.18) : 0;

      const rgb = ROLE_RGB[curRole[i]];
      const alpha = Math.min(0.96, Math.max(0.14, (persp * 0.72) + hit * 0.55));
      const radius = Math.max(0.95, (persp * 1.85) + hit * 1.45);

      ctx.fillStyle = hit > 0.35
        ? `rgba(215, 250, 255, ${alpha.toFixed(2)})`
        : `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(2)})`;

      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();

      if (hit > 0.72 && (i & 3) === 0) {
        ctx.fillStyle = curRole[i] === 2
          ? 'rgba(255, 160, 40, 0.24)'
          : 'rgba(0, 225, 255, 0.24)';
        ctx.beginPath();
        ctx.arc(sx, sy, radius * 3.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!reduceMotion && (++hudTick % 12 === 0)) {
      const deg = ((yaw * 180 / Math.PI) % 360 + 360) % 360;
      const azEl = document.getElementById('scanHudAz');
      if (azEl) azEl.textContent = deg.toFixed(1).padStart(5, '0') + '°';
    }

    if (!reduceMotion) requestAnimationFrame(drawFrame);
  }

  updateHud('impeller');
  requestAnimationFrame(drawFrame);
})();
