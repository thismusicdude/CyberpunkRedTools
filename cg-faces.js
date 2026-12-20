/* =========================================================
   CHAR//GEN — portraits from the core rulebook
   Cuts the faces out of the user's own PDF: at spots picked by hand
   for the German core rulebook, else the square portraits by size.
   Nothing is uploaded; only the small cut-outs are kept.
   ========================================================= */
'use strict';

(function (root) {
  const SIZE = 160;           // stored portrait, px
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const tidy = (s) => s.replace(/\s+/g, ' ').trim();

  /** Pages worth a closer look: a "face" heading, or a grid of portraits with page references. */
  function candidate(txt) {
    return /Gesicht(er)?\s*:/i.test(txt) || (txt.match(/Seite\s*\d{2,3}/gi) || []).length >= 6;
  }

  /** Image placements on a page that look like portraits: square pixels, drawn 60–130 pt square. */
  async function portraitBoxes(page, OPS) {
    const ol = await page.getOperatorList();
    const out = [];
    let m = [1, 0, 0, 1, 0, 0];
    const st = [];
    for (let i = 0; i < ol.fnArray.length; i++) {
      const f = ol.fnArray[i], a = ol.argsArray[i];
      if (f === OPS.save) st.push(m);
      else if (f === OPS.restore) m = st.pop() || m;
      else if (f === OPS.transform) m = mul(m, a);
      else if (f === OPS.paintFormXObjectBegin) { st.push(m); if (a?.[0]) m = mul(m, a[0]); }
      else if (f === OPS.paintFormXObjectEnd) m = st.pop() || m;
      else if (f === OPS.paintImageXObject) {
        const xs = [m[4], m[4] + m[0], m[4] + m[2], m[4] + m[0] + m[2]];
        const ys = [m[5], m[5] + m[1], m[5] + m[3], m[5] + m[1] + m[3]];
        const b = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
        const w = b.x1 - b.x0, h = b.y1 - b.y0;
        if (a[1] && a[1] === a[2] && w >= 60 && w <= 130 && Math.abs(w / h - 1) < 0.12) out.push(b);
      }
    }
    // the same picture drawn twice at one spot counts once
    return out.filter((b, i) => !out.slice(0, i).some((c) => Math.abs(c.x0 - b.x0) < 2 && Math.abs(c.y0 - b.y0) < 2))
      .sort((p, q) => (Math.round(q.y1 / 10) - Math.round(p.y1 / 10)) || p.x0 - q.x0);
  }

  /** Caption right below a picture (e.g. "ROCKSTER / SEITE 54"), without the page reference. */
  function caption(items, b) {
    const near = items.filter((it) => it.x >= b.x0 - 8 && it.x <= b.x1 + 8 && it.y < b.y0 && it.y > b.y0 - 30 && !/^\s*(seite|page)\b|^\s*\d+\s*$/i.test(it.s));
    if (!near.length) return '';
    const top = Math.max(...near.map((it) => it.y));
    const line = near.filter((it) => Math.abs(it.y - top) < 2).sort((p, q) => p.x - q.x);
    let s = '';
    line.forEach((it, i) => { s += (i && it.x - (line[i - 1].x + line[i - 1].w) > 1.5 ? ' ' : '') + it.s; });
    return tidy(s.replace(/\b(seite|page)\s*\d+/i, '')).toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  }

  /** Names from "Das Gesicht: X" / "Die Gesichter: X und Y". */
  function headingNames(txt) {
    const m = txt.match(/Die\s+Gesichter?\s*:\s*([^◀▶]+?)\s*(◀|$)|Das\s+Gesicht\s*:\s*([^◀▶]+?)\s*(◀|$)/i);
    const s = m && tidy(m[1] || m[3] || '');
    return s ? s.split(/\s+und\s+|\s*,\s*/).map(tidy).filter(Boolean) : [];
  }

  /** Text items of a page with position, width and height, and the page text. */
  async function pageText(page) {
    const tc = await page.getTextContent();
    const items = tc.items.filter((it) => it.str && it.str.trim())
      .map((it) => ({ s: it.str, x: it.transform[4], y: it.transform[5], w: it.width || 0, h: it.height || 0 }));
    return { items, txt: tidy(items.map((it) => it.s).join(' ')) };
  }

  /**
   * Heading in small caps right above a box (the corporation name over its logo). Capitals are set
   * larger than the rest, so they stay capitals and the rest is lower case; a visible gap is a space.
   * "s·ov·o·il" → "SovOil", "D·an·G·er G·al" → "Danger Gal".
   */
  function headingAbove(items, b) {
    const lines = new Map();
    for (const it of items) {
      if (it.y < b.y1 - 5 || it.y > b.y1 + 60 || it.h < 9) continue;
      const k = Math.round(it.y);
      if (!lines.has(k)) lines.set(k, []);
      lines.get(k).push(it);
    }
    const heads = [...lines.entries()].filter(([, l]) => l.some((it) => it.h >= 13) && l.every((it) => it.h < 13 || it.h <= 16)).sort((a, b2) => a[0] - b2[0]);
    if (!heads.length) return '';
    const line = heads[0][1].sort((p, q) => p.x - q.x);
    let out = '';
    line.forEach((it, i) => {
      const big = it.h >= 13;
      const txt = big ? it.s.charAt(0).toUpperCase() + it.s.slice(1).toLowerCase() : it.s.toLowerCase();
      out += (i && it.x - (line[i - 1].x + line[i - 1].w) > 2 ? ' ' : '') + txt;
    });
    return tidy(out);
  }

  /** Name of a mapped portrait: its caption in a grid of portraits, else the "Das Gesicht: …" heading. */
  function faceName(t, box, others) {
    if ((t.txt.match(/Seite\s*\d{2,3}/gi) || []).length >= 6) return caption(t.items, box);
    const heads = headingNames(t.txt);
    if (!heads.length) return '';
    const byX = [...others].sort((a, b) => a.x0 - b.x0);
    return heads.length === others.length ? heads[byX.indexOf(box)] : others.length === 1 ? heads[0] : '';
  }

  /**
   * Where the faces are in the German core rulebook (462 pages), picked by hand:
   * [pdf page, x0, y0, x1, y1 in PDF points]. Portraits first, then faces from illustrations.
   * The names are read from the page (caption or "Das Gesicht: …").
   * Every bought copy is the same apart from its watermark, so the spots hold for all of them.
   */
  const MAP_PAGES = 462;
  const MAP = [
    [59, 62.5, 183.4, 137, 257.9],
    [59, 161, 183.4, 235.5, 257.9],
    [59, 259.5, 183.4, 334, 257.9],
    [59, 358, 183.4, 432.5, 257.9],
    [59, 456.5, 183.4, 531, 257.9],
    [59, 63.5, 75.4, 138, 149.9],
    [59, 162, 75.4, 236.5, 149.9],
    [59, 260, 75.4, 334.5, 149.9],
    [59, 358.5, 75.4, 433, 149.9],
    [59, 456.5, 75.4, 531, 149.9],
    [275, 63.5, 586.9, 138, 661.4],
    [276, 172, 351.4, 246.5, 425.9],
    [278, 73.5, 497.9, 148, 572.4],
    [279, 63.5, 393.4, 138, 467.9],
    [281, 63.5, 91.9, 138, 166.4],
    [283, 63.5, 419.9, 138, 494.4],
    [284, 73, 261.4, 147.5, 335.9],
    [285, 62.5, 125.9, 137, 200.4],
    [285, 458, 125.9, 532.5, 200.4],
    [287, 63.5, 612.4, 138, 686.9],
    [288, 73.5, 419.4, 148, 493.9],
    [6, 80, 582.9, 174, 676.9],
    [24, 207.1, 635.6, 240.5, 668.9],
    [24, 65.3, 130, 134.5, 199.2],
    [25, 529.8, 277.7, 566.2, 314.1],
    [26, 110.7, 162.3, 166.9, 218.5],
    [32, 462, 346.5, 503.4, 388],
    [32, 385.5, 391.9, 441.8, 448.2],
    [49, 217.5, 468, 464, 714.5],
    [73, 231.5, 195.5, 329.6, 293.7],
    [77, 134.8, 498.2, 194.6, 558],
    [77, 367.9, 472, 589.6, 693.6],
    [86, 240.3, 205.4, 276.4, 241.6],
    [139, 406.1, 277.8, 489.6, 361.3],
    [173, 415.6, 437.8, 451.4, 473.7],
    [180, 165, 61.1, 204.1, 100.2],
    [201, 172.3, 429.4, 477.2, 734.3],
    [234, 180.8, 283, 295.2, 397.4],
    [273, 232.8, 562.8, 264.9, 594.9],
    [273, 562.2, 563.3, 592.8, 593.9],
    [290, 39.9, 176.5, 216, 352.6],
    [321, 158, 297.5, 329, 468.4],
    [339, 68.2, 531, 179.4, 642.1],
    [339, 398, 540.1, 485.6, 627.7],
    [343, 362.4, 214.1, 394.6, 246.3],
    [441, 373.4, 470.5, 445.8, 542.9],
    [441, 354.5, 379.7, 466.5, 491.7],
    [441, 127.1, 415.4, 170.9, 459.1],
    [446, 74.9, 632.6, 107.7, 665.4],
    [449, 495.5, 631.3, 528.2, 664],
    [450, 72.9, 623.9, 105.1, 656],
    [454, 153.2, 286.7, 198.1, 331.7],
    [454, 317.3, 182.5, 373.7, 238.8],
    [454, 330.7, 287.5, 374, 330.8],
    [454, 1.9, 276.5, 56.4, 331],
    [454, 65.5, 275, 134.5, 344.1],
  ];
  const MAP_PORTRAITS = 21;

  /** Is this the edition the map was made for? Page count and a heading on a known page. */
  async function isMapped(doc) {
    if (doc.numPages !== MAP_PAGES) return false;
    try {
      const tc = await (await doc.getPage(275)).getTextContent();
      return /Gesicht\s*:\s*Nicolo/i.test(tidy(tc.items.map((i) => i.str).join(' ')));
    } catch { return false; }
  }

  /** Cut one region of a page, rendered straight at the size of the portrait. */
  async function cutRegion(page, x0, y0, x1, y1) {
    const scale = SIZE / Math.max(x1 - x0, y1 - y0);
    const [cx, cy] = page.getViewport({ scale }).convertToViewportPoint(x0, y1);
    const vp = page.getViewport({ scale, offsetX: -cx, offsetY: -cy });
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, SIZE, SIZE);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    return c.toDataURL('image/jpeg', 0.85);
  }

  /** Faces at the known spots of the German core rulebook. */
  async function fromMap(doc, onPage) {
    const out = [];
    const pages = [...new Set(MAP.map((m) => m[0]))];
    for (const [k, p] of pages.entries()) {
      onPage?.(k + 1, pages.length);
      const page = await doc.getPage(p);
      const here = MAP.map((m, i) => ({ i, b: { x0: m[1], y0: m[2], x1: m[3], y1: m[4] } })).filter(({ i }) => MAP[i][0] === p);
      const portraits = here.filter(({ i }) => i < MAP_PORTRAITS).map(({ b }) => b);
      const t = portraits.length ? await pageText(page) : null;
      for (const { i, b } of here) {
        const portrait = i < MAP_PORTRAITS;
        out.push({ id: `f${i + 1}`, label: portrait ? faceName(t, b, portraits) : '', page: p, kind: portrait ? 'portrait' : 'art', src: await cutRegion(page, b.x0, b.y0, b.x1, b.y1) });
      }
      page.cleanup?.();
    }
    const order = new Map(MAP.map((m, i) => [`f${i + 1}`, i]));
    return out.sort((a, b) => order.get(a.id) - order.get(b.id));
  }

  /**
   * Other editions: find the square portraits (role portraits, corporate faces) by their size,
   * named after their caption or the "Das Gesicht: …" heading.
   */
  async function search(doc, OPS, onPage, render) {
    const found = [];
    const seen = new Set();
    for (let p = 1; p <= doc.numPages; p++) {
      onPage?.(p, doc.numPages);
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const items = tc.items.filter((it) => it.str && it.str.trim()).map((it) => ({ s: it.str, x: it.transform[4], y: it.transform[5], w: it.width || 0 }));
      const txt = tidy(items.map((it) => it.s).join(' '));
      if (!candidate(txt)) { page.cleanup?.(); continue; }
      const portraits = await portraitBoxes(page, OPS).catch(() => []);
      const grid = (txt.match(/Seite\s*\d{2,3}/gi) || []).length >= 6;
      const heads = headingNames(txt);
      const byX = [...portraits].sort((a, b) => a.x0 - b.x0);
      const named = portraits.map((b) => ({ b, label: grid ? caption(items, b) : heads.length === portraits.length ? heads[byX.indexOf(b)] : '' }))
        .filter((f) => { const k = (f.label || '').toLowerCase(); if (k && seen.has(k)) return false; if (k) seen.add(k); return true; });
      for (const [i, f] of named.entries()) {
        const face = { id: `p${p}-${i + 1}`, label: f.label, page: p, kind: 'portrait' };
        if (render) face.src = await cutRegion(page, f.b.x0 + 0.5, f.b.y0 + 0.5, f.b.x1 - 0.5, f.b.y1 - 0.5);
        found.push(face);
      }
      page.cleanup?.();
    }
    return found;
  }

  /**
   * All faces of the document: [{ id, label, page, kind: 'portrait' | 'art', src }] (src a JPEG data URL).
   * With render: false (tests, Node), src is left out and only the search runs.
   */
  async function extract(doc, OPS, onPage, { render = true } = {}) {
    if (render && await isMapped(doc)) return fromMap(doc, onPage);
    return search(doc, OPS, onPage, render);
  }

  /* ---------- logos ---------- */
  const LOGO_MAX = 240;       // stored logo, longest side in px
  /**
   * Corporate logos in the German core rulebook, picked by hand: [pdf page, x0, y0, x1, y1 in PDF points].
   * The names are read from the heading above each logo.
   * The book has no gang logos; those come from the user's own files.
   */
  const LOGOS = [
    [273, 304, 256.4, 533, 326.4],
    [274, 366, 220.4, 507, 330.4],
    [275, 305, 265.4, 524, 374.4],
    [277, 357, 484.4, 504, 594.4],
    [278, 338, 270.4, 522, 374.4],
    [280, 341, 582.4, 570, 679.4],
    [281, 326, 556.4, 517, 673.4],
    [282, 343, 473.4, 572, 559.4],
    [283, 366, 86.4, 515, 200.4],
    [285, 376, 597.4, 462, 680.4],
    [286, 313, 594.4, 542, 674.4],
    [287, 350, 215.4, 481, 323.4],
  ];

  /**
   * Make a plain background transparent: flood from the border over pixels close to the
   * border colour, then soften the edge (colour un-mixed from the background).
   * A picture without a plain border stays as it is.
   */
  function clearBackground(canvas, { tol = 46, holes = true } = {}) {
    const W = canvas.width, H = canvas.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    const border = [];
    for (let x = 0; x < W; x++) border.push(x, (H - 1) * W + x);
    for (let y = 1; y < H - 1; y++) border.push(y * W, y * W + W - 1);
    const opaque = border.filter((i) => d[i * 4 + 3] > 200);
    if (opaque.length < border.length * 0.5) return canvas;   // background already transparent
    const med = (k) => { const v = opaque.map((i) => d[i * 4 + k]).sort((a, b) => a - b); return v[v.length >> 1]; };
    const bg = [med(0), med(1), med(2)];
    const dist = (i) => Math.max(Math.abs(d[i * 4] - bg[0]), Math.abs(d[i * 4 + 1] - bg[1]), Math.abs(d[i * 4 + 2] - bg[2]));
    const isBg = (i) => d[i * 4 + 3] < 16 || dist(i) < tol;
    if (border.filter(isBg).length < border.length * 0.7) return canvas;   // no plain background
    const mark = new Uint8Array(W * H);
    const stack = border.filter(isBg);
    stack.forEach((i) => { mark[i] = 1; });
    while (stack.length) {
      const i = stack.pop(), x = i % W;
      for (const j of [i - W, i + W, x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1]) {
        if (j >= 0 && j < W * H && !mark[j] && isBg(j)) { mark[j] = 1; stack.push(j); }
      }
    }
    // enclosed spots of exactly the background colour (inside letters) go as well
    if (holes) for (let i = 0; i < W * H; i++) if (!mark[i] && d[i * 4 + 3] > 16 && dist(i) < tol / 3) mark[i] = 1;
    for (let i = 0; i < W * H; i++) {
      if (mark[i]) { d[i * 4 + 3] = 0; continue; }
      const x = i % W;
      const nearBg = (i >= W && mark[i - W]) || (i < W * (H - 1) && mark[i + W]) || (x > 0 && mark[i - 1]) || (x < W - 1 && mark[i + 1]);
      const e = dist(i);
      if (!nearBg || e >= tol * 2.5) continue;
      const a = Math.max(0.05, Math.min(1, e / (tol * 2.5)));
      for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.max(0, Math.min(255, Math.round((d[i * 4 + k] - bg[k] * (1 - a)) / a)));
      d[i * 4 + 3] = Math.round(d[i * 4 + 3] * a);
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  /**
   * White outline around the shape of a logo (like a sticker), so dark logos show on the
   * dark interface. The canvas grows by the outline width on every side.
   */
  function outline(canvas, r = 4) {
    const W = canvas.width, H = canvas.height;
    const sil = document.createElement('canvas');
    sil.width = W; sil.height = H;
    const sx = sil.getContext('2d');
    sx.drawImage(canvas, 0, 0);
    sx.globalCompositeOperation = 'source-in';
    sx.fillStyle = '#fff';
    sx.fillRect(0, 0, W, H);
    const out = document.createElement('canvas');
    out.width = W + 2 * r; out.height = H + 2 * r;
    const ox = out.getContext('2d');
    for (const rr of [r, r * 0.5]) {
      for (let k = 0; k < 24; k++) {
        const t = (k / 24) * Math.PI * 2;
        ox.drawImage(sil, r + Math.cos(t) * rr, r + Math.sin(t) * rr);
      }
    }
    ox.drawImage(canvas, r, r);
    return out;
  }

  /** The embedded picture drawn at a spot of the page (without the text around it), on a canvas. */
  async function embedded(page, OPS, x0, y0, x1, y1) {
    const ol = await page.getOperatorList();
    let m = [1, 0, 0, 1, 0, 0];
    const st = [];
    let hit = null;
    for (let i = 0; i < ol.fnArray.length && !hit; i++) {
      const f = ol.fnArray[i], a = ol.argsArray[i];
      if (f === OPS.save) st.push(m);
      else if (f === OPS.restore) m = st.pop() || m;
      else if (f === OPS.transform) m = mul(m, a);
      else if (f === OPS.paintFormXObjectBegin) { st.push(m); if (a?.[0]) m = mul(m, a[0]); }
      else if (f === OPS.paintFormXObjectEnd) m = st.pop() || m;
      else if (f === OPS.paintImageXObject) {
        const xs = [m[4], m[4] + m[0], m[4] + m[2], m[4] + m[0] + m[2]];
        const ys = [m[5], m[5] + m[1], m[5] + m[3], m[5] + m[1] + m[3]];
        if (Math.abs(Math.min(...xs) - x0) < 4 && Math.abs(Math.max(...xs) - x1) < 4 && Math.abs(Math.min(...ys) - y0) < 4 && Math.abs(Math.max(...ys) - y1) < 4) hit = a[0];
      }
    }
    if (!hit) return null;
    const objs = hit.startsWith('g_') ? page.commonObjs : page.objs;
    const o = await new Promise((ok) => objs.get(hit, ok));
    if (!o || !o.width) return null;
    const src = document.createElement('canvas');
    src.width = o.width; src.height = o.height;
    const sx = src.getContext('2d');
    if (o.bitmap) sx.drawImage(o.bitmap, 0, 0);
    else if (o.data) {
      const out = sx.createImageData(o.width, o.height), d = out.data, s = o.data;
      const n = o.width * o.height;
      if (o.kind === 3) d.set(s.subarray(0, n * 4));
      else if (o.kind === 2) for (let i = 0; i < n; i++) { d[i * 4] = s[i * 3]; d[i * 4 + 1] = s[i * 3 + 1]; d[i * 4 + 2] = s[i * 3 + 2]; d[i * 4 + 3] = 255; }
      else if (o.kind === 1) for (let i = 0; i < n; i++) { const v = (s[i >> 3] >> (7 - (i & 7))) & 1 ? 255 : 0; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
      else return null;
      sx.putImageData(out, 0, 0);
    } else return null;
    // the picture is stored top-down like the page; scale it to the logo size
    const k = Math.min(1, LOGO_MAX / Math.max(o.width, o.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(o.width * k)); c.height = Math.max(1, Math.round(o.height * k));
    c.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  /** A logo of the book: the embedded picture, plain background cleared, dark ink lightened. PNG data URL. */
  async function cutLogo(page, OPS, x0, y0, x1, y1, clear = true) {
    const c = await embedded(page, OPS, x0, y0, x1, y1);
    if (!c) return null;
    return (clear ? outline(clearBackground(c)) : c).toDataURL('image/png');
  }

  /** The corporate logos of the German core rulebook: [{ id, label, page, src }]. Empty for other editions. */
  async function logos(doc, OPS, onPage) {
    if (!await isMapped(doc)) return [];
    const out = [];
    for (const [i, [p, x0, y0, x1, y1]] of LOGOS.entries()) {
      onPage?.(i + 1, LOGOS.length);
      const page = await doc.getPage(p);
      const label = headingAbove((await pageText(page)).items, { x0, y0, x1, y1 });
      const src = await cutLogo(page, OPS, x0 + 1, y0 + 1, x1 - 1, y1 - 1).catch(() => null);
      if (src) out.push({ id: `l${i + 1}`, label, page: p, src });
      page.cleanup?.();
    }
    return out;
  }

  /** The user's own logo file: scaled to fit, plain background cleared. PNG data URL. */
  function logoFromFile(file, clear = true) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, LOGO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok((clear ? outline(clearBackground(c)) : c).toDataURL('image/png'));
      };
      img.onerror = () => { URL.revokeObjectURL(url); no(new Error('image')); };
      img.src = url;
    });
  }

  /* ---------- in-world adverts (NETRUN easter egg) ---------- */
  const AD_MAX = 1000;        // stored advert, longest side in px
  /**
   * The in-world adverts of the German core rulebook, picked by hand: [pdf page, x0, y0, x1, y1 in PDF points].
   * Ziggurat, Kibble, Rocklin Augmentics, SMASH, Danger Gal, Graf3, NCT News, Sanroo.
   */
  const ADS = [
    [32, 0, 0, 603.8, 304.4],
    [76, 0, 229.4, 603.8, 782.4],
    [76, 0, 0, 603.8, 232.4],
    [112, 0, 317.4, 603.8, 782.4],
    [112, 0, 0, 601, 315.4],
    [172, 0, 0, 603.8, 299.4],
    [392, 0, 0, 301.9, 326.4],
    [392, 301.9, 0, 603.8, 326.4],
    [432, 0, 0, 603.78, 782.36],
    [440, 0, 0, 603.78, 782.36],
  ];
  /** The adverts as JPEG data URLs: [{ id, page, w, h, src }]. Only for the German core rulebook, else empty. */
  async function ads(doc, onPage) {
    if (!await isMapped(doc)) return [];
    const out = [];
    for (const [i, [p, x0, y0, x1, y1]] of ADS.entries()) {
      onPage?.(i + 1, ADS.length);
      const page = await doc.getPage(p);
      const scale = AD_MAX / Math.max(x1 - x0, y1 - y0);
      const [cx, cy] = page.getViewport({ scale }).convertToViewportPoint(x0, y1);
      const vp = page.getViewport({ scale, offsetX: -cx, offsetY: -cy });
      const c = document.createElement('canvas');
      c.width = Math.round((x1 - x0) * scale); c.height = Math.round((y1 - y0) * scale);
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      out.push({ id: `ad${i + 1}`, page: p, w: c.width, h: c.height, src: c.toDataURL('image/jpeg', 0.82) });
      c.width = c.height = 0;
      page.cleanup?.();
    }
    return out;
  }

  /** Square, centred cut of any picture file the user picks, as a JPEG data URL. */
  function fromFile(file) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(img.naturalWidth, img.naturalHeight);
        const c = document.createElement('canvas');
        c.width = c.height = SIZE;
        c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, SIZE, SIZE);
        URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => { URL.revokeObjectURL(url); no(new Error('image')); };
      img.src = url;
    });
  }

  root.CgFaces = { extract, fromFile, logos, logoFromFile, ads, SIZE, _headingNames: headingNames, _candidate: candidate, _cutLogo: cutLogo,
    _names: async (doc) => {
      const faces = [], logos = [];
      for (const [i, m] of MAP.slice(0, MAP_PORTRAITS).entries()) {
        const t = await pageText(await doc.getPage(m[0]));
        const others = MAP.slice(0, MAP_PORTRAITS).filter((x) => x[0] === m[0]).map((x) => ({ x0: x[1], y0: x[2], x1: x[3], y1: x[4] }));
        faces.push(faceName(t, others.find((o) => o.x0 === m[1] && o.y0 === m[2]), others));
      }
      for (const [p, x0, y0, x1, y1] of LOGOS) logos.push(headingAbove((await pageText(await doc.getPage(p))).items, { x0, y0, x1, y1 }));
      return { faces, logos };
    } };
})(typeof window !== 'undefined' ? window : globalThis);
