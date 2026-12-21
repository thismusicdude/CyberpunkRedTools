/* NETRUN//GM: DECK//TERM, hidden in the system menu. Only with the German core rulebook scanned:
   the Interface apps, the NET action table and the list of NET actions come from it.
   The scan stays in this browser (IndexedDB "netrun-cg", shared with CHAR//GEN). */
'use strict';

let BOOK = null;
function cgDb() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('netrun-cg', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function bookGet() {
  try {
    const db = await cgDb();
    const rec = await new Promise((ok, no) => { const q = db.transaction('kv').objectStore('kv').get('data'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
    const i = rec?.data?.info?.iface;
    BOOK = rec && rec.v === CgParser.VERSION && i?.apps?.length && i?.netActs?.length ? rec.data : null;
  } catch { BOOK = null; }
  return BOOK;
}
async function bookPut(data) {
  const db = await cgDb();
  await new Promise((ok, no) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put({ v: CgParser.VERSION, data }, 'data'); tx.oncomplete = ok; tx.onerror = () => no(tx.error); });
}
let pdfLib = null;
async function pdfJs() {
  if (pdfLib) return pdfLib;
  pdfLib = await import(new URL('lib/pdf.min.mjs', location.href).href);
  pdfLib.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', location.href).toString();
  return pdfLib;
}
/** Scan PDF: read the German core rulebook right here, like CHAR//GEN does. */
function bookScan() {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.pdf,application/pdf';
  inp.addEventListener('change', async () => {
    const f = inp.files[0];
    if (!f) return;
    DeckTerm.print(`> scan ${f.name} …`, 'dim');
    try {
      const lib = await pdfJs();
      const doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise;
      let last = 0;
      const data = await CgParser.parse(doc, (p, n) => { const k = Math.floor(p / n * 10); if (k > last) { last = k; DeckTerm.print(`  ${'█'.repeat(k)}${'░'.repeat(10 - k)} ${k * 10} %`, 'dim'); } }, lib.OPS);
      doc.destroy();
      const i = data?.info?.iface;
      if (!i?.apps?.length || !i?.netActs?.length) throw new Error('no netrun chapter');
      await bookPut(data);
      BOOK = data;
      DeckTerm.print(`Grundregelwerk gelesen: ${i.apps.length} Interface-Apps, ${i.netActs.length} Einträge in der Liste der NET-Aktionen. Bleibt lokal im Browser.`, 'hot');
      DeckTerm.render();
    } catch (e) {
      console.warn(e);
      DeckTerm.print('Das ging nicht. Unterstützt wird nur das deutsche Cyberpunk-RED-Grundregelwerk als PDF.', 'bad');
    }
  });
  inp.click();
}

function netTermAdapter() {
  const iface = () => BOOK?.info?.iface || {};
  const prog = (id) => findProg(id);
  const runnerFloor = () => state.floors.find((f) => f.id === state.runnerFloor) || null;
  return {
    title: 'NETRUN//GM',
    who: () => state.runner || '',
    ready: () => !!BOOK,
    missing: 'Das Terminal braucht das deutsche Grundregelwerk. scan liest die PDF ein (Scan PDF), sie bleibt lokal im Browser.',
    scan: bookScan,
    programs: () => state.programs.map((p) => {
      const i = info(p.name);
      const kind = p.own ? p.kind : i.kind === 'ice' ? 'ice' : 'program';
      return {
        id: p.uid, name: cardName(p.name), kind,
        cls: p.own ? p.cls || t('ownProg') : grpLabel(GROUPS.find((g) => g.id === i.group)),
        status: progStatus(p), rez: p.rez, rezMax: p.rezMax ?? 0,
        stats: (p.own ? p.stats : cardStats[norm(p.name)]) || {},
      };
    }),
    setStatus: (id, s) => { const p = prog(id); if (p) setProgStatus(p, s); },
    rez: (id, v, abs) => {
      const p = prog(id);
      if (!p || p.rezMax == null) return;
      if (!abs) return changeRez(id, v);
      mutate(() => { p.rez = Math.max(0, Math.min(p.rezMax, v)); if (p.rez === 0) autoDerez(p); });
    },
    removeWord: 'entfernen', removeHelp: 'aus dem Cyberdeck entfernen', removeDone: 'aus dem Cyberdeck entfernt.',
    remove: (id) => A['p-destroy'](null, id),
    avail: () => [...deck.cards.values()].filter((c) => c.kind === 'program').map((c) => ({ id: c.name, name: cardName(c.name), hint: 'Karte ins Cyberdeck legen' })),
    install: (id) => addCard(id, null, true),
    decks: () => (typeof decks !== 'undefined' ? decks : []).map((d) => ({ id: d.id, name: d.name || t('deckUnnamed') })),
    loadDeck: (id) => loadPreset(id),
    setRunner: (name) => mutate(() => { state.runner = name; }),
    na: () => netAct(),
    naSet: (n) => mutate(() => { netAct().n = n; }),
    naMax: (m) => mutate(() => { const na = netAct(); na.n = Math.min(na.n, m) + Math.max(0, m - na.max); na.max = m; }),
    floor: () => {
      const f = runnerFloor();
      if (!f) return { name: state.netFloor || '' };
      return { no: netLayout().pos.get(f.id)?.no || '', name: f.label || '' };
    },
    floorSet: (name) => { const f = runnerFloor(); mutate(() => { if (f) f.label = name; else state.netFloor = name; }); },
    /** Moving costs no NET action: to a floor number of the map, otherwise just remember the name. */
    move: (to) => {
      const L = netLayout();
      const f = state.floors.find((x) => ntFold(L.pos.get(x.id)?.no) === ntFold(to) || (+to && +L.pos.get(x.id)?.no === +to));
      if (f) { mutate(() => { state.runnerFloor = f.id; }); return `Ebene ${L.pos.get(f.id).no}${f.label ? ' · ' + f.label : ''}`; }
      mutate(() => { const r = runnerFloor(); if (r) r.label = to.slice(0, 60); else state.netFloor = to.slice(0, 60); });
      return to;
    },
    floors: () => { const L = netLayout(); return state.floors.map((f) => L.pos.get(f.id)?.no).filter(Boolean); },
    /** Public notes of a floor: what the players see too (shared notes on revealed cards). */
    notes: (no) => {
      const L = netLayout();
      const f = state.floors.find((x) => { const n = L.pos.get(x.id)?.no; return n && (ntFold(n) === ntFold(no) || (/^\d+$/.test(no) && +n === +no)); });
      if (!f) return null;
      const res = { no: L.pos.get(f.id).no, label: f.label || '', files: [] };
      if (!state.shareNotes) return { ...res, hidden: true };
      res.files = f.cards.filter((c) => c.revealed && c.note?.trim()).map((c) => ({ name: cardFile(c.name) + '.dat', text: c.note.trim() }));
      return res;
    },
    jacked: () => !!state.netJack,
    jack: (on) => mutate(() => { state.netJack = on; }),
    turn: () => state.turn,
    nextTurn: () => A['next-turn'](),
    turnReset: () => mutate(() => {
      state.turn = 1;
      state.programs.forEach((p) => { p.used = false; });
      const na = netAct(); na.n = na.max;
    }, 'Eingeklinkt: Zug 1'),
    netActs: () => iface().netActs || [],
    apps: () => iface().apps || [],
    iface,
    rank: () => +state.ifaceRank || 4,
    setRank: (n) => mutate(() => { state.ifaceRank = n; }),
    crit: () => BOOK?.info?.crit,
    page: (n) => n - (BOOK?.info?.pageOffset || 0),
    // the players see the same terminal, read-only; its output travels with the run state
    readOnly: () => pv(),
    saveLog: (log) => { if (IS_PLAYER) return; state.termLog = log.slice(-120); save(); },
    loadLog: () => (Array.isArray(state.termLog) ? state.termLog : null),
  };
}
const ntFold = (x) => String(x ?? "").toLowerCase().trim();

/** Terminal mode (system menu switch): the terminal takes the place of the card row in the Cyberdeck panel. */
let termAd = null;
function renderTerm() {
  const on = !!state.termMode;
  const board = $('#deckBoard');
  let box = $('#deckTerm');
  if (!box && on) { box = document.createElement('div'); box.id = 'deckTerm'; box.className = 'deck-term'; board.after(box); termGrip(box); }
  if (board) board.hidden = on;
  if (box) box.hidden = !on;
  $('#deckPanel')?.classList.toggle('term-on', on);
  const tg = $('#termToggle');
  if (tg) tg.checked = on;
  if (!on) { if (termAd) { DeckTerm.close(); termAd = null; } return; }
  if (!termAd) { termAd = netTermAdapter(); DeckTerm.open(termAd, { host: box }); }
}
window.renderTerm = renderTerm;
/** Height of the terminal: drag the grip like the NET map's splitter, double-click resets, arrow keys step. */
const LS_TERMH = 'netrun-gm:termh:v1';
function termGrip(box) {
  const grip = document.createElement('div');
  grip.className = 'dt-grip';
  grip.setAttribute('role', 'separator');
  grip.setAttribute('aria-orientation', 'horizontal');
  grip.tabIndex = 0;
  grip.title = 'Höhe des Terminals ziehen · Doppelklick: zurücksetzen';
  box.prepend(grip);
  const apply = (h) => {
    if (h) { box.style.height = `${h}px`; box.classList.add('sized'); } else { box.style.height = ''; box.classList.remove('sized'); }
  };
  const max = () => Math.max(260, innerHeight * 0.85);
  const set = (h) => { h = h ? Math.round(clamp(h, 160, max())) : 0; apply(h); if (h) localStorage.setItem(LS_TERMH, String(h)); else localStorage.removeItem(LS_TERMH); };
  apply(+localStorage.getItem(LS_TERMH) || 0);
  grip.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    try { grip.setPointerCapture(e.pointerId); } catch { /* pointer gone */ }
    const start = { y: e.clientY, h: box.offsetHeight };
    box.classList.add('resizing');
    const move = (ev) => set(start.h - (ev.clientY - start.y)); // drag up: taller
    const up = () => { grip.removeEventListener('pointermove', move); box.classList.remove('resizing'); };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up, { once: true });
    grip.addEventListener('pointercancel', up, { once: true });
  });
  grip.addEventListener('dblclick', () => set(0));
  grip.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); set(box.offsetHeight + (e.key === 'ArrowUp' ? 24 : -24)); }
  });
}
(function initTerm() {
  const tg = $('#termToggle');
  if (tg) tg.addEventListener('change', () => mutate(() => { state.termMode = tg.checked; }));
  // the book is read once; the terminal shows the scan prompt until it is there
  bookGet().then(() => { if (state.termMode) DeckTerm.render(); });
})();
