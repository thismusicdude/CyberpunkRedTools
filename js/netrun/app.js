/* =========================================================
   NETRUN//GM — GM tool for the Netrunning Deck
   No card art, card text or card stats ship with this file. Images
   are read from the user's own ZIP at runtime, and the stat values
   are read from those images by OCR in the browser. The table below
   only holds card names, categories and copy counts from the guide.
   ========================================================= */
'use strict';

/* ---------- card groups: the type line printed on each card (read by OCR, see readType) ---------- */
const GROUPS = [
  { id: 'booster',  label: 'Program · Booster',                 kind: 'program', bar: '#fff' },
  { id: 'defender', label: 'Program · Defender',                kind: 'program', bar: '#ff2a3d' },
  { id: 'atk-prog', label: 'Program · Attacker (Anti-Program)', kind: 'program', bar: 'linear-gradient(90deg,#000 50%,#fff 50%)' },
  { id: 'atk-pers', label: 'Program · Attacker (Anti-Personnel)', kind: 'program', bar: 'linear-gradient(90deg,#000 50%,#ff2a3d 50%)' },
  { id: 'ice-prog', label: 'Black ICE · Anti-Program',          kind: 'ice', bar: 'linear-gradient(90deg,#000 50%,#fff 50%)' },
  { id: 'ice-pers', label: 'Black ICE · Anti-Personnel',        kind: 'ice', bar: 'linear-gradient(90deg,#000 50%,#ff2a3d 50%)' },
  { id: 'demon',    label: 'Demon',                             kind: 'demon', bar: 'linear-gradient(90deg,#000 50%,#fff 50%)' },
  { id: 'floor',    label: 'Floor',                             kind: 'floor', bar: '#fff' },
  { id: 'other',    label: null,                                kind: 'ice', bar: '#555' },
];
const CATALOG = {
  // Programs
  'Eraser': 'booster', 'See Ya': 'booster', 'Speedy Gonzalvez': 'booster', 'Worm': 'booster',
  'Armor': 'defender', 'Flak': 'defender', 'Shield': 'defender',
  'Banhammer': 'atk-prog', 'Sword': 'atk-prog', 'Poison Flatline': 'atk-prog', // class as in the core rulebook
  'Deckkrash': 'atk-pers', 'Hellbolt': 'atk-pers', 'Nervescrub': 'atk-pers',
  'Superglue': 'atk-pers', 'Vrizzbolt': 'atk-pers',
  // Black ICE
  'Dragon': 'ice-prog', 'Killer': 'ice-prog', 'Sabertooth': 'ice-prog',
  'Asp': 'ice-pers', 'Giant': 'ice-pers', 'Hellhound': 'ice-pers', 'Kraken': 'ice-pers',
  'Liche': 'ice-pers', 'Raven': 'ice-pers', 'Scorpion': 'ice-pers', 'Skunk': 'ice-pers',
  'Wisp': 'ice-pers',
  // Demons
  'Balron': 'demon', 'Efreet': 'demon', 'Imp': 'demon',
  // Floors
  'Control Node': 'floor', 'File': 'floor', 'Password': 'floor',
};
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const CATALOG_N = Object.fromEntries(Object.entries(CATALOG).map(([k, v]) => [norm(k), { name: k, group: v }]));
/** German card names (German core rulebook) shown on German pages; the state keeps the deck's names. */
const CARD_DE = {
  'Eraser': 'Verwischen', 'See Ya': 'Seh dich', 'Worm': 'Wurm', 'Armor': 'Panzer', 'Shield': 'Schild',
  'Banhammer': 'Bannhammer', 'Sword': 'Schwert', 'Deckkrash': 'DeckKrash', 'Hellbolt': 'Höllenblitz', 'Nervescrub': 'Nervenfetzer',
  'Poison Flatline': 'Giftiger Tod', 'Superglue': 'Superkleber', 'Vrizzbolt': 'Hirnblitz',
  'Dragon': 'Drache', 'Sabertooth': 'Säbelzahntiger', 'Asp': 'Viper', 'Giant': 'Riese', 'Hellhound': 'Höllenhund',
  'Kraken': 'Krake', 'Liche': 'Lich', 'Raven': 'Rabe', 'Scorpion': 'Skorpion', 'Skunk': 'Stinktier', 'Wisp': 'Irrlicht',
  'Efreet': 'Ifrit', 'Control Node': 'Kontrollknoten', 'File': 'Datei', 'Password': 'Passwort',
};
/** Display name of a card in the language of the page. */
const cardName = (name) => (lang === 'de' && CARD_DE[CATALOG_N[norm(String(name ?? ''))]?.name]) || name;
/** Value abbreviation with its full term as hover hint (key of the short form, e.g. 'stPER'). */
const ABBR_FULL = { stPER: 'fPER', stSPD: 'fSPD', stATK: 'fATK', stDEF: 'fDEF', stREZ: 'fREZ', stIF: 'stIface', stNA: 'stActions', stCN: 'stCombat', stDV: 'fDV' };
/** Console file name of a card ("kontrollknoten.dat"). */
const cardFile = (name) => String(cardName(name)).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '_');
const abbr = (k) => (ABBR_FULL[k] ? `<abbr title="${esc(t(ABBR_FULL[k]))}">${esc(t(k))}</abbr>` : esc(t(k)));
const INTERACT_KEY = { 'Password': 'actPassword', 'File': 'actFile', 'Control Node': 'actControlNode' };
const actLabel = (name, fallback = 'interactGeneric') => t(INTERACT_KEY[name] || fallback);

/* ---------- constants ---------- */
const LS_STATE = 'netrun-gm:state:v1';
const LS_REZ = 'netrun-gm:rezmax:v1';
const LS_UI = 'netrun-gm:ui:v1';
const LS_STATS = 'netrun-gm:stats:v1';
const LS_TYPES = 'netrun-gm:types:v1'; // card name → group, read from the card's type line
const IDB_NAME = 'netrun-gm';
const IDB_STORE = 'deck';
const IS_PLAYER = location.hash === '#player';

/* ---------- tiny helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = (n) => String(n).padStart(2, '0');
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

let toastTimer;
function toast(msg, err = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.toggle('err', err);
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

/* =========================================================
   IndexedDB (deck cache)
   ========================================================= */
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(IDB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(IDB_STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbOp(mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction(IDB_STORE, mode);
    const req = fn(tx.objectStore(IDB_STORE));
    tx.oncomplete = () => res(req?.result);
    tx.onerror = () => rej(tx.error);
  });
}
const idbGet = (k) => idbOp('readonly', (s) => s.get(k)).catch(() => null);
const idbSet = (k, v) => idbOp('readwrite', (s) => s.put(v, k)).catch(() => null);
const idbDel = (k) => idbOp('readwrite', (s) => s.delete(k)).catch(() => null);

/* =========================================================
   DECK LOADING
   ========================================================= */
const deck = { cards: new Map(), back: null, cover: null, urls: [] };

async function loadZip(data) {
  if (typeof JSZip === 'undefined') throw new Error(t('errJszip'));
  const zip = await JSZip.loadAsync(data);
  const entries = Object.values(zip.files).filter((f) =>
    !f.dir && !f.name.includes('__MACOSX') && !/(^|\/)\./.test(f.name) && /\.(png|jpe?g|webp)$/i.test(f.name));
  if (!entries.length) throw new Error(t('errNoImages'));

  deck.urls.forEach((u) => URL.revokeObjectURL(u));
  deck.cards.clear(); deck.back = deck.cover = null; deck.urls = [];

  let known = 0;
  for (const f of entries) {
    const base = f.name.split('/').pop().replace(/\.[^.]+$/, '');
    const n = norm(base);
    const ext = f.name.split('.').pop().toLowerCase();
    const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    const blob = new Blob([await f.async('arraybuffer')], { type });
    const url = URL.createObjectURL(blob);
    deck.urls.push(url);

    if (n.includes('backofcard') || n === 'cardback' || n === 'back') { deck.back = url; continue; }
    if (n.includes('frontcover')) { deck.cover = url; continue; }
    if (n.includes('backcover')) continue;

    // known cards: name and group from the card list; other cards: file name, group read by OCR
    const cat = CATALOG_N[n];
    if (cat) known++;
    const name = cat ? cat.name : base;
    const group = cat ? cat.group : (cardTypes[n] || 'other');
    deck.cards.set(name, { name, url, group, kind: GROUPS.find((g) => g.id === group).kind });
  }
  if (!known) throw new Error(t('errNotDeck'));
  if (!deck.back) deck.back = deck.cover || [...deck.cards.values()][0].url;
  return { total: deck.cards.size, known };
}

/* =========================================================
   STATE
   ========================================================= */
const blankState = () => ({ floors: [], programs: [], runnerFloor: null, turn: 1, runner: '', log: [], shareDV: false, shareNotes: false, shareNA: false, netAct: { n: 3, max: 3 } });
let state = loadState();
let ui = Object.assign({ cw: 120, playerView: false, selected: null, filter: '' }, JSON.parse(localStorage.getItem(LS_UI) || '{}'));
let rezMemory = JSON.parse(localStorage.getItem(LS_REZ) || '{}');
let cardStats = JSON.parse(localStorage.getItem(LS_STATS) || '{}');
let cardTypes = (() => { try { return JSON.parse(localStorage.getItem(LS_TYPES) || '{}') || {}; } catch { return {}; } })();
const undoStack = [];
const ABORT = Symbol('abort');

function loadState() {
  try { return Object.assign(blankState(), JSON.parse(localStorage.getItem(LS_STATE) || 'null') || {}); }
  catch { return blankState(); }
}
function save() {
  localStorage.setItem(LS_STATE, JSON.stringify(state));
}
function saveUI() {
  localStorage.setItem(LS_UI, JSON.stringify({ cw: ui.cw, playerView: ui.playerView, selected: ui.selected, deckCollapsed: ui.deckCollapsed }));
}
function log(msg) {
  const d = new Date();
  state.log.unshift({ t: `${pad(d.getHours())}:${pad(d.getMinutes())}`, msg });
  state.log.length = Math.min(state.log.length, 200);
}
/** Apply a change with undo + persistence + re-render. */
function mutate(fn, msg) {
  if (IS_PLAYER) return;
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 80) undoStack.shift();
  const r = fn();
  if (r === ABORT) { undoStack.pop(); return; }
  if (msg) log(typeof msg === 'function' ? msg() : msg);
  save();
  render();
}
function undo() {
  const prev = undoStack.pop();
  if (!prev) return toast(t('undoNone'));
  state = JSON.parse(prev);
  save(); render();
  toast(t('undoDone'));
}

/* ---------- queries ---------- */
const info = (name) => deck.cards.get(name) || { name, url: deck.back, group: 'other', kind: 'ice' };
function findCard(id) {
  for (const f of state.floors) {
    const i = f.cards.findIndex((c) => c.uid === id);
    if (i > -1) return { floor: f, card: f.cards[i], index: i };
  }
  return null;
}
const findProg = (id) => state.programs.find((p) => p.uid === id);
const floorIndex = (fid) => state.floors.findIndex((f) => f.id === fid);

/* ---------- NET architecture as a tree ----------
   Every floor hangs on the floor below it: f.parent (id); the first floor has parent null.
   The first child of a floor continues its line, every further child starts a branch.
   The main line is numbered 01, 02 …; each branch gets a letter (B, C …) and B1, B2 … */
const BRANCH_LABEL_RE = /^(?:Zweig|Branch) ([A-Z]) (?:ab|from) (?:Ebene|floor) (\d+) · \d+$/;
function migrateTree() { // states from before the tree: a plain list, labels, or branch letters
  if (state.tree) return;
  const F = state.floors;
  if (F.some((f) => !f.branch && BRANCH_LABEL_RE.test(f.label || ''))) {
    const main = F.filter((f) => !f.branch && !BRANCH_LABEL_RE.test(f.label || ''));
    for (const f of F) {
      const m = (f.label || '').match(BRANCH_LABEL_RE);
      if (m && !f.branch && main[+m[2] - 1]) Object.assign(f, { branch: m[1], from: main[+m[2] - 1].id, label: '' });
    }
  }
  const ids = new Set(F.map((f) => f.id));
  let prev = null;
  const last = {};
  for (const f of F) {
    if (f.branch && ids.has(f.from)) { f.parent = last[f.branch] || f.from; last[f.branch] = f.id; }
    else { f.parent = prev; prev = f.id; }
    delete f.branch; delete f.from;
  }
  state.tree = 1;
}
function childMap(nodes) {
  const kids = new Map();
  for (const n of nodes) if (n.parent != null) (kids.get(n.parent) || kids.set(n.parent, []).get(n.parent)).push(n);
  return kids;
}
/** Top floor of the line that starts at id (follows the first child). */
function lineTop(id, kids = childMap(state.floors)) {
  while (kids.get(id)?.length) id = kids.get(id)[0].id;
  return id;
}
function isBelow(a, b) { // is floor a below floor b (an ancestor of it)?
  const by = new Map(state.floors.map((f) => [f.id, f]));
  for (let x = by.get(b)?.parent, k = 0; x != null && k < 999; x = by.get(x)?.parent, k++) if (x === a) return true;
  return false;
}
/** Keep the tree whole: one root, no loops, no floor hanging on a deleted one. */
function syncTree() {
  migrateTree();
  const F = state.floors;
  if (!F.length) return;
  const ids = new Set(F.map((f) => f.id));
  for (const f of F) if (f.parent != null && (!ids.has(f.parent) || f.parent === f.id)) f.parent = undefined;
  const root = F.find((f) => f.parent === null) || F.find((f) => f.parent === undefined) || F[0];
  root.parent = null;
  for (let guard = 0; guard <= F.length; guard++) {
    const kids = childMap(F);
    const seen = new Set();
    const stack = [root.id];
    while (stack.length) { const id = stack.pop(); seen.add(id); for (const c of kids.get(id) || []) stack.push(c.id); }
    const lost = F.find((f) => !seen.has(f.id));
    if (!lost) return;
    lost.parent = lineTop(root.id, kids); // new or stray floors go on top of the main line
  }
}
/**
 * Columns and levels for a tree of { id, parent } (array order = order of the children).
 * Each line gets its own column; the branches of a line are placed highest first, so a
 * link never crosses another column.
 */
function treeLayout(nodes) {
  const kids = childMap(nodes);
  const root = nodes.find((n) => n.parent == null);
  const pos = new Map();
  let nextCol = 0;
  const line = (start, lvl, parent) => {
    const col = nextCol++;
    const tag = col ? String.fromCharCode(65 + (col % 25)) + (col > 25 ? Math.floor(col / 25) : '') : '';
    const members = [];
    for (let n = start, k = 1, p = parent; n; n = kids.get(n.id)?.[0], k++) {
      pos.set(n.id, { col, lvl: lvl + k - 1, no: col ? `${tag}${k}` : pad(k), parent: p, split: k === 1 && parent != null });
      members.push(n);
      p = n.id;
    }
    for (const m of members.reverse()) for (const b of (kids.get(m.id) || []).slice(1)) line(b, pos.get(m.id).lvl + 1, m.id);
  };
  if (root) line(root, 1, null);
  const maxLvl = Math.max(0, ...[...pos.values()].map((p) => p.lvl));
  return { pos, kids, cols: nextCol, maxLvl, root: root?.id ?? null };
}
function netLayout() {
  syncTree();
  return treeLayout(state.floors);
}
const floorNo = (fid) => netLayout().pos.get(fid)?.no ?? String(floorIndex(fid) + 1);
/** The floor the board shows: the GM's selection, in the player window the runner's floor. */
let playerPick = null;
function viewFloorId() {
  const has = (id) => id && state.floors.some((f) => f.id === id);
  if (IS_PLAYER) return has(playerPick) ? playerPick : has(state.runnerFloor) ? state.runnerFloor : state.floors[0]?.id ?? null;
  return has(ui.selected) ? ui.selected : has(state.runnerFloor) ? state.runnerFloor : state.floors[0]?.id ?? null;
}
function inUse(name) {
  let n = state.programs.filter((p) => p.name === name).length;
  for (const f of state.floors) n += f.cards.filter((c) => c.name === name).length;
  return n;
}
const rememberedMax = (name) => rezMemory[norm(name)] ?? cardStats[norm(name)]?.rez ?? null;

/* ---------- factories ---------- */
function newArchCard(name) {
  const m = rememberedMax(name);
  return { uid: uid(), name, revealed: false, derezzed: false, interacted: false, rez: m, rezMax: m, dv: null, note: '' };
}
function newProgram(name) {
  const m = rememberedMax(name);
  return { uid: uid(), name, rezzed: false, derezzed: false, used: false, spent: false, rez: m, rezMax: m };
}
/** A program without a card in the deck (own program, hardware …): a red pixel "?" card, values edited by hand. */
function newOwnProgram(o) {
  const x = typeof o === 'string' ? { name: o } : o || {};
  const kind = x.kind === 'ice' || x.kind === 'hw' ? x.kind : 'program';
  const num = (v) => (v == null || v === '' || !Number.isFinite(+v) ? null : Math.max(0, Math.round(+v)));
  const rez = kind === 'hw' ? 0 : num(x.rez);
  const stats = kind === 'hw' ? {} : { atk: num(x.atk), def: num(x.def), ...(kind === 'ice' ? { per: num(x.per), spd: num(x.spd) } : {}) };
  return { ...newProgram(String(x.name || '?').trim() || '?'), own: true, kind, cls: x.cls || '', stats, rez, rezMax: rez };
}
/** Card face for own programs: dark card, red frame, a pixel question mark. */
const OWN_CARD = (() => {
  const px = ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'];
  const s = 12, x0 = 150 / 2 - 2.5 * s, y0 = 210 / 2 - 3.5 * s - 6;
  const cells = px.flatMap((r, y) => [...r].map((ch, x) => (ch === '#' ? `<rect x="${x0 + x * s}" y="${y0 + y * s}" width="${s - 1}" height="${s - 1}"/>` : ''))).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 210" width="750" height="1050" shape-rendering="crispEdges"><rect width="150" height="210" rx="8" fill="#0b0d12"/>`
    + `<rect x="5" y="5" width="140" height="200" rx="6" fill="none" stroke="#ff2a3d" stroke-width="3"/>`
    + `<g fill="#ff2a3d">${cells}</g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
})();
const cardUrl = (c) => (c?.own ? OWN_CARD : info(c?.name).url);
const OWN_STATS = { program: [['atk', 'stATK'], ['def', 'stDEF']], ice: [['per', 'stPER'], ['spd', 'stSPD'], ['atk', 'stATK'], ['def', 'stDEF']], hw: [] };
/** Own program values: inputs for the GM, plain numbers otherwise. */
function ownStatsHTML(p, edit) {
  const rows = OWN_STATS[p.kind] || OWN_STATS.program;
  if (!rows.length) return '';
  return `<div class="stats own-st">${rows.map(([k, l]) => (edit
    ? `<label>${abbr(l)}<input class="num" type="number" min="0" data-field="st:${k}" value="${p.stats?.[k] ?? ''}" placeholder="–" aria-label="${esc(t(ABBR_FULL[l]))}"></label>`
    : `<span>${abbr(l)}<b>${p.stats?.[k] ?? '–'}</b></span>`)).join('')}</div>`;
}
function newFloor(parent) { return { id: uid(), label: '', cards: [], parent }; } // parent undefined: on top of the main line

/* =========================================================
   ACTIONS
   ========================================================= */
/** asProgram: a card whose type is not read yet ("Sonstige") can still go on the Cyberdeck. */
function addCard(name, targetFid, asProgram = false) {
  const c = info(name);
  if (c.kind === 'program' || (asProgram && c.group === 'other')) {
    mutate(() => { state.programs.push(newProgram(name)); }, t('logInstalled', { name }));
    return;
  }
  mutate(() => {
    let f = state.floors.find((x) => x.id === (targetFid || ui.selected));
    if (!f) {
      f = state.floors[state.floors.length - 1];
      if (!f) { f = newFloor(); state.floors.push(f); }
      ui.selected = f.id; saveUI();
    }
    const card = newArchCard(name);
    // Demons sit on top of the Control Node of their floor: put them right after it
    if (c.kind === 'demon') {
      const ci = f.cards.findIndex((x) => x.name === 'Control Node');
      f.cards.splice(ci > -1 ? ci + 1 : f.cards.length, 0, card);
    } else f.cards.push(card);
  }, () => t('logToFloor', { name, n: floorNo(ui.selected) }));
}

function moveCard(id, fid) {
  const hit = findCard(id);
  const to = state.floors.find((f) => f.id === fid);
  if (!hit || !to || hit.floor === to) return;
  mutate(() => {
    hit.floor.cards.splice(hit.index, 1);
    to.cards.push(hit.card);
  }, t('logToFloor', { name: cardName(hit.card.name), n: floorNo(fid) }));
}

const A = {
  /* header */
  'undo': () => undo(),
  'next-turn': () => mutate(() => {
    state.turn++;
    state.programs.forEach((p) => { p.used = false; });
    const na = netAct(); na.n = na.max; // a new turn brings the NET actions back
  }, () => t('logTurn', { n: state.turn })),
  'reveal-all': () => mutate(() => state.floors.forEach((f) => f.cards.forEach((c) => (c.revealed = true))), t('logRevealAll')),
  'hide-all': () => mutate(() => state.floors.forEach((f) => f.cards.forEach((c) => (c.revealed = false))), t('logHideAll')),
  'toggle-menu': () => { $('#sysMenu').hidden = !$('#sysMenu').hidden; },
  'open-player': () => {
    window.open(location.pathname + location.search + '#player', 'netrun-player', 'width=1280,height=800');
    if (!localStorage.getItem('netrun-gm:cached')) toast(t('playerHint'));
  },
  'export': () => {
    const blob = new Blob([JSON.stringify({ app: 'netrun-gm', version: 1, state }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `netrun-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  'import': () => $('#importInput').click(),
  'reset-run': () => {
    if (!confirm(t('confirmReset'))) return;
    mutate(() => {
      state.floors.forEach((f) => f.cards.forEach((c) => Object.assign(c, { revealed: false, derezzed: false, interacted: false, rez: c.rezMax })));
      state.programs.forEach((p) => Object.assign(p, { rezzed: false, derezzed: false, used: false, spent: false, rez: p.rezMax }));
      state.turn = 1; state.runnerFloor = null;
    }, t('logReset'));
  },
  'clear-all': () => {
    if (!confirm(t('confirmClear'))) return;
    mutate(() => { const keep = [state.shareDV, state.shareNotes, state.shareNA, state.netAct.max]; state = blankState(); [state.shareDV, state.shareNotes, state.shareNA, state.netAct.max] = keep; state.netAct.n = state.netAct.max; }, t('logClear'));
  },
  'eject': async () => {
    if (!confirm(t('confirmEject'))) return;
    await idbDel('zip');
    localStorage.removeItem('netrun-gm:cached');
    location.reload();
  },
  'clear-log': () => mutate(() => { state.log = []; }),
  'ocr': () => runOCR(true),
  'na': (el) => mutate(() => { const na = netAct(); na.n = Math.max(0, Math.min(na.max, na.n + +el.dataset.d)); }),
  'na-reset': () => mutate(() => { const na = netAct(); na.n = na.max; }),
  'toggle-deck': () => {
    ui.deckCollapsed = !ui.deckCollapsed; saveUI();
    $('#deckPanel').classList.toggle('collapsed', ui.deckCollapsed);
    $('#deckToggle').textContent = ui.deckCollapsed ? '▴' : '▾';
  },

  /* library */
  'add': (el) => addCard(el.dataset.name),

  /* floors */
  // "+ Ebene": on top of the line the selected floor is in
  'add-floor': () => mutate(() => {
    const sel = state.floors.some((f) => f.id === ui.selected) ? ui.selected : null;
    const f = newFloor(sel ? lineTop(sel) : undefined);
    state.floors.push(f); ui.selected = f.id; saveUI();
  }, () => t('logFloorAdded', { n: floorNo(ui.selected) })),
  'floor-del': (el, id, fid) => {
    const i = floorIndex(fid);
    if (i < 0) return;
    const no = floorNo(fid);
    if (state.floors[i].cards.length && !confirm(t('confirmFloorDel', { n: no, c: state.floors[i].cards.length }))) return;
    mutate(() => {
      const [f] = state.floors.splice(i, 1);
      // the floors on top of it move down onto its parent, in the same place among its siblings
      const kids = state.floors.filter((x) => x.parent === f.id);
      state.floors = state.floors.filter((x) => x.parent !== f.id);
      let at = Math.min(i, state.floors.length);
      if (f.parent == null && kids.length) { kids[0].parent = null; kids.slice(1).forEach((k) => (k.parent = kids[0].id)); }
      else kids.forEach((k) => (k.parent = f.parent));
      state.floors.splice(at, 0, ...kids);
      if (state.runnerFloor === fid) state.runnerFloor = null;
      if (ui.selected === fid) { ui.selected = f.parent ?? kids[0]?.id ?? state.floors[0]?.id ?? null; saveUI(); }
    }, t('logFloorDel', { n: no }));
  },
  'floor-reveal': (el, id, fid) => {
    const f = state.floors[floorIndex(fid)];
    const to = !f.cards.every((c) => c.revealed);
    mutate(() => f.cards.forEach((c) => (c.revealed = to)), t(to ? 'logFloorRevealed' : 'logFloorHidden', { n: floorNo(fid) }));
  },
  'runner-here': (el, id, fid) => mutate(() => {
    state.runnerFloor = state.runnerFloor === fid ? null : fid;
  }, () => (state.runnerFloor ? t('logRunnerIn', { n: floorNo(fid) }) : t('logRunnerOut'))),

  /* architecture cards */
  'reveal': (el, id) => { const { card } = findCard(id); mutate(() => (card.revealed = !card.revealed), t(card.revealed ? 'logCardHidden' : 'logCardRevealed', { name: cardName(card.name) })); },
  'derez': (el, id) => {
    const { card } = findCard(id);
    mutate(() => {
      card.derezzed = !card.derezzed;
      if (card.derezzed) { card.revealed = true; if (card.rezMax != null) card.rez = 0; }
      else if (card.rezMax != null && !card.rez) card.rez = card.rezMax;
    }, () => t(card.derezzed ? 'logDerezzed' : 'logReactivated', { name: cardName(card.name) }));
  },
  'interact': (el, id) => {
    const { card } = findCard(id);
    mutate(() => { card.interacted = !card.interacted; if (card.interacted) card.revealed = true; },
      () => t(card.interacted ? 'logInteractOk' : 'logInteractUndo', { name: cardName(card.name), act: actLabel(card.name) }));
  },
  'remove': (el, id) => {
    const hit = findCard(id);
    mutate(() => hit.floor.cards.splice(hit.index, 1), t('logRemoved', { name: cardName(hit.card.name), n: floorNo(hit.floor.id) }));
  },
  'dv': (el, id) => {
    const { card } = findCard(id);
    const v = +el.dataset.v;
    mutate(() => { card.dv = card.dv === v ? null : v; });
  },
  'rez-dec': (el, id) => changeRez(id, -1),
  'rez-inc': (el, id) => changeRez(id, +1),

  /* programs (the status dropdown is handled in the change listener: setProgStatus) */
  'p-rez': (el, id) => {
    const p = findProg(id);
    mutate(() => {
      if (p.rezzed) { p.rezzed = false; p.derezzed = false; }
      else { p.rezzed = true; p.spent = false; p.used = false; }
    }, t(p.rezzed ? 'logPDeact' : 'logPRez', { name: cardName(p.name) }));
  },
  'p-derez': (el, id) => {
    const p = findProg(id);
    mutate(() => { p.derezzed = !p.derezzed; if (p.derezzed) { p.rezzed = true; if (p.rezMax != null) p.rez = 0; } else if (p.rezMax != null && !p.rez) p.rez = p.rezMax; },
      () => t(p.derezzed ? 'logPDerez' : 'logPUnderez', { name: cardName(p.name) }));
  },
  'p-used': (el, id) => {
    const p = findProg(id);
    mutate(() => { p.used = !p.used; }, p.used ? null : t('logPUsed', { name: cardName(p.name), n: state.turn }));
  },
  'p-spent': (el, id) => {
    const p = findProg(id);
    mutate(() => {
      p.spent = !p.spent;
      if (p.spent) { p.rezzed = false; p.derezzed = false; p.used = false; }
    }, () => t(p.spent ? 'logPSpent' : 'logPAvail', { name: cardName(p.name) }));
  },
  'p-destroy': (el, id) => {
    const p = findProg(id);
    mutate(() => { state.programs = state.programs.filter((x) => x !== p); }, t('logPDestroyed', { name: cardName(p.name) }));
  },

  /* misc */
  'zoom': (el, id) => {
    const c = id && (findCard(id)?.card || findProg(id));
    if (!c) return;
    const hidden = (ui.playerView || IS_PLAYER) && (c.revealed === false || c.spent);
    $('#zoomImg').src = hidden ? deck.back : cardUrl(c);
    $('#zoomCap').textContent = hidden ? t('hidden') : cardName(c.name);
    $('#zoom').hidden = false;
  },
};

function changeRez(id, d) {
  const c = findCard(id)?.card || findProg(id);
  if (!c) return;
  if (c.rezMax == null) return toast(t('needMax'));
  mutate(() => {
    c.rez = clamp((c.rez ?? c.rezMax) + d, 0, c.rezMax);
    autoDerez(c);
  });
}
function autoDerez(c) {
  if (c.rez === 0 && !c.derezzed) {
    c.derezzed = true;
    if ('revealed' in c) c.revealed = true; else c.rezzed = true;
    log(t('logAutoDerez', { name: cardName(c.name) }));
  }
}

/* =========================================================
   OCR — read the printed stat boxes from the user's card images
   The card layout is fixed, so only the number boxes are cropped
   (fractions of the card image) and read with a digits-only whitelist.
   ========================================================= */
const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
const row = (k, x0, x1) => ({ k, x0, x1, y0: 0.776, y1: 0.851 });
const LAYOUTS = {
  ice: [row('per', 0.114, 0.261), row('spd', 0.276, 0.416), row('atk', 0.43, 0.57), row('def', 0.585, 0.725), row('rez', 0.739, 0.886)],
  program: [row('atk', 0.114, 0.366), row('def', 0.381, 0.619), row('rez', 0.634, 0.886)],
  demon: [
    { k: 'rez', x0: 0.11, x1: 0.496, y0: 0.57, y1: 0.672 },
    { k: 'iface', x0: 0.514, x1: 0.884, y0: 0.57, y1: 0.672 },
    { k: 'actions', x0: 0.11, x1: 0.496, y0: 0.748, y1: 0.816 },
    { k: 'combat', x0: 0.514, x1: 0.884, y0: 0.748, y1: 0.816 },
  ],
};
/** Value labels in the language of the page (German book: WAH TEM ANG VER ITG; Interface, NET-Aktionen, Kampfwert). */
const STAT_LABELS = {
  ice: [['per', 'stPER'], ['spd', 'stSPD'], ['atk', 'stATK'], ['def', 'stDEF']],
  program: [['atk', 'stATK'], ['def', 'stDEF']],
  demon: [['iface', 'stIF'], ['actions', 'stNA'], ['combat', 'stCN']],
};
/** Card class in the language of the page. */
const grpLabel = (g) => (g?.id && g.id !== 'other' ? t('grp_' + g.id.replace('-', '')) : g?.label) || t('groupOther');
function layoutFor(c) {
  if (c.group === 'other') return null;
  return c.kind === 'ice' ? 'ice' : c.kind === 'program' ? 'program' : c.kind === 'demon' ? 'demon' : null;
}
function statLine(name) {
  const c = info(name);
  const lay = layoutFor(c);
  const st = cardStats[norm(name)];
  if (!lay || !st) return '';
  const parts = STAT_LABELS[lay].filter(([k]) => st[k] != null)
    .map(([k, l, tk]) => `<span>${abbr(l)}<b>${st[k]}</b></span>`);
  return parts.length ? `<div class="stats">${parts.join('')}</div>` : '';
}

function loadScript(src) {
  if (typeof Tesseract !== 'undefined') return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error(t('ocrNoLib')));
    document.head.appendChild(s);
  });
}
function loadImg(url) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
}
/** Crop one stat box, scale it up and turn it into clean black-on-white. */
function cropBox(img, b, targetH = 90) {
  const W = img.naturalWidth, H = img.naturalHeight;
  const ix = (b.x1 - b.x0) * 0.08, iy = (b.y1 - b.y0) * 0.08;
  const sx = (b.x0 + ix) * W, sy = (b.y0 + iy) * H;
  const sw = (b.x1 - b.x0 - 2 * ix) * W, sh = (b.y1 - b.y0 - 2 * iy) * H;
  const scale = targetH / sh, pad = 20;
  const c = document.createElement('canvas');
  c.width = Math.round(sw * scale) + pad * 2; c.height = Math.round(sh * scale) + pad * 2;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, sx, sy, sw, sh, pad, pad, sw * scale, sh * scale);
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const dark = Math.max(d.data[i], d.data[i + 1], d.data[i + 2]) < 120 && d.data[i + 3] > 128;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = dark ? 0 : 255; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}
function setOcrStatus(msg) {
  const el = $('#ocrStatus');
  if (!el) return;
  el.textContent = msg; el.hidden = !msg;
}

/* No single Tesseract setting reads every box reliably (lone 0s and 6s
   get dropped), so each box is read with several scale/mode passes
   and a value is accepted once two passes agree. */
const OCR_PASSES = [[30, '7'], [90, '8'], [30, '10'], [90, '13'], [60, '8'], [45, '6']];
async function readBox(worker, img, b) {
  const votes = new Map();
  for (const [h, psm] of OCR_PASSES) {
    await worker.setParameters({ tessedit_char_whitelist: '0123456789', tessedit_pageseg_mode: psm });
    const { data } = await worker.recognize(cropBox(img, b, h));
    const v = parseInt(String(data.text || '').replace(/\D/g, ''), 10);
    if (!Number.isFinite(v) || v > 99) continue;
    const n = (votes.get(v) || 0) + 1;
    if (n >= 2) return v;
    votes.set(v, n);
  }
  return null; // no agreement: leave it for the GM to enter
}

/* Card type: the line under the name ("Booster", "Defender", "Attacker (Anti-Program)",
   "Black ICE (Anti-Personnel)", "Demon"). Floor cards have no such line but DV boxes. */
const TYPE_BOX = { x0: 0.065, x1: 0.62, y0: 0.083, y1: 0.135 };
const DV_BOX = { x0: 0.12, x1: 0.49, y0: 0.58, y1: 0.73 };
function groupFromText(s) {
  const x = String(s || '').toLowerCase().replace(/[^a-z() -]/g, '');
  // tolerant: OCR sometimes drops or swaps a letter ("Anti-Progrom")
  const side = /pers|sonn/.test(x) ? 'pers' : /pr.gr|gram/.test(x) ? 'prog' : null;
  if (/dem.n|emon/.test(x)) return 'demon';
  if (/b.?oster|ooster/.test(x)) return 'booster';
  if (/defen|efend/.test(x)) return 'defender';
  if (/attack|ttack|tacker/.test(x) && side) return `atk-${side}`;
  if (/ice/.test(x) && side) return `ice-${side}`;
  return null;
}
async function readType(worker, img) {
  await worker.setParameters({ tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz()- ', tessedit_pageseg_mode: '7' });
  for (const h of [44, 64, 32]) {
    const { data } = await worker.recognize(cropBox(img, TYPE_BOX, h));
    const g = groupFromText(data.text);
    if (g) return g;
  }
  await worker.setParameters({ tessedit_char_whitelist: 'DV0123456789', tessedit_pageseg_mode: '7' });
  const { data } = await worker.recognize(cropBox(img, DV_BOX, 70));
  return /DV\s*\d/i.test(data.text || '') ? 'floor' : 'other';
}
function applyTypes() {
  for (const c of deck.cards.values()) {
    c.group = CATALOG_N[norm(c.name)]?.group || cardTypes[norm(c.name)] || 'other';
    c.kind = GROUPS.find((g) => g.id === c.group).kind;
  }
}

let ocrBusy = false;
async function runOCR(force = false) {
  if (ocrBusy || IS_PLAYER) return;
  const untyped = [...deck.cards.values()].filter((c) => !CATALOG_N[norm(c.name)] && (force || !cardTypes[norm(c.name)]));
  if (!untyped.length && ![...deck.cards.values()].some((c) => layoutFor(c) && (force || !cardStats[norm(c.name)]))) { if (force) toast(t('ocrNothing')); return; }
  ocrBusy = true;
  setOcrStatus(t('ocrLoading'));
  let worker;
  try {
    await loadScript(TESSERACT_URL);
    worker = await Tesseract.createWorker('eng');
    let k = 0;
    for (const c of untyped) {
      setOcrStatus(t('ocrTypes', { i: ++k, n: untyped.length }));
      cardTypes[norm(c.name)] = await readType(worker, await loadImg(c.url));
    }
    if (untyped.length) {
      localStorage.setItem(LS_TYPES, JSON.stringify(cardTypes));
      applyTypes();
      render();
    }
    const todo = [...deck.cards.values()].filter((c) => layoutFor(c) && (force || !cardStats[norm(c.name)]));
    let i = 0;
    for (const c of todo) {
      setOcrStatus(t('ocrRunning', { i: ++i, n: todo.length }));
      const img = await loadImg(c.url);
      const st = {};
      for (const b of LAYOUTS[layoutFor(c)]) st[b.k] = await readBox(worker, img, b);
      cardStats[norm(c.name)] = st;
    }
    localStorage.setItem(LS_STATS, JSON.stringify(cardStats));
    // fill REZ on cards that are already on the table without a value
    const fill = (x) => {
      if (x.rezMax != null) return;
      const m = rememberedMax(x.name);
      if (m != null) { x.rezMax = m; if (x.rez == null) x.rez = m; }
    };
    state.floors.forEach((f) => f.cards.forEach(fill));
    state.programs.forEach(fill);
    log(t('logOcr', { n: todo.length || untyped.length }));
    save(); render();
    toast(t('ocrDone', { n: todo.length || untyped.length }));
  } catch (e) {
    console.error(e);
    toast(t('ocrFail', { m: e.message || e }), true);
  } finally {
    if (worker) worker.terminate().catch(() => {});
    ocrBusy = false;
    setOcrStatus('');
  }
}

/* =========================================================
   RENDER
   ========================================================= */
const pv = () => ui.playerView || IS_PLAYER;

function render() {
  document.documentElement.style.setProperty('--cw', ui.cw + 'px');
  document.body.classList.toggle('player-view', pv());
  $('#turnNum').textContent = pad(state.turn);
  $('#playerViewToggle').checked = ui.playerView;
  $('#shareDvToggle').checked = state.shareDV;
  $('#shareNotesToggle').checked = !!state.shareNotes;
  $('#shareNaToggle').checked = !!state.shareNA;
  $('#sizeSlider').value = ui.cw;
  const rn = $('#runnerName');
  if (document.activeElement !== rn) rn.value = state.runner || '';
  const tag = $('#modeTag');
  tag.textContent = t(IS_PLAYER ? 'modePlayerWin' : ui.playerView ? 'modePlayerView' : 'modeGM');
  tag.classList.toggle('player', pv());
  renderLibrary();
  renderFloors();
  renderPrograms();
  renderLog();
  window.renderTerm?.();
  window.DeckTerm?.render(); // the terminal (if open) follows every change
}

function renderLibrary() {
  if (IS_PLAYER) return;
  const q = norm(ui.filter || '');
  const html = GROUPS.map((g) => {
    const cards = [...deck.cards.values()].filter((c) => c.group === g.id && (!q || norm(c.name).includes(q) || norm(cardName(c.name)).includes(q)));
    if (!cards.length) return '';
    cards.sort((a, b) => cardName(a.name).localeCompare(cardName(b.name)));
    return `<div class="lib-group"><h4><i style="background:${g.bar}"></i>${esc(grpLabel(g))}</h4><div class="lib-grid">${
      cards.map((c) => {
        const used = inUse(c.name);
        return `<div role="button" tabindex="0" class="lib-card" data-act="add" data-name="${esc(c.name)}" draggable="true"
          title="${esc(t('libAvail', { name: cardName(c.name), n: used }))}">
          <img src="${c.url}" alt="" loading="lazy">${used ? `<span class="avail">${used}×</span>` : ''}<span class="lname">${esc(cardName(c.name))}</span></div>`;
      }).join('')}</div></div>`;
  }).join('');
  $('#library').innerHTML = html || `<p class="panel-hint">${esc(t('libNoMatch'))}</p>`;
}

function rezHTML(c, showNumbers = true) {
  if (c.rezMax === 0) return ''; // e.g. Attacker Programs: no REZ to track
  const pct = c.rezMax ? clamp((c.rez ?? 0) / c.rezMax * 100, 0, 100) : 0;
  const bar = `<div class="rezbar ${pct > 0 && pct <= 34 ? 'low' : ''}"><i style="width:${pct}%"></i></div>`;
  if (!showNumbers) return c.rezMax ? bar : '';
  return `<div class="rez gm-tool-lite">
      <span class="lbl">${abbr('stREZ')}</span>
      <button class="mini" data-act="rez-dec" title="−1 ${t('fREZ')}">−</button>
      <span><input class="num" type="number" min="0" data-field="rez" value="${c.rez ?? ''}" placeholder="–" aria-label="${esc(t('rezCur'))}"><span class="sep">/</span><input class="num" type="number" min="0" data-field="rezMax" value="${c.rezMax ?? ''}" placeholder="?" title="${esc(t('tRezMax'))}" aria-label="${esc(t('rezMaxAria'))}"></span>
      <button class="mini" data-act="rez-inc" title="+1 ${t('fREZ')}">+</button>
    </div>${bar}`;
}

function renderFloors() {
  const P = pv();
  const total = state.floors.reduce((n, f) => n + f.cards.length, 0);
  const shown = state.floors.reduce((n, f) => n + f.cards.filter((c) => c.revealed).length, 0);
  $('#archMeta').textContent = state.floors.length ? t('archMeta', { f: state.floors.length, r: shown, t: total }) : '';

  const L = netLayout();
  const box = $('#floors');
  const f = state.floors.find((x) => x.id === viewFloorId());
  if (!f) { box.innerHTML = ''; return; }
  const runner = state.runnerFloor === f.id;
  const sel = !P && ui.selected === f.id;
  const p = L.pos.get(f.id);
  const cards = f.cards.map((c) => archCardHTML(c, P)).join('');
  // jump to the floors next to this one
  const go = (id, arrow) => `<button class="mini fnav" data-act="nm-go" data-fid="${id}" title="${esc(t('nmGo', { n: L.pos.get(id).no }))}">${arrow} ${L.pos.get(id).no}</button>`;
  const up = (L.kids.get(f.id) || []).map((k) => go(k.id, '▲')).join('');
  const down = p.parent ? go(p.parent, '▼') : '';
  box.innerHTML = `<div class="floor ${sel ? 'selected' : ''} ${runner ? 'runner' : ''} ${p.col ? 'in-branch' : ''}" data-fid="${f.id}">
      <div class="floor-side">
        <div class="floor-no"><small>${t('floorWord')}</small>${p.no}</div>
        ${runner ? '<span class="runner-chip">▶ NETRUNNER</span>' : ''}
        ${P ? (f.label ? `<span class="floor-label">${esc(f.label)}</span>` : '')
            : `<input class="floor-name" data-field="label" value="${esc(f.label)}" placeholder="${esc(t('floorNotePh'))}">`}
        <div class="floor-nav">${up ? `<span>${up}</span>` : ''}${down ? `<span>${down}</span>` : ''}</div>
        <div class="floor-actions gm-tool">
          <button class="mini ${runner ? 'on' : ''}" data-act="runner-here" title="${esc(t('tRunner'))}">▶</button>
          <button class="mini" data-act="floor-reveal" title="${esc(t('tFloorReveal'))}">◉</button>
          <button class="mini warn" data-act="floor-del" title="${esc(t('tFloorDel'))}">✕</button>
        </div>
      </div>
      <div class="floor-cards">${cards}</div>
    </div>`;
}

function archCardHTML(c, P) {
  const i = info(c.name);
  const isFloor = i.kind === 'floor';
  const hiddenForPlayer = P && !c.revealed;
  const src = hiddenForPlayer ? deck.back : i.url;
  const rot = (c.derezzed ? 180 : 0) + (c.interacted ? 90 : 0);
  const side = c.interacted;
  const cls = [!c.revealed && !P ? 'gm-hidden' : '', c.derezzed ? 'derezzed' : ''].join(' ');
  let stamp = '';
  if (!hiddenForPlayer) {
    if (c.derezzed) stamp = `<span class="stamp red">${t('stampDerez')}</span>`;
    else if (c.interacted) stamp = `<span class="stamp green">${esc(actLabel(c.name).toUpperCase())}</span>`;
  }
  const dvVisible = isFloor && c.dv && (!P || state.shareDV) && !hiddenForPlayer;
  const token = dvVisible ? `<span class="dv-token dv-${c.dv}"></span>` : '';

  let meta = '';
  if (!P) {
    if (isFloor) {
      meta = `<div class="dvs">${[6, 8, 10, 12].map((v) => `<button class="mini ${c.dv === v ? 'on' : ''}" data-act="dv" data-v="${v}" title="${esc(t('tDv'))}: ${esc(t('fDV'))} ${v}">${esc(t('stDV'))}${v}</button>`).join('')}</div>
        ${termNoteHTML(c, true)}`;
    } else meta = rezHTML(c);
  } else if (!isFloor && c.revealed) meta = rezHTML(c, false);
  // data notes (passwords, file contents …) for the players, once the GM shares them and the card is revealed
  else if (isFloor && state.shareNotes && !hiddenForPlayer && c.note?.trim()) meta = termNoteHTML(c);

  const tools = P ? '' : `<div class="tools">
      <button class="mini ${c.revealed ? '' : 'on'}" data-act="reveal" title="${esc(t(c.revealed ? 'tRevealOpen' : 'tRevealHidden'))}">${c.revealed ? '◉' : '◌'}</button>
      ${isFloor
        ? `<button class="mini ${c.interacted ? 'on' : ''}" data-act="interact" title="${esc(t('tInteract', { act: actLabel(c.name) }))}">⤾ ${esc(actLabel(c.name, 'actionShort'))}</button>`
        : `<button class="mini ${c.derezzed ? 'on' : ''}" data-act="derez" title="${esc(t('tDerez'))}">⟲ Derez</button>`}
      <button class="mini warn" data-act="remove" title="${esc(t('tRemove'))}">✕</button>
    </div>`;

  return `<div class="slot ${side ? 'side' : ''}" data-uid="${c.uid}" ${P ? '' : 'draggable="true"'}>
    <div class="cardbox" data-act="zoom"><div class="card ${cls}" style="--rot:${rot}deg"><img src="${src}" alt="${hiddenForPlayer ? esc(t('altHidden')) : esc(cardName(c.name))}">${token}</div>${stamp}</div>
    <span class="cname">${hiddenForPlayer ? '???' : esc(cardName(c.name))}</span>
    ${P ? '' : statLine(c.name)}${meta}${tools}
  </div>`;
}

/** A shared data note in the player view: green console output ("cat password.dat"). */
function termNoteHTML(c, gm = false) {
  // the small console shows only the first line; the rest is in the full view (players) or the editor (GM)
  const file = cardFile(c.name);
  const lines = (c.note || '').trim().split('\n').filter((l) => l.trim());
  const more = lines.length > 1 ? `<span class="term-more">+${lines.length - 1}</span>` : '';
  const first = lines.length
    ? `<div class="term-l term-first"><span class="term-txt">${esc(lines[0])}</span>${more}</div>`
    : `<div class="term-l term-first term-empty"><span class="term-txt">${esc(t('termEmptyGM'))}</span></div>`;
  const act = gm ? 'note-edit' : 'term-open';
  const tip = gm ? t('tNoteEdit') : t('tTermOpen');
  return `<div class="term-note ${gm ? 'term-gm' : ''}" role="button" tabindex="0" data-act="${act}" title="${esc(tip)}" aria-label="${esc(cardName(c.name))}: ${esc(tip)}"><div class="term-cmd">$ ${gm ? 'nano' : 'cat'} ${esc(file)}.dat</div>${first}</div>`;
}

/* ---------- program status: one value instead of four flags ---------- */
const PROG_STATUS = ['row', 'rez', 'used', 'derez', 'spent'];
const progStatus = (p) => (p.spent ? 'spent' : p.derezzed ? 'derez' : p.used ? 'used' : p.rezzed ? 'rez' : 'row');
function setProgStatus(p, s) {
  const was = progStatus(p);
  if (!PROG_STATUS.includes(s) || s === was) return;
  mutate(() => {
    if (was === 'derez' && p.rezMax != null && !p.rez) p.rez = p.rezMax; // back up: full REZ again
    Object.assign(p, { rezzed: s === 'rez' || s === 'used' || s === 'derez', used: s === 'used', derezzed: s === 'derez', spent: s === 'spent' });
    if (s === 'derez' && p.rezMax != null) p.rez = 0;
  }, () => (s === 'row' ? t(was === 'spent' ? 'logPAvail' : 'logPDeact', { name: cardName(p.name) })
    : t({ rez: 'logPRez', used: 'logPUsed', derez: 'logPDerez', spent: 'logPSpent' }[s], { name: cardName(p.name), n: state.turn })));
}

/** NET actions left this turn: the GM counts them down, the players see them when shared. */
function netAct() {
  const na = (state.netAct ||= { n: 3, max: 3 });
  na.max = Math.max(1, Math.min(9, +na.max || 3));
  na.n = Math.max(0, Math.min(na.max, Number.isFinite(+na.n) ? +na.n : na.max));
  return na;
}
function renderNetAct() {
  const el = $('#naCtr');
  const P = pv();
  el.hidden = P && !state.shareNA;
  if (el.hidden) return void (el.innerHTML = '');
  const na = netAct();
  const pips = Array.from({ length: na.max }, (_, i) => `<i class="${i < na.n ? 'on' : ''}"></i>`).join('');
  el.innerHTML = `<span class="na-l">${esc(t('naTitle'))}</span>
    <button class="mini gm-tool" data-act="na" data-d="-1" title="${esc(t('tNaDec'))}" aria-label="${esc(t('tNaDec'))}">−</button>
    <span class="na-pips" aria-hidden="true">${pips}</span><b class="${na.n ? '' : 'bad'}">${na.n}/${na.max}</b>
    <button class="mini gm-tool" data-act="na" data-d="1" title="${esc(t('tNaInc'))}" aria-label="${esc(t('tNaInc'))}">+</button>
    <button class="mini gm-tool" data-act="na-reset" title="${esc(t('tNaReset'))}" aria-label="${esc(t('tNaReset'))}">↺</button>
    <input class="na-max gm-tool" id="naMax" type="number" min="1" max="9" value="${na.max}" title="${esc(t('tNaMax'))}" aria-label="${esc(t('tNaMax'))}">`;
}

function renderPrograms() {
  renderNetAct();
  const P = pv();
  const active = state.programs.filter((p) => p.rezzed && !p.derezzed).length;
  $('#deckMeta').textContent = state.programs.length
    ? `${state.runner ? state.runner + ' · ' : ''}${t('deckMeta', { n: state.programs.length, a: active })}`
    : (state.runner || '');
  $('#programRow').innerHTML = state.programs.map((p) => {
    const i = info(p.name);
    const rot = (p.derezzed ? 180 : 0) + (p.used || p.spent ? 90 : 0);
    const side = p.used || p.spent;
    const src = p.spent ? deck.back : p.own ? OWN_CARD : i.url;
    let stamp = '';
    if (p.derezzed) stamp = `<span class="stamp red">${t('stampDerez')}</span>`;
    else if (p.spent) stamp = `<span class="stamp yellow">${t('stampSpent')}</span>`;
    else if (p.used) stamp = `<span class="stamp yellow">${t('stampUsed')}</span>`;
    const st = progStatus(p);
    // every column has the same five rows (card, name, stats, REZ, status), so all programs line up
    const tools = P
      ? `<div class="p-tools"><span class="p-st st-${st}">${esc(t('pst_' + st))}</span></div>`
      : `<div class="p-tools">
        <select class="p-status st-${st}" data-field="pstatus" title="${esc(t('tPStatus'))}" aria-label="${esc(t('tPStatus'))}">
          ${PROG_STATUS.map((s) => `<option value="${s}" ${s === st ? 'selected' : ''}>${esc(t('pst_' + s))}</option>`).join('')}
        </select>
        <button class="mini warn" data-act="p-destroy" title="${esc(t('tPDestroy'))}" aria-label="${esc(t('tPDestroy'))}">✕</button>
      </div>`;
    return `<div class="pcol st-${st} ${p.rezzed ? 'up' : ''}">
      <div class="slot ${side ? 'side' : ''} ${p.rezzed && !p.derezzed ? 'active' : ''}" data-uid="${p.uid}">
        <div class="cardbox" data-act="zoom"><div class="card ${p.derezzed ? 'derezzed' : ''}" style="--rot:${rot}deg"><img src="${src}" alt="${esc(cardName(p.name))}"></div>${stamp}</div>
        <span class="cname">${esc(cardName(p.name))}</span>
        <div class="p-stats">${P ? '' : p.own ? ownStatsHTML(p, true) : statLine(p.name)}</div>
        <div class="p-rez">${P ? rezHTML(p, false) : rezHTML(p)}</div>
        ${tools}
      </div>
    </div>`;
  }).join('');
}

function renderLog() {
  if (IS_PLAYER) return;
  $('#logList').innerHTML = state.log.slice(0, 80).map((l) => `<li><time>${esc(l.t)}</time><span>${esc(l.msg)}</span></li>`).join('');
}

/* =========================================================
   EVENTS
   ========================================================= */
function bindEvents() {
  document.addEventListener('click', (e) => {
    const menu = $('#sysMenu');
    if (!e.target.closest('.menu')) menu.hidden = true;

    const el = e.target.closest('[data-act]');
    if (el) {
      const act = el.dataset.act;
      if (el.closest('.menu-pop')) menu.hidden = true;
      const id = el.closest('[data-uid]')?.dataset.uid;
      const fid = el.closest('[data-fid]')?.dataset.fid;
      if (el.dataset.off) return; // shown but not usable here (its hint still explains it)
      if (A[act]) A[act](el, id, fid, e);
      return;
    }
    // click empty floor area → select it as target
    const fl = e.target.closest('.floor');
    if (fl && !IS_PLAYER && !e.target.closest('input,textarea,button,select')) {
      ui.selected = fl.dataset.fid; saveUI(); renderFloors();
    }
  });

  // field edits (labels, notes, REZ numbers)
  document.addEventListener('change', (e) => {
    const el = e.target;
    const field = el.dataset.field;
    if (!field) return;
    const id = el.closest('[data-uid]')?.dataset.uid;
    const fid = el.closest('[data-fid]')?.dataset.fid;
    if (field === 'label') {
      const f = state.floors[floorIndex(fid)];
      return mutate(() => { f.label = el.value.trim(); });
    }
    const c = id && (findCard(id)?.card || findProg(id));
    if (!c) return;
    if (field === 'pstatus') return setProgStatus(c, el.value);
    if (field === 'note') return mutate(() => { c.note = el.value; });
    if (field.startsWith('st:') && c.own) {
      const k = field.slice(3), v = el.value === '' ? null : Math.max(0, Math.round(+el.value));
      return mutate(() => { c.stats = { ...(c.stats || {}), [k]: v }; });
    }
    const v = el.value === '' ? null : Math.max(0, Math.round(+el.value));
    if (field === 'rezMax') {
      mutate(() => {
        c.rezMax = v;
        if (v == null) c.rez = null;
        else if (c.rez == null || c.rez > v) c.rez = v;
        if (v != null) { rezMemory[norm(c.name)] = v; localStorage.setItem(LS_REZ, JSON.stringify(rezMemory)); }
      });
    } else if (field === 'rez') {
      mutate(() => {
        c.rez = v == null ? null : (c.rezMax != null ? Math.min(v, c.rezMax) : v);
        if (c.rezMax == null && v != null) c.rezMax = v;
        if (c.rez === 0) autoDerez(c);
      });
    }
  });

  $('#runnerName').addEventListener('change', (e) => mutate(() => { state.runner = e.target.value.trim(); }));
  $('#libSearch').addEventListener('input', (e) => { ui.filter = e.target.value; renderLibrary(); });
  $('#playerViewToggle').addEventListener('change', (e) => { ui.playerView = e.target.checked; saveUI(); render(); });
  $('#shareDvToggle').addEventListener('change', (e) => mutate(() => { state.shareDV = e.target.checked; }));
  $('#shareNotesToggle').addEventListener('change', (e) => mutate(() => { state.shareNotes = e.target.checked; }));
  $('#shareNaToggle').addEventListener('change', (e) => mutate(() => { state.shareNA = e.target.checked; }));
  $('#naCtr').addEventListener('change', (e) => {
    if (e.target.id !== 'naMax') return;
    const m = Math.max(1, Math.min(9, Math.round(+e.target.value) || 1));
    mutate(() => { const na = netAct(); na.n = Math.min(na.n, m) + Math.max(0, m - na.max); na.max = m; });
  });
  $('#sizeSlider').addEventListener('input', (e) => { ui.cw = +e.target.value; saveUI(); document.documentElement.style.setProperty('--cw', ui.cw + 'px'); });

  $('#importInput').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const s = data.state || data;
      if (!Array.isArray(s.floors) || !Array.isArray(s.programs)) throw new Error();
      mutate(() => { state = Object.assign(blankState(), s); }, t('logImported', { f: f.name }));
      toast(t('toastImported'));
    } catch { toast(t('errImport'), true); }
  });

  // zoom modal
  $('#zoom').addEventListener('click', () => { $('#zoom').hidden = true; });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { $('#zoom').hidden = true; $('#sysMenu').hidden = true; }
    if (e.key === 'Enter' && e.target.matches?.('.lib-card')) e.target.click();
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing && !IS_PLAYER) { e.preventDefault(); undo(); }
  });

  /* drag & drop */
  document.addEventListener('dragstart', (e) => {
    const lib = e.target.closest?.('.lib-card');
    const slot = e.target.closest?.('.slot[draggable="true"]');
    const node = !IS_PLAYER && !pv() && e.target.closest?.('.nm-node[draggable="true"]');
    if (node) { dragNode = node.dataset.fid; e.dataTransfer.setData('text/plain', JSON.stringify({ t: 'node', fid: dragNode })); e.dataTransfer.effectAllowed = 'move'; return; }
    dragNode = null;
    if (lib) e.dataTransfer.setData('text/plain', JSON.stringify({ t: 'lib', name: lib.dataset.name }));
    else if (slot) e.dataTransfer.setData('text/plain', JSON.stringify({ t: 'card', uid: slot.dataset.uid }));
    else return;
    e.dataTransfer.effectAllowed = 'copyMove';
  });
  let dragNode = null;
  document.addEventListener('dragend', () => { dragNode = null; });
  const dropTarget = (e) => {
    const n = e.target.closest?.('.nm-node[data-fid]');
    if (dragNode) return n && n.dataset.fid !== dragNode && !isBelow(dragNode, n.dataset.fid) ? n : null;
    return n || e.target.closest?.('.floor') || e.target.closest?.('#deckPanel');
  };
  document.addEventListener('dragover', (e) => {
    const t = dropTarget(e);
    if (!t || IS_PLAYER) return;
    e.preventDefault();
    $$('.drop-over').forEach((x) => x !== t && x.classList.remove('drop-over'));
    t.classList.add('drop-over');
  });
  document.addEventListener('dragleave', (e) => {
    const t = dropTarget(e);
    if (t && !t.contains(e.relatedTarget)) t.classList.remove('drop-over');
  });
  document.addEventListener('drop', (e) => {
    const t = dropTarget(e);
    $$('.drop-over').forEach((x) => x.classList.remove('drop-over'));
    if (!t || IS_PLAYER) return;
    e.preventDefault();
    let d; try { d = JSON.parse(e.dataTransfer.getData('text/plain')); } catch { return; }
    if (d.t === 'node') return relink(d.fid, t.dataset.fid);
    const isDeck = t.id === 'deckPanel';
    if (d.t === 'lib') {
      const k = info(d.name).kind;
      const unknown = info(d.name).group === 'other';
      if (isDeck && k !== 'program' && !unknown) return toast(t('errDeckOnly'), true);
      if (!isDeck && k === 'program') return toast(t('errArchNoProg'), true);
      if (!isDeck) { ui.selected = t.dataset.fid; saveUI(); }
      addCard(d.name, isDeck ? null : t.dataset.fid, isDeck);
    } else if (d.t === 'card' && !isDeck) moveCard(d.uid, t.dataset.fid);
  });

  // Player window: follow the GM's changes
  window.addEventListener('storage', (e) => {
    if (e.key === LS_STATE) { state = loadState(); render(); }
    if (e.key === LS_TYPES) { try { cardTypes = JSON.parse(e.newValue || '{}') || {}; } catch { cardTypes = {}; } applyTypes(); render(); }
    if (e.key === 'netrun-gm:lang' && e.newValue && e.newValue !== lang) { lang = e.newValue; applyI18n(); render(); }
  });
}

/* =========================================================
   GATE / BOOT
   ========================================================= */
function bootLine(text, cls = '') {
  const el = $('#bootLog');
  el.insertAdjacentHTML('beforeend', `<span class="${cls}">${esc(text)}</span>\n`);
}
async function typeBoot() {
  const lines = [
    ['> init netrun//gm', 'dim'],
    ['> card art not bundled. external datashard required.', ''],
    ['> waiting for deck archive ▮', ''],
  ];
  for (const [l, c] of lines) { bootLine(l, c); await new Promise((r) => setTimeout(r, 180)); }
}

function setStatus(msg, err = false) {
  const s = $('#gateStatus');
  s.textContent = msg;
  s.classList.toggle('err', err);
}

async function handleZip(file) {
  if (!file) return;
  if (!/\.zip$/i.test(file.name) && file.type !== 'application/zip') {
    setStatus(t('errZipType'), true); return;
  }
  setStatus(t('statusReading', { f: file.name }));
  bootLine(`> mount ${file.name} (${(file.size / 1048576).toFixed(1)} MB)`);
  try {
    const buf = await file.arrayBuffer();
    const r = await loadZip(buf);
    bootLine(t('bootKnown', { k: r.known, t: r.total }));
    if ($('#rememberDeck').checked) {
      await idbSet('zip', buf);
      localStorage.setItem('netrun-gm:cached', '1');
      bootLine(t('bootSaved'), 'dim');
    } else {
      await idbDel('zip');
      localStorage.removeItem('netrun-gm:cached');
    }
    setStatus(t('statusOk'));
    setTimeout(startApp, 350);
  } catch (err) {
    console.error(err);
    bootLine(t('bootError', { m: err.message || err }), 'err');
    setStatus(err.message || t('errZipRead'), true);
  }
}

function showGate() {
  $('#gate').hidden = false;
  typeBoot();
  if (IS_PLAYER) bootLine(t('bootPlayer'), 'dim');
  const dz = $('#dropZone');
  $('#zipInput').addEventListener('change', (e) => handleZip(e.target.files[0]));
  dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#zipInput').click(); } });
  ['dragenter', 'dragover'].forEach((t) => dz.addEventListener(t, (e) => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => dz.addEventListener(t, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', (e) => handleZip(e.dataTransfer.files[0]));
}

function startApp() {
  $('#gate').hidden = true;
  $('#app').hidden = false;
  if (IS_PLAYER) { document.body.classList.add('player-window'); document.title = t('titlePlayer'); }
  // drop dangling selection
  if (!state.floors.some((f) => f.id === ui.selected)) ui.selected = state.floors[0]?.id ?? null;
  bindEvents();
  if (!IS_PLAYER) setTimeout(() => runOCR(false), 400);
  $('#deckPanel').classList.toggle('collapsed', !!ui.deckCollapsed);
  $('#deckToggle').textContent = ui.deckCollapsed ? '▴' : '▾';
  render();
  const sc = $('#archScroll');
  sc.scrollTop = sc.scrollHeight; // floor 1 sits at the bottom, nearest the runner
}

// never let a stray file drop navigate away from the page
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => e.preventDefault());

// language switch (gate + app)
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  setLang(b.dataset.lang);
  if (!$('#app').hidden) render();
});

(async function init() {
  applyI18n();
  const cached = await idbGet('zip');
  if (cached) {
    try { await loadZip(cached); startApp(); return; }
    catch (e) { console.warn('Stored deck unreadable', e); await idbDel('zip'); }
  }
  if (IS_PLAYER) return showStage();
  showGate();
})();

/** Player window without a deck: no NETRUN board, just the dark stage where
    chats, pictures, QR codes and ads appear. Reloads once the GM loads a deck. */
function showStage() {
  $('#gate').hidden = true;
  $('#app').hidden = true;
  document.body.classList.add('player-view', 'player-window', 'stage');
  document.title = t('titlePlayer');
  window.addEventListener('storage', (e) => {
    if (e.key === 'netrun-gm:cached' && e.newValue) location.reload();
    if (e.key === 'netrun-gm:lang' && e.newValue && e.newValue !== lang) { lang = e.newValue; applyI18n(); }
  });
}
