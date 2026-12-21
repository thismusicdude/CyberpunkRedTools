/* =========================================================
   NETRUN//GM — print the run: every floor of the architecture and the
   Cyberdeck, one compact row per card (#printSheet, see css/print.css).
   The rules text is cut from the user's own card images, with the empty
   white space around it trimmed away; the values come from the OCR read
   of the cards (cardStats, see app.js) and go into a plain table. Floor cards (Password, File,
   Control Node) get their DV and the GM's data note as text.
   Loaded after app.js and uses its state, deck and helpers.
   ========================================================= */
'use strict';

/* Card regions as fractions of the card image (the layout of the deck is fixed). */
const PR_DESC = { x0: 0.125, x1: 0.875, y0: 0.571, y1: 0.759 };   // white rules box of programs and Black ICE
const prCache = new Map(); // card name -> { desc } (data URL, null when the box is empty)

/** Pixel box of a region; with trim, shrunk to the dark pixels (the text) plus a small margin. */
function prBox(img, b, trim) {
  const W = img.naturalWidth, H = img.naturalHeight;
  let x = Math.round(b.x0 * W), y = Math.round(b.y0 * H), w = Math.round((b.x1 - b.x0) * W), h = Math.round((b.y1 - b.y0) * H);
  if (!trim) return { x, y, w, h };
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, x, y, w, h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4;
    if (Math.max(d[k], d[k + 1], d[k + 2]) < 110) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  }
  if (x1 < 0) return null; // nothing printed in the box
  const m = Math.round(W * 0.008);
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
  return { x: x + x0, y: y + y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
/** Draw boxes side by side into one image, at most maxW pixels wide. cell: every box centred in a cell of equal width. */
function prImage(img, boxes, maxW, cell = false) {
  boxes = boxes.filter(Boolean);
  if (!boxes.length) return null;
  const h = Math.max(...boxes.map((b) => b.h));
  const cw = cell ? Math.max(...boxes.map((b) => b.w)) * 1.12 : 0;
  const w = cell ? cw * boxes.length : boxes.reduce((a, b) => a + b.w, 0);
  const s = Math.min(1, maxW / w);
  const c = document.createElement('canvas');
  c.width = Math.round(w * s); c.height = Math.round(h * s);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  let x = 0;
  for (const b of boxes) {
    const dx = cell ? x + (cw - b.w) / 2 : x, dy = cell ? (h - b.h) / 2 : 0;
    g.drawImage(img, b.x, b.y, b.w, b.h, dx * s, dy * s, b.w * s, b.h * s);
    x += cell ? cw : b.w;
  }
  return c.toDataURL('image/png');
}
async function prCrops(name) {
  if (prCache.has(name)) return prCache.get(name);
  const c = info(name);
  const out = { desc: null };
  if (c.url && c.url !== deck.back && c.kind !== 'floor' && c.kind !== 'demon') {
    try {
      const img = await loadImg(c.url);
      out.desc = prImage(img, [prBox(img, PR_DESC, true)], 760);
    } catch { /* image not readable: values only */ }
  }
  prCache.set(name, out);
  return out;
}
const prNames = () => [...new Set([...state.floors.flatMap((f) => f.cards.map((c) => c.name)), ...state.programs.map((p) => p.name)])];
/** Cut the parts of every card in the run (needs the images, so it runs before printing). */
const prWarm = () => Promise.all(prNames().map(prCrops));

/** The card's values as a table: the OCR values, REZ (ITG) with a cell for the current value; unread values stay blank to fill in. */
const PR_COLS = {
  ice: [['per', 'stPER'], ['spd', 'stSPD'], ['atk', 'stATK'], ['def', 'stDEF'], ['rez', 'stREZ']],
  program: [['atk', 'stATK'], ['def', 'stDEF'], ['rez', 'stREZ']],
  demon: [['rez', 'stREZ'], ['iface', 'stIface'], ['actions', 'stActions'], ['combat', 'stCombat']],
};
function prStatsHTML(c) {
  const i = info(c.name);
  const lay = c.own ? (c.kind === 'hw' ? null : c.kind) : layoutFor(i);
  if (!lay) return '';
  const st = (c.own ? c.stats : cardStats[norm(c.name)]) || {};
  const val = (k) => (k === 'rez' ? c.rezMax ?? st.rez : st[k]);
  const cols = PR_COLS[lay];
  const now = c.rez != null && c.rez !== val('rez') ? c.rez : '';
  return `<table class="pn-st"><thead><tr>${cols.map(([, l]) => `<th>${abbr(l)}</th>`).join('')}<th class="pn-now">${t('prNow')}</th></tr></thead>
    <tbody><tr>${cols.map(([k]) => `<td>${val(k) ?? ''}</td>`).join('')}<td class="pn-now">${esc(now)}</td></tr></tbody></table>`;
}
function prCardHTML(c, prog) {
  const i = info(c.name);
  const g = GROUPS.find((x) => x.id === i.group);
  const cr = prCache.get(c.name) || {};
  const flags = [
    !prog && !c.revealed ? t('prHidden') : '',
    c.derezzed ? t('prDerez') : '',
    prog && c.spent ? t('prSpent') : '',
  ].filter(Boolean);
  const dv = i.kind === 'floor' ? `<p class="pn-dv">${c.dv ? `${abbr('stDV')} <b>${c.dv}</b>` : `${abbr('stDV')} <span class="ps-line"></span>`}</p>` : '';
  const note = i.kind === 'floor' && c.note?.trim() ? `<pre class="pn-note">${esc(c.note.trim())}</pre>` : '';
  return `<div class="pn-card pn-k-${i.kind}">
    <div class="pn-meta"><b>${esc(cardName(c.name))}</b><small>${esc(c.own ? c.cls || t('ownProg') : grpLabel(g))}</small>${flags.length ? `<em>${esc(flags.join(' · '))}</em>` : ''}${dv}</div>
    <div class="pn-desc">${cr.desc ? `<img src="${cr.desc}" alt="">` : note}</div>
    <div class="pn-stats">${prStatsHTML(c)}</div>
  </div>`;
}
/** The NET map as a plain vector graphic (no backgrounds, so it prints on every device): one small box per floor
    with its number and name only (the cards follow below), the main line on the left with floor 1 at the bottom,
    branches to the right as in the map view. */
function netMapPrintSVG(L) {
  if (!state.floors.length) return '';
  const w = 84, h = 22, gx = 16, gy = 7;
  const nodes = state.floors.map((f) => ({ f, p: L.pos.get(f.id) })).filter((n) => n.p);
  const maxLvl = Math.max(...nodes.map((n) => n.p.lvl));
  const cols = Math.max(...nodes.map((n) => n.p.col)) + 1;
  const x = (p) => p.col * (w + gx), y = (p) => (maxLvl - p.lvl) * (h + gy);
  const W = cols * w + (cols - 1) * gx, H = maxLvl * h + (maxLvl - 1) * gy;
  let links = '';
  for (const { p } of nodes) {
    const q = p.parent != null && L.pos.get(p.parent);
    if (!q) continue;
    const cx = x(p) + w / 2, top = y(p) + h;
    links += p.split
      ? `<path d="M${x(q) + w} ${y(q) + h / 2}H${cx}V${top}" class="nmp-br"/>`
      : `<path d="M${x(q) + w / 2} ${y(q)}L${cx} ${top}"/>`;
  }
  const box = ({ f, p }) => {
    const runner = state.runnerFloor === f.id;
    const name = (f.label || '').trim();
    const short = name.length > 10 ? name.slice(0, 9) + '…' : name;
    return `<g><rect x="${x(p)}" y="${y(p)}" width="${w}" height="${h}" class="${runner ? 'nmp-run' : ''}"/>
      <text x="${x(p) + 5}" y="${y(p) + 15}" class="nmp-no">${runner ? '▶ ' : ''}${esc(p.no)}${short ? ` <tspan class="nmp-l">${esc(short)}</tspan>` : ''}</text></g>`;
  };
  return `<svg class="nmp" viewBox="-2 -2 ${W + 4} ${H + 4}" width="${W + 4}" height="${H + 4}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="NET">
    <g class="nmp-links">${links}</g>${nodes.map(box).join('')}</svg>`;
}
/** Last page on its own: the value abbreviations written out (skip that page when it is printed already). */
const PR_GLOSS = ['stPER', 'stSPD', 'stATK', 'stDEF', 'stREZ', 'stIF', 'stNA', 'stCN', 'stDV'];
const netGlossHTML = () => `<section class="pn-gloss"><h2>${esc(t('prGloss'))}</h2><p>${esc(t('prGlossT'))}</p>
  <table><thead><tr><th>${esc(t('prGlossAbbr'))}</th><th>${esc(t('prGlossTerm'))}</th></tr></thead>
  <tbody>${PR_GLOSS.map((k) => `<tr><td>${esc(t(k))}</td><td>${esc(t(ABBR_FULL[k]))}</td></tr>`).join('')}</tbody></table></section>`;
function netPrintHTML() {
  const L = netLayout();
  const floors = state.floors.slice().sort((a, b) => {
    const pa = L.pos.get(a.id), pb = L.pos.get(b.id);
    return (pa?.col ?? 0) - (pb?.col ?? 0) || (pa?.lvl ?? 0) - (pb?.lvl ?? 0);
  });
  const fl = floors.map((f) => {
    const p = L.pos.get(f.id) || {};
    const from = p.split && p.parent ? ` · ${t('prBranch', { n: L.pos.get(p.parent)?.no ?? '?' })}` : '';
    return `<section class="pn-floor"><h2><span>${esc(t('floorWord'))} ${esc(p.no ?? '?')}</span>${f.label ? ` ${esc(f.label)}` : ''}<small>${from}${state.runnerFloor === f.id ? ' · ▶ Netrunner' : ''}</small></h2>
      ${f.cards.length ? f.cards.map((c) => prCardHTML(c, false)).join('') : `<p class="pn-empty">${t('prEmptyFloor')}</p>`}</section>`;
  }).join('');
  const deckHTML = state.programs.length ? `<section class="pn-floor"><h2><span>Cyberdeck</span><small>${state.programs.length}</small></h2>${state.programs.map((p) => prCardHTML(p, true)).join('')}</section>` : '';
  const map = netMapPrintSVG(L);
  return `<div class="ps-title"><h1>Netrun${state.runner ? ` · ${esc(state.runner)}` : ''}</h1>
      <small>${t('prMeta', { f: state.floors.length, t: state.turn })}</small></div>
    ${map ? `<section class="pn-map">${map}</section>` : ''}${fl}${deckHTML}${netGlossHTML()}`;
}
function netPrintRender() {
  let el = document.getElementById('printSheet');
  if (!el) { el = document.createElement('div'); el.id = 'printSheet'; el.className = 'ps'; document.body.appendChild(el); }
  const any = state.floors.length || state.programs.length;
  el.innerHTML = any && !IS_PLAYER ? netPrintHTML() : '';
  return !!el.innerHTML;
}
/** The print button: cut the card parts first, then print. */
let prReady = false; // the button built the sheet: beforeprint must not replace it (new pictures would not be decoded in time)
async function netPrint() {
  if (!state.floors.length && !state.programs.length) return toast(t('prNothing'), true);
  toast(t('prPrep'));
  await prWarm();
  netPrintRender();
  await Promise.all([...document.querySelectorAll('#printSheet img')].map((im) => im.decode().catch(() => {})));
  prReady = true;
  window.print();
}
A.print = () => netPrint();
// Ctrl+P: prints with the parts cut so far (the button cuts all of them first)
window.addEventListener('beforeprint', () => { if (!prReady) netPrintRender(); });
window.addEventListener('afterprint', () => { prReady = false; });
// cut the parts ahead of time, so that Ctrl+P has them too
setTimeout(() => { if (deck.cards.size) prWarm(); }, 2500);
document.addEventListener('pointerenter', (e) => { if (e.target.closest?.('[data-act="print"]') && deck.cards.size) prWarm(); }, true);
