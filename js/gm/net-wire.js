/* =========================================================
   Wireframes on the player screen: buildings made from a seed,
   or the GM's own OBJ/STL models, drawn as a red glowing wireframe
   with a scanner frame. Runs on every page through gm-kit.js.
   Drawn on a canvas by hand; no 3D library, all local.
   - generated models keep only their settings (seed, type …)
   - imported OBJ/STL models keep their edges in IndexedDB
   The player window follows the selection through localStorage.
   ========================================================= */
'use strict';

(function () {
  const { esc, uid, t, toast } = GMK;
  const IS_PLAYER = GMK.player;
  const KEY = 'netrun-gm:wire:v1';
  const MAX_EDGES = 120000;
  const TYPES = ['tower', 'arco', 'round', 'industry', 'block'];
  // spin: only the GM preview; the player screen always turns. turn: counts hand turns, so the player screen takes over that angle
  const blank = () => ({ list: [], shown: null, spin: true, speed: 1, angle: 0.6, tilt: 0.32, turn: 0 });
  let S = load();

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && Array.isArray(s.list)) return Object.assign(blank(), s);
    } catch { /* fall through */ }
    return blank();
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(S));
    syncShow();
  }
  const modelOf = (id) => S.list.find((m) => m.id === id) || null;
  const nameOf = (m) => m.title || (m.kind === 'obj' ? t('wireObj', { f: m.fmt || 'OBJ' }) : t('wireType_' + m.params.type));

  /* ---------- IndexedDB: edges of imported OBJ models ---------- */
  function idb(mode, fn) {
    return new Promise((ok, no) => {
      const r = indexedDB.open('netrun-gm-wire', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('mesh');
      r.onerror = () => no(r.error);
      r.onsuccess = () => {
        const tx = r.result.transaction('mesh', mode);
        const q = fn(tx.objectStore('mesh'));
        tx.oncomplete = () => ok(q?.result);
        tx.onerror = () => no(tx.error);
      };
    });
  }
  const meshes = new Map(); // id → Float32Array (x1 y1 z1 x2 y2 z2 …)
  async function edgesOf(m) {
    if (!m) return null;
    if (m.kind === 'gen') return generate(m.params);
    if (meshes.has(m.id)) return meshes.get(m.id);
    const e = await idb('readonly', (s) => s.get(m.id)).catch(() => null);
    if (e) meshes.set(m.id, e);
    return e || null;
  }

  /* =========================================================
     GENERATOR — buildings from a seed (y is up, one floor = 1)
     ========================================================= */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function generate(p) {
    const R = rng(p.seed);
    const rand = (a, b) => a + R() * (b - a);
    const E = [];
    const L = (x1, y1, z1, x2, y2, z2) => E.push(x1, y1, z1, x2, y2, z2);
    /** A box with floor lines every `step` floors and window mullions every `mull` units. */
    function box(cx, cz, w, d, y0, y1, step = 1, mull = 0) {
      const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
      const ring = (y) => { L(x0, y, z0, x1, y, z0); L(x1, y, z0, x1, y, z1); L(x1, y, z1, x0, y, z1); L(x0, y, z1, x0, y, z0); };
      ring(y0); ring(y1);
      for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) L(x, y0, z, x, y1, z);
      if (step) for (let y = y0 + step; y < y1 - 0.01; y += step) ring(y);
      if (mull) {
        for (let x = x0 + mull; x < x1 - 0.01; x += mull) { L(x, y0, z0, x, y1, z0); L(x, y0, z1, x, y1, z1); }
        for (let z = z0 + mull; z < z1 - 0.01; z += mull) { L(x0, y0, z, x0, y1, z); L(x1, y0, z, x1, y1, z); }
      }
    }
    /** A prism with n sides (cylinder), radius r0 at the bottom and r1 at the top. */
    function prism(cx, cz, r0, r1, n, y0, y1, step = 1, ribs = true) {
      const pt = (i, y) => { const a = (i / n) * Math.PI * 2, r = r0 + (r1 - r0) * ((y - y0) / (y1 - y0 || 1)); return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; };
      const ring = (y) => { for (let i = 0; i < n; i++) { const a = pt(i, y), b = pt(i + 1, y); L(...a, ...b); } };
      ring(y0); ring(y1);
      if (step) for (let y = y0 + step; y < y1 - 0.01; y += step) ring(y);
      if (ribs) for (let i = 0; i < n; i++) { const a = pt(i, y0), b = pt(i, y1); L(...a, ...b); }
    }
    function pyramid(cx, cz, w, d, y0, h) {
      const tp = [cx, y0 + h, cz];
      for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]) L(cx + x, y0, cz + z, ...tp);
    }
    function antenna(x, z, y0, h) {
      L(x, y0, z, x, y0 + h, z);
      for (let k = 1; k <= 3; k++) { const y = y0 + (h * k) / 4, s = 0.35 * (1 - k / 5); L(x - s, y, z, x + s, y, z); L(x, y, z - s, x, y, z + s); }
    }
    function helipad(cx, cz, y, r) {
      prism(cx, cz, r, r, 16, y, y, 0, false);
      L(cx - r * 0.35, y, cz - r * 0.4, cx - r * 0.35, y, cz + r * 0.4);
      L(cx + r * 0.35, y, cz - r * 0.4, cx + r * 0.35, y, cz + r * 0.4);
      L(cx - r * 0.35, y, cz, cx + r * 0.35, y, cz);
    }

    const F = Math.max(4, p.floors | 0), W = Math.max(3, +p.size || 8);
    switch (p.type) {
      case 'tower': { // setback skyscraper
        const tiers = 2 + Math.floor(R() * 3);
        let y = 0, w = W, d = W * rand(0.7, 1.1);
        for (let i = 0; i < tiers; i++) {
          const h = i === tiers - 1 ? F - y : Math.max(3, Math.round((F - y) * rand(0.35, 0.6)));
          box(0, 0, w, d, y, y + h, 1, R() < 0.7 ? 1.5 : 0);
          y += h; w *= rand(0.62, 0.85); d *= rand(0.62, 0.85);
        }
        if (R() < 0.5) pyramid(0, 0, w * 1.2, d * 1.2, y, rand(2, 6));
        else if (R() < 0.6) helipad(0, 0, y, Math.min(w, d) * 0.6);
        antenna(w * 0.3, -d * 0.3, y, rand(4, 10));
        if (R() < 0.6) antenna(-w * 0.3, d * 0.2, y, rand(2, 6));
        break;
      }
      case 'arco': { // podium with towers and skybridges
        const base = Math.max(3, Math.round(F * 0.14));
        box(0, 0, W * 2.2, W * 1.6, 0, base, 1, 2);
        const n = 2 + Math.floor(R() * 3), towers = [];
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * W * 0.62 + rand(-0.4, 0.4), z = rand(-W * 0.35, W * 0.35);
          const h = Math.round(F * rand(0.55, 1)), w = W * rand(0.38, 0.5);
          box(x, z, w, w, base, base + h, 1, 1.25);
          antenna(x, z, base + h, rand(3, 8));
          towers.push({ x, z, h: base + h, w });
        }
        for (let i = 0; i + 1 < towers.length; i++) {
          const a = towers[i], b = towers[i + 1];
          for (let k = 0; k < 1 + Math.floor(R() * 2); k++) {
            const y = Math.round(rand(base + 3, Math.min(a.h, b.h) - 3));
            const x0 = a.x + a.w / 2, x1 = b.x - b.w / 2;
            if (x1 - x0 > 0.3) box((x0 + x1) / 2, (a.z + b.z) / 2, x1 - x0, 1.2, y, y + 1.4, 0);
          }
        }
        break;
      }
      case 'round': { // round tower with taper and spire
        const n = 12 + Math.floor(R() * 4) * 4, r = W / 2;
        const mid = Math.round(F * rand(0.55, 0.75));
        prism(0, 0, r, r * rand(0.85, 1), n, 0, mid, 1);
        const r2 = r * rand(0.55, 0.75);
        prism(0, 0, r * 0.9, r2, n, mid, F, 1);
        prism(0, 0, r2 * 0.6, 0.05, 8, F, F + rand(6, 14), 0);
        if (R() < 0.6) prism(0, 0, r * 1.35, r * 1.35, n, Math.round(mid * 0.5), Math.round(mid * 0.5) + 1, 1, true); // ring deck
        break;
      }
      case 'industry': { // hall with sawtooth roof, chimneys and pipes
        const len = W * 2.4, dep = W * 1.2, h = Math.max(4, Math.round(F * 0.18));
        box(0, 0, len, dep, 0, h, 0, 2);
        const teeth = 4 + Math.floor(R() * 4), tw = len / teeth, th = rand(1.5, 3);
        for (let i = 0; i < teeth; i++) {
          const x0 = -len / 2 + i * tw, x1 = x0 + tw;
          for (const z of [-dep / 2, dep / 2]) { L(x0, h, z, x0, h + th, z); L(x0, h + th, z, x1, h, z); }
          L(x0, h + th, -dep / 2, x0, h + th, dep / 2);
        }
        const ch = 1 + Math.floor(R() * 3);
        for (let i = 0; i < ch; i++) {
          const x = -len / 2 + rand(1, len - 1), z = dep / 2 + rand(1.5, 3), top = h + rand(F * 0.4, F * 0.8);
          prism(x, z, rand(0.7, 1.1), rand(0.5, 0.8), 10, 0, top, 4);
          L(x, h * 0.7, z, x, h * 0.7, dep / 2); // pipe into the hall
        }
        box(len / 2 + 2.5, 0, 3, 3, 0, rand(3, 6), 1, 0); // tank house
        break;
      }
      default: { // block: a grid of buildings with streets
        const g = 3 + Math.floor(R() * 2), cell = W * 0.55;
        for (let i = 0; i < g; i++) for (let j = 0; j < g; j++) {
          if (R() < 0.12) continue; // a plaza
          const w = cell * rand(0.55, 0.8), d = cell * rand(0.55, 0.8);
          const x = (i - (g - 1) / 2) * cell, z = (j - (g - 1) / 2) * cell;
          const h = Math.max(3, Math.round(F * (R() < 0.15 ? rand(0.7, 1) : rand(0.12, 0.45))));
          box(x, z, w, d, 0, h, h > 30 ? 3 : 2, 0);
          if (h > F * 0.6) antenna(x, z, h, rand(3, 7));
        }
        const s = (g / 2) * cell; // street grid on the ground
        for (let i = 0; i <= g; i++) { const k = -s + i * cell; L(-s, 0, k, s, 0, k); L(k, 0, -s, k, 0, s); }
      }
    }
    return new Float32Array(E);
  }

  /* ---------- 3D model import (OBJ, STL): keep the edges that shape the model ---------- */
  /** V: [[x,y,z]…], faces: [{ idx:[…], line? }…] → edges as a flat Float32Array. */
  function featureEdges(V, faces, all = false) {
    const edges = new Map();
    const key = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a);
    const add = (a, b, n) => {
      if (a === b) return;
      const k = key(a, b);
      let e = edges.get(k);
      if (!e) edges.set(k, (e = { a, b, n: [] }));
      if (n) e.n.push(n); else e.line = true;
    };
    for (const { idx, line } of faces) {
      if (line) { for (let i = 0; i + 1 < idx.length; i++) add(idx[i], idx[i + 1], null); continue; }
      // face normal (Newell)
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < idx.length; i++) {
        const a = V[idx[i]], b = V[idx[(i + 1) % idx.length]];
        nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
      }
      const len = Math.hypot(nx, ny, nz);
      if (!len) continue; // degenerate face
      const n = [nx / len, ny / len, nz / len];
      for (let i = 0; i < idx.length; i++) add(idx[i], idx[(i + 1) % idx.length], n);
    }
    const cos = Math.cos((12 * Math.PI) / 180), out = [];
    for (const e of edges.values()) {
      // drop the diagonals between faces that lie in one plane (triangulated quads)
      if (!all && !e.line && e.n.length === 2) {
        const [p, q] = e.n;
        if (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] > cos) continue;
      }
      const a = V[e.a], b = V[e.b];
      out.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
    return new Float32Array(out);
  }

  function parseOBJ(text, all = false) {
    const V = [], faces = [];
    for (const raw of text.split('\n')) {
      const s = raw.trim();
      if (s.startsWith('v ')) { const q = s.split(/\s+/); V.push([+q[1] || 0, +q[2] || 0, +q[3] || 0]); continue; }
      if (!s.startsWith('f ') && !s.startsWith('l ')) continue;
      const idx = s.split(/\s+/).slice(1).map((tok) => { const i = parseInt(tok, 10); return i < 0 ? V.length + i : i - 1; }).filter((i) => i >= 0 && i < V.length);
      if (idx.length >= 2) faces.push({ idx, line: s[0] === 'l' });
    }
    return featureEdges(V, faces, all);
  }

  /** STL, binary or ASCII. Triangles carry their own corners, so equal corners are merged first.
      STL files are usually Z-up (3D printing): turned to Y-up so the model stands. */
  function parseSTL(buf, all = false) {
    const dv = new DataView(buf);
    const tris = [];
    const count = buf.byteLength >= 84 ? dv.getUint32(80, true) : -1;
    if (count >= 0 && 84 + count * 50 === buf.byteLength) {
      for (let i = 0, o = 84; i < count; i++, o += 50) {
        const tri = [];
        for (let k = 0; k < 3; k++) { const p = o + 12 + k * 12; tri.push([dv.getFloat32(p, true), dv.getFloat32(p + 4, true), dv.getFloat32(p + 8, true)]); }
        tris.push(tri);
      }
    } else {
      const text = new TextDecoder().decode(buf);
      if (!/facet/i.test(text)) throw new Error('no STL');
      let tri = [];
      for (const m of text.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi)) {
        tri.push([+m[1], +m[2], +m[3]]);
        if (tri.length === 3) { tris.push(tri); tri = []; }
      }
    }
    if (!tris.length) throw new Error('empty STL');
    // merge corners that are the same point (quantised to the model's size)
    let span = 0;
    for (const tr of tris) for (const p of tr) span = Math.max(span, Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2]));
    const q = (span || 1) * 1e-6, V = [], at = new Map(), faces = [];
    const vid = (p) => {
      const k = `${Math.round(p[0] / q)},${Math.round(p[1] / q)},${Math.round(p[2] / q)}`;
      let i = at.get(k);
      if (i === undefined) { i = V.length; at.set(k, i); V.push([p[0], p[2], -p[1]]); } // Z-up → Y-up
      return i;
    };
    for (const tr of tris) faces.push({ idx: tr.map(vid) });
    return featureEdges(V, faces, all);
  }

  /* =========================================================
     RENDERER — perspective, red glow, fades with depth
     ========================================================= */
  function viewer(canvas, opts = {}) {
    const V = { edges: null, angle: S.angle, tilt: S.tilt, spin: S.spin, speed: S.speed, raf: 0, last: 0, c: [0, 0, 0], r: 1, hud: opts.hud };
    function fit() {
      const e = V.edges;
      if (!e?.length) return;
      let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < e.length; i += 3) for (let k = 0; k < 3; k++) { if (e[i + k] < mn[k]) mn[k] = e[i + k]; if (e[i + k] > mx[k]) mx[k] = e[i + k]; }
      V.c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
      V.r = Math.max(1e-6, Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2);
    }
    function draw() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const g = canvas.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const e = V.edges;
      if (!e?.length) return;
      const ca = Math.cos(V.angle), sa = Math.sin(V.angle), ct = Math.cos(V.tilt), st = Math.sin(V.tilt);
      const dist = V.r * 3.2, f = (Math.min(w, h) * 0.5) * (dist / V.r) * 0.82;
      const [cx, cy, cz] = V.c;
      const proj = (x, y, z) => {
        x -= cx; y -= cy; z -= cz;
        const x1 = x * ca - z * sa, z1 = x * sa + z * ca;      // turn around y
        const y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;    // tilt
        const d = dist + z2;
        return [w / 2 + (x1 * f) / d, h / 2 - (y2 * f) / d, z2];
      };
      const B = [[], [], []]; // depth buckets: near, middle, far
      for (let i = 0; i < e.length; i += 6) {
        const a = proj(e[i], e[i + 1], e[i + 2]), b = proj(e[i + 3], e[i + 4], e[i + 5]);
        const z = (a[2] + b[2]) / 2 / V.r; // −1 near … +1 far
        B[z < -0.25 ? 0 : z < 0.35 ? 1 : 2].push(a[0], a[1], b[0], b[1]);
      }
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      const glow = e.length / 6 < 30000;
      [[1, 0.95], [0.6, 0.55], [0.3, 0.28]].forEach(([, alpha], k) => {
        const pts = B[k];
        if (!pts.length) return;
        const path = new Path2D();
        for (let i = 0; i < pts.length; i += 4) { path.moveTo(pts[i], pts[i + 1]); path.lineTo(pts[i + 2], pts[i + 3]); }
        if (glow) { g.strokeStyle = `rgba(255,42,61,${alpha * 0.18})`; g.lineWidth = 4; g.stroke(path); }
        g.strokeStyle = `rgba(255,70,85,${alpha})`; g.lineWidth = 1; g.stroke(path);
      });
      g.globalCompositeOperation = 'source-over';
      if (V.hud) V.hud(V);
    }
    function frame(ts) {
      const dt = V.last ? Math.min(0.1, (ts - V.last) / 1000) : 0;
      V.last = ts;
      if (V.spin) V.angle = (V.angle + dt * 0.35 * V.speed) % (Math.PI * 2);
      draw();
      V.raf = requestAnimationFrame(frame);
    }
    V.set = (edges) => { V.edges = edges; fit(); draw(); };
    V.start = () => { if (!V.raf) { V.last = 0; V.raf = requestAnimationFrame(frame); } };
    V.stop = () => { cancelAnimationFrame(V.raf); V.raf = 0; };
    V.draw = draw;
    // drag to turn (GM preview)
    if (opts.drag) {
      let down = null;
      canvas.addEventListener('pointerdown', (ev) => { down = { x: ev.clientX, y: ev.clientY, a: V.angle, t: V.tilt, spin: V.spin }; V.spin = false; canvas.setPointerCapture(ev.pointerId); });
      canvas.addEventListener('pointermove', (ev) => {
        if (!down) return;
        V.angle = down.a + (ev.clientX - down.x) * 0.01;
        V.tilt = Math.max(-0.2, Math.min(1.3, down.t + (ev.clientY - down.y) * 0.006));
        draw();
        opts.drag(V);
      });
      canvas.addEventListener('pointerup', () => { if (down) V.spin = down.spin; down = null; });
    }
    return V;
  }

  /* =========================================================
     PLAYER SCREEN
     ========================================================= */
  let show = null; // { el, view, id, sig }
  async function syncShow() {
    const m = modelOf(S.shown);
    if (!m) { if (show) { show.view.stop(); show.el.remove(); show = null; } return; }
    const sig = JSON.stringify([m.id, m.params || null, m.title]);
    if (!show) {
      const el = document.createElement('div');
      el.id = 'wireShow';
      el.className = 'wire-show';
      el.innerHTML = `<canvas></canvas><i class="wire-c tl"></i><i class="wire-c tr"></i><i class="wire-c bl"></i><i class="wire-c br"></i>
        <header><span class="adbreak-tag wire-tag"></span></header><footer class="wire-hud"></footer>`;
      document.body.appendChild(el);
      const hud = el.querySelector('.wire-hud');
      const view = viewer(el.querySelector('canvas'), {
        hud: (V) => {
          const deg = Math.round(((V.angle * 180) / Math.PI + 360) % 360);
          hud.textContent = `SCAN // ${String(deg).padStart(3, '0')}° // ${(V.edges.length / 6) | 0} ${t('wireEdges')}`;
        },
      });
      show = { el, view, sig: '', turn: -1 };
    }
    // the player screen always turns; a hand turn in the GM preview sets where it goes on from
    Object.assign(show.view, { spin: true, speed: S.speed, tilt: S.tilt });
    if (show.turn !== S.turn) { show.turn = S.turn; show.view.angle = S.angle; }
    show.el.querySelector('.wire-tag').textContent = nameOf(m);
    if (show.sig !== sig) {
      show.sig = sig;
      const e = await edgesOf(m);
      if (show && show.sig === sig) show.view.set(e);
    }
    // only the player window draws (like the ad break); elsewhere it stays hidden
    if (IS_PLAYER) show.view.start(); else show.view.stop();
  }

  /* =========================================================
     GM EDITOR
     ========================================================= */
  const E = { sel: null, view: null, saveT: 0 };
  function modal() {
    let m = document.getElementById('wireModal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'wireModal';
    m.className = 'gen-modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.hidden = true;
    document.body.appendChild(m);
    m.addEventListener('click', onClick);
    m.addEventListener('input', onInput);
    m.addEventListener('change', onChange);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) close(); });
    return m;
  }
  function open() {
    if (!modelOf(E.sel)) E.sel = S.shown || S.list[0]?.id || null;
    render();
  }
  function close() {
    const m = document.getElementById('wireModal');
    if (m) m.hidden = true;
    E.view?.stop();
  }
  const newGen = (type = 'tower') => ({ id: uid(), kind: 'gen', title: '', params: { type, seed: (Math.random() * 1e9) | 0, floors: type === 'industry' ? 20 : type === 'block' ? 40 : 60, size: 8 } });

  function render() {
    const m = modal();
    m.hidden = false;
    const cur = modelOf(E.sel);
    const items = S.list.map((x) => `<li><button class="de-item wire-item ${x.id === E.sel ? 'on' : ''}" data-w="pick" data-id="${x.id}">
        <b>${esc(nameOf(x))}</b><small>${esc(x.kind === 'obj' ? t('wireObjN', { f: x.fmt || 'OBJ', n: x.n || 0 }) : `${t('wireType_' + x.params.type)} · ${x.params.floors} ${t('wireFloorsS')}`)}</small>
        ${x.id === S.shown ? `<i class="nc-live" title="${esc(t('wireShown'))}">◉</i>` : ''}</button></li>`).join('');
    const p = cur?.params;
    const controls = !cur ? `<p class="gen-p muted">${esc(t('wirePick'))}</p>` : `
      <div class="wire-row">
        <input data-wf="title" value="${esc(cur.title || '')}" placeholder="${esc(nameOf(cur))}" aria-label="${esc(t('wireName'))}">
        <button class="btn ${cur.id === S.shown ? 'btn-hot' : ''}" data-w="show">${esc(t(cur.id === S.shown ? 'wireShown' : 'wireShow'))}</button>
        <button class="link danger" data-w="del">${esc(t('wireDel'))}</button>
      </div>
      ${p ? `<div class="wire-params">
        <label>${esc(t('wireType'))}<select data-wf="type">${TYPES.map((k) => `<option value="${k}" ${p.type === k ? 'selected' : ''}>${esc(t('wireType_' + k))}</option>`).join('')}</select></label>
        <label>${esc(t('wireFloors'))} <b data-out="floors">${p.floors}</b><input type="range" data-wf="floors" min="4" max="160" value="${p.floors}"></label>
        <label>${esc(t('wireSize'))} <b data-out="size">${p.size}</b><input type="range" data-wf="size" min="3" max="20" step="0.5" value="${p.size}"></label>
        <label>${esc(t('wireSeed'))}<span class="wire-seed"><input data-wf="seed" value="${p.seed}" inputmode="numeric"><button class="mini" data-w="dice" title="${esc(t('wireDice'))}">🎲</button></span></label>
      </div>` : `<p class="gen-p muted">${esc(t('wireObjInfo', { f: cur.fmt || 'OBJ', n: cur.n || 0 }))}</p>`}`;
    m.innerHTML = `<div class="gen-box wire-box">
      <header><h2>${esc(t('wireTitle'))}</h2><button class="btn" data-w="close">✕</button></header>
      <div class="wire-grid">
        <aside class="nc-side">
          <div class="nc-h"><h4>${esc(t('wireModels'))}</h4>
            <span><button class="mini" data-w="new">${esc(t('wireNew'))}</button> <button class="mini" data-w="obj">${esc(t('wireImport'))}</button></span></div>
          <ul class="nc-list">${items || `<li class="gen-p muted">${esc(t('wireNone'))}</li>`}</ul>
        </aside>
        <section class="wire-main">
          <div class="wire-stage"><canvas id="wirePrev"></canvas><span class="wire-hint">${esc(t('wireDrag'))}</span></div>
          ${controls}
        </section>
      </div>
      <footer class="nc-foot">
        <span class="nc-onair">${modelOf(S.shown)
          ? `<i class="nc-live">◉</i> ${esc(t('wireOnAir', { name: nameOf(modelOf(S.shown)) }))} <button class="btn" data-w="hide">${esc(t('wireHide'))}</button>`
          : `<span class="muted">${esc(t('wireOffAir'))}</span>`}</span>
        <span class="wire-opts">
          <label class="toggle"><input type="checkbox" data-wf="spin" ${S.spin ? 'checked' : ''}><span>${esc(t('wireSpin'))}</span></label>
          <label class="wire-speed">${esc(t('wireSpeed'))}<input type="range" data-wf="speed" min="0.2" max="3" step="0.1" value="${S.speed}"></label>
        </span>
      </footer>
    </div>`;
    E.view?.stop();
    E.view = viewer(m.querySelector('#wirePrev'), {
      drag: (V) => {
        // a hand turn: the player screen jumps to this angle and keeps turning from there
        S.angle = V.angle; S.tilt = V.tilt; S.turn++;
        clearTimeout(E.saveT);
        E.saveT = setTimeout(save, 60);
      },
    });
    Object.assign(E.view, { spin: S.spin, speed: S.speed, angle: S.angle, tilt: S.tilt });
    edgesOf(cur).then((e) => { if (E.view && modelOf(E.sel) === cur) E.view.set(e); });
    E.view.start();
  }

  async function refreshPreview() {
    const cur = modelOf(E.sel);
    E.view?.set(await edgesOf(cur));
  }

  function onClick(e) {
    const m = document.getElementById('wireModal');
    if (e.target === m) return close();
    const b = e.target.closest('[data-w]');
    if (!b) return;
    const cur = modelOf(E.sel);
    switch (b.dataset.w) {
      case 'close': return close();
      case 'pick': E.sel = b.dataset.id; break;
      case 'new': { const x = newGen(cur?.params?.type || 'tower'); S.list.unshift(x); E.sel = x.id; break; }
      case 'obj': return importOBJ();
      case 'dice': if (!cur?.params) return; cur.params.seed = (Math.random() * 1e9) | 0; break;
      case 'show': if (!cur) return; S.shown = S.shown === cur.id ? null : cur.id; if (S.shown) toast(t('wireShowToast', { name: nameOf(cur) })); break;
      case 'hide': S.shown = null; break;
      case 'del':
        if (!cur || !confirm(t('wireConfirmDel', { name: nameOf(cur) }))) return;
        S.list = S.list.filter((x) => x !== cur);
        if (S.shown === cur.id) S.shown = null;
        if (cur.kind === 'obj') { meshes.delete(cur.id); idb('readwrite', (s) => s.delete(cur.id)).catch(() => {}); }
        E.sel = S.list[0]?.id || null;
        break;
      default: return;
    }
    save();
    render();
  }
  function onInput(e) {
    const el = e.target, f = el.dataset.wf, cur = modelOf(E.sel);
    if (f === 'speed') { S.speed = +el.value; if (E.view) E.view.speed = S.speed; clearTimeout(E.saveT); E.saveT = setTimeout(save, 120); return; }
    if (!cur) return;
    if (f === 'title') { cur.title = el.value; clearTimeout(E.saveT); E.saveT = setTimeout(save, 200); return; }
    if (!cur.params) return;
    if (f === 'floors' || f === 'size') {
      cur.params[f] = +el.value;
      const out = document.querySelector(`#wireModal [data-out="${f}"]`);
      if (out) out.textContent = el.value;
    } else if (f === 'seed') {
      const n = parseInt(el.value, 10);
      if (!Number.isFinite(n)) return;
      cur.params.seed = n;
    } else return;
    refreshPreview();
    clearTimeout(E.saveT);
    E.saveT = setTimeout(save, 150);
  }
  function onChange(e) {
    const el = e.target, f = el.dataset.wf, cur = modelOf(E.sel);
    if (f === 'spin') { S.spin = el.checked; if (E.view) E.view.spin = S.spin; save(); return; }
    if (f === 'type' && cur?.params) { cur.params.type = el.value; save(); render(); return; }
    if (f === 'title') render();
  }

  function importOBJ() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.obj,.stl,model/stl,text/plain';
    inp.onchange = async () => {
      const file = inp.files[0];
      if (!file) return;
      try {
        const stl = /\.stl$/i.test(file.name);
        const edges = stl ? parseSTL(await file.arrayBuffer()) : parseOBJ(await file.text());
        const n = edges.length / 6;
        if (!n) throw new Error('empty');
        if (n > MAX_EDGES) return toast(t('wireTooBig', { n: Math.round(n / 1000) }), true);
        const m = { id: uid(), kind: 'obj', fmt: stl ? 'STL' : 'OBJ', title: file.name.replace(/\.(obj|stl)$/i, ''), n };
        await idb('readwrite', (s) => s.put(edges, m.id));
        meshes.set(m.id, edges);
        S.list.unshift(m);
        E.sel = m.id;
        save();
        render();
        toast(t('wireImported', { name: m.title, n }));
      } catch { toast(t('wireBadObj'), true); }
    };
    inp.click();
  }

  /* ---------- hooks ---------- */
  GMK.tool('wire', open);
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    S = load();
    syncShow();
    const m = document.getElementById('wireModal');
    if (!IS_PLAYER && m && !m.hidden && !m.contains(document.activeElement)) render();
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-lang]')) setTimeout(() => { if (!document.getElementById('wireModal')?.hidden) render(); }, 0);
  });

  syncShow();
  window.NetWire = { open, close, generate, parseOBJ, parseSTL };
})();
