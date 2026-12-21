/* =========================================================
   SOLO//MODE — solo play terminal
   All tables come from the user's own Single Player Mode PDF.
   ========================================================= */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);

const PARSER_VERSION = 4;
const STORE = 'netrun-solo:state:v1';
const CACHED = 'netrun-solo:cached';
const NETRUN_STATE = 'netrun-gm:state:v1';
const TABS = ['pc', 'mission', 'beats', 'combat', 'checks', 'clocks', 'npcs', 'tables'];
const LEVELS = ['Mook', 'Lieutenant', 'Mini-Boss', 'Boss'];

let DB = null;   // parsed PDF: { tables, oracle, morale, meta }
let TB = {};     // well-known tables by role
let ENC = null;  // encounter matrix
let S = loadState();

/* ---------------- dice ---------------- */
function rnd(sides) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return 1 + (a[0] % sides);
}
function rollDice(n, s) {
  const faces = Array.from({ length: n }, () => rnd(s));
  return { faces, total: faces.reduce((a, b) => a + b, 0) };
}
/** Cyberpunk RED check: d10, a 10 adds another d10, a 1 subtracts one. */
function cpCheck(base) {
  const nat = rnd(10);
  let extra = 0, v = nat;
  if (nat === 10) { extra = rnd(10); v += extra; }
  else if (nat === 1) { extra = rnd(10); v -= extra; }
  return { nat, extra, total: (+base || 0) + v };
}
function parseFormula(f) {
  const m = String(f).replace(/\s+/g, '').toLowerCase().match(/^(\d*)d(\d+)([+-]\d+)?$/);
  if (!m) return null;
  const n = Math.min(+(m[1] || 1), 50), s = +m[2];
  if (!n || s < 2 || s > 1000) return null;
  return { n, s, mod: +(m[3] || 0) };
}

/* ---------------- tables ---------------- */
const norm = (s) => SoloParser.norm(s);
const rowText = (row) => (row ? row.cells.filter(Boolean).join(' — ') : '—');
const mainText = (row) => (row ? row.cells[0] : '');
const tById = (id) => DB?.tables.find((t) => t.id === id);

function rollOn(t) {
  if (!t) return null;
  const r = rollDice(t.dice.n, t.dice.s);
  const idx = t.rows.findIndex((x) => r.total >= x.range[0] && r.total <= x.range[1]);
  const row = t.rows[idx];
  return {
    id: t.id, title: t.title, dice: t.dice.label, total: r.total, idx,
    text: row ? row.cells.filter(Boolean).map((c) => trCell(t, c)).join(' — ') : '—',
    main: row ? trCell(t, row.cells[0]) : '',
  };
}

/* ---------------- German translations of loaded words ----------------
   Glossary (official German rule terms) + Wiktionary for everyday words, see solo-dict.js. */
const DICT_ON = 'netrun-solo:dict-on';
const hasDict = () => typeof SoloDict !== 'undefined';
const dictOn = () => lang === 'de' && hasDict() && localStorage.getItem(DICT_ON) !== '0';
let TRANS = {};      // table id -> 'verb' | 'noun' | 'adj' | 'gloss'
let dictBusy = false;
function resolveTrans() {
  TRANS = {};
  const kinds = [[/^verbs?$/i, 'verb'], [/^nouns?$/i, 'noun'], [/^adjectives?$/i, 'adj'], [/^moods?$/i, 'adj'],
    [/^relationships?$/i, 'noun'], [/^roles?$/i, 'gloss'], [/^black ice/i, 'gloss'], [/^fashion type$/i, 'gloss'], [/^fashionware$/i, 'gloss']];
  for (const tb of DB.tables) {
    const k = kinds.find(([re]) => re.test(tb.columns[0] || ''));
    if (k && tb.columns.length === 1) TRANS[tb.id] = k[1];
  }
}
/** German for one cell of a table, or null. */
function deOf(tb, cell) {
  if (!tb || !cell || !dictOn() || !TRANS[tb.id]) return null;
  const pos = TRANS[tb.id];
  const d = pos === 'gloss' ? SoloDict.glossaryOf(cell) : SoloDict.de(cell, pos);
  return d && d.toLowerCase() !== cell.toLowerCase() ? d : null;
}
const trCell = (tb, c) => { const d = deOf(tb, c); return d ? `${d} (${c})` : c; };
/** Look up words that are not cached yet (once per session and language switch). */
async function dictWarm() {
  if (!DB || !dictOn() || dictBusy) return;
  const todo = Object.entries(TRANS).filter(([, pos]) => pos !== 'gloss')
    .map(([id, pos]) => [SoloDict.missing(tById(id).rows.map((r) => r.cells[0]), pos), pos])
    .filter(([w]) => w.length);
  if (!todo.length) return;
  dictBusy = true;
  renderSrcTag();
  try {
    for (const [words, pos] of todo) await SoloDict.lookup(words, pos);
  } catch (e) {
    console.warn('dict', e);
    toast(t('sDictFail'), true);
  } finally {
    dictBusy = false;
    renderSrcTag();
    renderOpenQ();
    if (S.tab === 'tables') renderTab();
  }
}
function renderSrcTag() {
  if (!DB) return;
  $('#srcTag').textContent = t('sTablesLoaded', { n: DB.tables.length }) + (dictBusy ? ' · ' + t('sDictBusy') : '');
  const b = $('#dictToggle');
  if (b) {
    b.hidden = lang !== 'de' || !hasDict();
    b.textContent = t(localStorage.getItem(DICT_ON) === '0' ? 'sDictOff' : 'sDictOn');
  }
}

const stemW = (w) => w.replace(/ies$/, 'y').replace(/men$/, 'man').replace(/s$/, '');
const nameWords = (s) => norm(String(s).replace(/\(.*?\)/g, '')).split(' ').filter(Boolean).map(stemW);
function sameName(a, b) {
  const A = nameWords(a), B = nameWords(b);
  if (!A.length || !B.length) return false;
  const [sm, lg] = A.length <= B.length ? [A, B] : [B, A];
  if (!sm.every((w) => lg.includes(w))) return false;
  return sm.length === lg.length || (sm.length >= 2 && sm.length >= lg.length - 1);
}
/** A result that names another table ("Street/Combat Zone", "Gang") leads there. */
function chainFor(t, row) {
  if (!t || !row) return null;
  const txt = row.cells[0];
  if (!txt || txt.length > 60) return null;
  const cands = DB.tables.filter((o) => o !== t && sameName(o.title, txt));
  if (!cands.length) return null;
  return cands.find((o) => o.section === t.section) || (cands.length === 1 ? cands[0] : null);
}
/** Roll a table and follow chained tables (max. 3 steps). */
function rollChain(t) {
  const steps = [];
  let cur = t;
  for (let k = 0; cur && k < 3; k++) {
    const r = rollOn(cur);
    steps.push(r);
    cur = chainFor(cur, cur.rows[r.idx]);
  }
  return {
    steps,
    text: steps.map((s, i) => (i < steps.length - 1 ? s.main : s.text)).join(' › '),
    short: steps.map((s) => s.main).join(' › '),
  };
}
function logChain(kind, res) {
  addLog(kind, res.steps[0].title, res.steps.map((s) => `${s.dice}=${s.total}`).join(', ') + ' → ' + res.text);
}

function resolveRoles() {
  const T = DB.tables;
  const col = (re) => T.find((t) => re.test(t.columns[0]));
  const ttl = (re) => T.find((t) => re.test(norm(t.title)));
  TB = {
    verb: col(/^verbs?$/i), noun: col(/^nouns?$/i), adj: col(/^adjectives?$/i),
    district: col(/^district$/i), specLoc: ttl(/specific location/), people: ttl(/^people of night city$/),
    mission: col(/^mission type$/i), macguffin: ttl(/macguffin|mission item/), twist: col(/^plot twist$/i),
    hook: col(/^hook$/i), cliff: col(/^cliffhanger$/i), dev: col(/^development$/i),
    climax: col(/^climax$/i), resolution: col(/^resolution$/i),
    handle: col(/^handle$/i), mood: col(/^mood$/i), role: col(/^role$/i), faction: col(/^faction type$/i),
    names: T.filter((t) => /^name$/i.test(t.columns[0]) && t.columns.length === 1),
  };
  // encounter tables: "<Area> (<Time>)"
  const enc = T.filter((t) => /^event$/i.test(t.columns[0]));
  const areas = [], times = [], map = {};
  for (const t of enc) {
    const m = t.title.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    if (!m) continue;
    const area = m[1].replace(/\s*threat rating$/i, '').trim(), time = m[2].trim();
    if (!areas.includes(area)) areas.push(area);
    if (!times.includes(time)) times.push(time);
    map[area + '|' + time] = t.id;
  }
  ENC = areas.length ? { areas, times, map } : null;
  resolveTrans();
}

/* ---------------- state ---------------- */
function blankState() {
  return {
    v: 1, tab: 'mission', log: [],
    oracle: { p: 2, q: '', last: null }, open: null, dice: null,
    mission: { hiring: '', type: '', focus: [], payment: '', twist: '', notes: '' },
    beats: [], enc: { area: 0, time: 0, last: null },
    clocks: [],
    combat: { crew: [], foes: [], tactics: '', slots: [], moraleRow: 4, morale: null },
    checks: [], npcs: [], pcs: [],
    draft: { name: '', handle: '', look: '', job: '', quirk: '', mood: '', notes: '', list: 'rnd', tier: '', blk: null },
    tbl: { open: null, q: '', hit: null },
  };
}
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    if (s && s.v === 1) return Object.assign(blankState(), s);
  } catch { /* corrupt */ }
  return blankState();
}
let saveT = 0;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { toast(t('sSaveFail'), true); }
  }, 120);
}

function addLog(kind, title, text) {
  S.log.unshift({ id: uid(), at: Date.now(), kind, title, text });
  if (S.log.length > 400) S.log.length = 400;
  save();
  renderLog();
}

/* ---------------- IndexedDB ---------------- */
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('netrun-solo', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbGet(k) {
  const db = await idb();
  return new Promise((res, rej) => {
    const q = db.transaction('kv').objectStore('kv').get(k);
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}
async function idbSet(k, v) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(v, k);
    tx.oncomplete = res;
    tx.onerror = () => rej(tx.error);
  });
}
async function idbClear() {
  const db = await idb();
  return new Promise((res) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').clear();
    tx.oncomplete = res;
    tx.onerror = res;
  });
}

/* ---------------- PDF ---------------- */
let pdfjsP = null;
function loadPdfJs() {
  if (!pdfjsP) {
    pdfjsP = import(new URL('lib/pdf.min.mjs', location.href).href).then((m) => {
      m.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', location.href).href;
      return m;
    });
  }
  return pdfjsP;
}
async function parsePdf(bytes, onPage) {
  const pdfjs = await loadPdfJs();
  const doc = await pdfjs.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise;
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const pg = await doc.getPage(p);
    const vp = pg.getViewport({ scale: 1 });
    const tc = await pg.getTextContent();
    pages.push({
      num: p, width: vp.width,
      items: tc.items.filter((i) => i.str).map((i) => ({ s: i.str, x: i.transform[4], y: vp.height - i.transform[5], w: i.width, h: i.height })),
    });
    onPage?.(p, doc.numPages);
  }
  const title = (await doc.getMetadata().catch(() => null))?.info?.Title || '';
  const res = SoloParser.parseDocument(pages);
  res.meta = { pages: doc.numPages, title };
  doc.destroy();
  return res;
}

/* =========================================================
   RENDER — left column
   ========================================================= */
function probLabel(i) {
  const de = t('sProbs').split('|');
  return lang === 'de' && de[i] ? de[i] : DB.oracle.rows[i].label;
}
function outcomeLabel(i) {
  const de = t('sOutcomes').split('|');
  return lang === 'de' && de[i] ? de[i] : DB.oracle.outcomes[i];
}
const OUT_CLASS = ['o-no', 'o-nocomp', 'o-comp', 'o-yescomp', 'o-yes'];

function renderOracle() {
  const el = $('#oracle');
  const O = DB.oracle;
  if (!O) { el.innerHTML = `<p class="muted">${t('sNoOracle')}</p>`; return; }
  const p = Math.min(S.oracle.p, O.rows.length - 1);
  const last = S.oracle.last;
  el.innerHTML = `
    <textarea class="field q" rows="2" data-bind="oracle.q" placeholder="${esc(t('sQuestionPh'))}">${esc(S.oracle.q)}</textarea>
    <div class="seg" role="radiogroup" aria-label="${esc(O.probability)}">
      ${O.rows.map((r, i) => `<button role="radio" aria-checked="${i === p}" class="${i === p ? 'on' : ''}" data-act="o-prob" data-i="${i}">${esc(probLabel(i))}</button>`).join('')}
    </div>
    <button class="btn btn-hot big" data-act="o-roll">${t('sAsk')} <small>1d100</small></button>
    <div class="readout ${last ? OUT_CLASS[last.o] : ''}">
      ${last ? `<span class="roll">${String(last.n).padStart(2, '0')}</span>
        <span class="ans">${esc(outcomeLabel(last.o))}</span>
        <span class="sub">${esc(probLabel(last.p))}${last.q ? ' · ' + esc(last.q) : ''}</span>`
        : `<span class="sub">${t('sOracleIdle')}</span>`}
    </div>
    <table class="matrix">
      <thead><tr><th></th>${O.outcomes.map((o, i) => `<th class="${OUT_CLASS[i]}" title="${esc(outcomeLabel(i))}">${esc(abbr(outcomeLabel(i)))}</th>`).join('')}</tr></thead>
      <tbody>${O.rows.map((r, i) => `<tr class="${i === p ? 'cur' : ''}"><th>${esc(probLabel(i))}</th>${r.results.map((c, k) =>
        `<td class="${last && last.p === i && last.o === k ? 'hit ' + OUT_CLASS[k] : ''}">${c.range[0]}–${c.range[1]}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>`;
  $('#oracleMeta').textContent = O.title;
}
function abbr(s) {
  const w = s.split(/[\s,]+/).filter(Boolean);
  return w.length === 1 ? w[0].slice(0, 4) : w.map((x) => x[0]).join('').toUpperCase().slice(0, 3);
}

/** Rolled word with its German translation (if any) and the original below. */
function cellHtml(tb, idx, fallback) {
  const c = tb?.rows[idx]?.cells[0];
  if (!c) return `<b>${esc(fallback)}</b>`;
  const d = deOf(tb, c);
  return d ? `<b>${esc(d)}</b><em class="orig">${esc(c)}</em>` : `<b>${esc(c)}</b>`;
}
function renderOpenQ() {
  const el = $('#openQ');
  const ok = TB.verb && TB.noun && TB.adj;
  const o = S.open;
  el.innerHTML = `
    <h3>${t('sOpenQ')}</h3>
    <p class="hint">${t('sOpenQHint')}</p>
    <button class="btn" data-act="open-roll" ${ok ? '' : 'disabled'}>${ok ? esc([TB.verb, TB.noun, TB.adj].map((x) => x.columns[0]).join(' · ')) : t('sMissing')}</button>
    ${o ? `<div class="triple">${o.map((r, i) => `<div><small>${esc(r.title)}</small>${cellHtml(tById(r.id), r.idx, r.main)}<button class="mini" data-act="open-re" data-i="${i}" title="${esc(t('sReroll'))}">↻</button></div>`).join('')}</div>` : ''}`;
}

function renderDice() {
  const el = $('#dice');
  const d = S.dice;
  el.innerHTML = `
    <h3>${t('sDice')}</h3>
    <div class="dice-row">
      ${['1d6', '1d10', '2d6', '2d10', '1d100'].map((f) => `<button class="mini" data-act="dice" data-f="${f}">${f}</button>`).join('')}
      <input class="field fx" id="diceF" placeholder="3d6+2" aria-label="${esc(t('sFormula'))}"><button class="mini" data-act="dice-f">=</button>
    </div>
    <div class="dice-row">
      <label class="lbl">${t('sBase')} <input class="num" id="cpBase" type="number" value="${esc(S.cpBase ?? 12)}"></label>
      <button class="mini" data-act="cp-check" title="${esc(t('sCpHint'))}">${t('sCpCheck')}</button>
    </div>
    ${d ? `<div class="dice-out"><b>${d.total}</b> <span>${esc(d.label)}</span> <small>${esc(d.detail)}</small></div>` : ''}`;
}

/* =========================================================
   RENDER — tabs
   ========================================================= */
function renderTabs() {
  $('#tabs').innerHTML = TABS.map((k) =>
    `<button role="tab" aria-selected="${S.tab === k}" class="${S.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${t('tab_' + k)}${badge(k)}</button>`).join('');
}
function badge(k) {
  const n = { pc: S.pcs.length, beats: S.beats.length, clocks: S.clocks.filter((c) => c.pool > 0).length, npcs: S.npcs.length, checks: S.checks.length }[k];
  return n ? ` <i>${n}</i>` : '';
}
function renderTab() {
  renderTabs();
  const body = $('#tabBody');
  const keep = body.scrollTop;
  const listKeep = $('.tbl-list', body)?.scrollTop || 0;
  body.innerHTML = ({ pc: tabPc, mission: tabMission, beats: tabBeats, combat: tabCombat, checks: tabChecks, clocks: tabClocks, npcs: tabNpcs, tables: tabTables })[S.tab]();
  body.scrollTop = keep;
  const list = $('.tbl-list', body);
  if (list) list.scrollTop = listKeep;
  autosize(body);
}
/** Text areas that grow with their content (long table results stay readable). */
function autosize(root) {
  for (const el of $$('textarea.auto', root)) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; }
}
const rollBtn = (act, tb, extra = '') =>
  `<button class="btn roll" data-act="${act}" ${extra} ${tb ? '' : 'disabled title="' + esc(t('sMissing')) + '"'}>${tb ? esc(tb.dice.label) : '—'}</button>`;
const srcRef = (tb) => (tb ? `<span class="src">${esc(tb.title)} · ${t('sPage')} ${tb.page - 1}</span>` : `<span class="src warn">${t('sMissing')}</span>`);

/* ---------- mission builder ---------- */
function tabMission() {
  const M = S.mission;
  const ta = (bind, v, ph = '') => `<textarea class="field auto" rows="1" data-bind="${bind}" placeholder="${esc(ph)}">${esc(v)}</textarea>`;
  const step = (n, key, tb, body, act) => `<article class="mstep ${key === 'focus' ? 'wide' : ''} ${M[key] && (key !== 'focus' || M.focus.length) ? 'filled' : ''}">
    <div class="mno">${n}</div>
    <div class="mbody">
      <header><h3>${t('m_' + key)}</h3><span class="hint">${t('m_' + key + 'Hint')}</span>${act || ''}</header>
      ${body}
      ${tb !== undefined ? srcRef(tb) : ''}
    </div></article>`;
  const brief = [['hiring', M.hiring], ['type', M.type], ['payment', M.payment], ['twist', M.twist]];
  const any = brief.some(([, v]) => v) || M.focus.length || M.notes;
  return `
  <div class="tab-head"><h2>${t('tab_mission')}</h2><p>${t('sMissionIntro')}</p>
    <div class="actions"><button class="btn btn-hot" data-act="m-all">${t('sRollAll')}</button><button class="btn" data-act="m-log">${t('sToLog')}</button><button class="btn warn" data-act="m-clear">${t('sNew')}</button></div></div>
  ${any ? `<section class="brief" aria-label="${esc(t('sBriefing'))}">
    <h3>// ${t('sBriefing')}</h3>
    <dl>
      ${M.hiring ? `<dt>${t('sBrHiring')}</dt><dd>${esc(M.hiring)}</dd>` : ''}
      ${M.type ? `<dt>${t('sBrJob')}</dt><dd>${esc(M.type)}</dd>` : ''}
      ${M.focus.map((f) => `<dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd>`).join('')}
      ${M.notes ? `<dt>${t('sBrNotes')}</dt><dd>${esc(M.notes)}</dd>` : ''}
      ${M.payment ? `<dt>${t('m_payment')}</dt><dd>${esc(M.payment)}</dd>` : ''}
      ${M.twist ? `<dt class="tw">${t('m_twist')}</dt><dd class="tw">${esc(M.twist)}</dd>` : ''}
    </dl></section>` : ''}
  <div class="msteps">
    ${step('01', 'hiring', TB.people, ta('mission.hiring', M.hiring), rollBtn('m-roll', TB.people, 'data-k="hiring"'))}
    ${step('02', 'type', TB.mission, ta('mission.type', M.type), rollBtn('m-roll', TB.mission, 'data-k="type"'))}
    ${step('03', 'focus', undefined, `
      <div class="chips-act">
        ${[['district', TB.district], ['specLoc', TB.specLoc], ['macguffin', TB.macguffin], ['people', TB.people], ['faction', TB.faction]]
          .filter(([, tb]) => tb).map(([k, tb]) => `<button class="mini" data-act="m-focus" data-k="${k}" title="${esc(tb.dice.label)}">+ ${esc(tb.title)}</button>`).join('')}
        ${TB.verb ? `<button class="mini" data-act="m-focus-open">+ ${t('sOpenQ')}</button>` : ''}
        <select class="field sm" data-act-change="m-focus-any"><option value="">${t('sAnyTable')}</option>${DB.tables.map((x) => `<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select>
      </div>
      <ul class="focus">${M.focus.map((f, i) => `<li><small>${esc(f.k)}</small><textarea class="field sm auto" rows="1" data-focus="${i}" aria-label="${esc(f.k)}">${esc(f.v)}</textarea>
        <button class="x" data-act="m-focus-del" data-i="${i}" aria-label="${esc(t('sRemove'))}">×</button></li>`).join('') || `<li class="muted">${t('sFocusEmpty')}</li>`}</ul>
      ${ta('mission.notes', M.notes, t('sFocusPh'))}`)}
    ${step('04', 'payment', undefined, ta('mission.payment', M.payment, t('sPaymentPh')))}
    ${step('05', 'twist', TB.twist, ta('mission.twist', M.twist), rollBtn('m-roll', TB.twist, 'data-k="twist"'))}
  </div>`;
}

/* ---------- beat chart ---------- */
const BEAT = { hook: 'hook', cliff: 'cliff', dev: 'dev', climax: 'climax', res: 'resolution' };
function tabBeats() {
  const cycles = Math.min(S.beats.filter((b) => b.type === 'cliff').length, S.beats.filter((b) => b.type === 'dev').length);
  const hasClimax = S.beats.some((b) => b.type === 'climax');
  const encT = ENC && tById(ENC.map[ENC.areas[S.enc.area] + '|' + ENC.times[S.enc.time]]);
  return `
  <div class="tab-head"><h2>${t('tab_beats')}</h2><p>${t('sBeatIntro')}</p>
    <div class="actions">
      <button class="btn" data-act="b-add" data-type="hook" ${TB.hook ? '' : 'disabled'}>${t('beat_hook')}</button>
      <button class="btn btn-hot" data-act="b-next" ${TB.cliff && TB.dev ? '' : 'disabled'}>${t('sNextBeat')} <small>1d6</small></button>
      <button class="btn" data-act="b-add" data-type="cliff" ${TB.cliff ? '' : 'disabled'}>${t('beat_cliff')}</button>
      <button class="btn" data-act="b-add" data-type="dev" ${TB.dev ? '' : 'disabled'}>${t('beat_dev')}</button>
      <button class="btn" data-act="b-add" data-type="climax" ${TB.climax ? '' : 'disabled'}>${t('beat_climax')}</button>
      <button class="btn" data-act="b-add" data-type="res" ${TB.resolution ? '' : 'disabled'}>${t('beat_res')}</button>
      <button class="btn warn" data-act="b-clear">${t('sClear')}</button>
    </div>
    <p class="meter">${t('sCycles', { n: cycles })}${cycles >= 3 && !hasClimax ? ` <b class="warnc">${t('sClimaxTime')}</b>` : ''}</p>
  </div>
  <ol class="beats">
    ${S.beats.map((b, i) => `<li class="beat b-${b.type} ${b.done ? 'done' : ''}">
      <span class="bt">${t('beat_' + b.type)}</span>
      <div class="bb"><div class="btxt">${esc(b.text)}</div>${b.d6 ? `<small class="muted">1d6 = ${b.d6} → ${b.d6 % 2 ? t('sOdd') : t('sEven')}</small>` : ''}
        <input class="field sm" data-coll="beats" data-id="${b.id}" data-f="note" value="${esc(b.note || '')}" placeholder="${esc(t('sNotePh'))}"></div>
      <div class="bx"><label class="tick" title="${esc(t('sDone'))}"><input type="checkbox" data-coll="beats" data-id="${b.id}" data-f="done" ${b.done ? 'checked' : ''}></label>
        <button class="mini" data-act="b-re" data-id="${b.id}" title="${esc(t('sReroll'))}">↻</button>
        <button class="mini warn" data-act="b-del" data-id="${b.id}" aria-label="${esc(t('sRemove'))}">×</button></div>
    </li>`).join('') || `<li class="empty">${t('sBeatsEmpty')}</li>`}
  </ol>
  ${ENC ? `<section class="card-sec">
    <h3>${t('sEncounter')}</h3>
    <div class="frow wrap">
      <select class="field sm" data-act-change="enc-area">${ENC.areas.map((a, i) => `<option value="${i}" ${i === S.enc.area ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
      <select class="field sm" data-act-change="enc-time">${ENC.times.map((a, i) => `<option value="${i}" ${i === S.enc.time ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
      ${rollBtn('enc-roll', encT)}
    </div>
    ${S.enc.last ? `<div class="result"><b>${S.enc.last.total}</b> ${esc(S.enc.last.text)} <small>${esc(S.enc.last.title)}</small></div>` : ''}
  </section>` : ''}`;
}

/* ---------- quick & dirty combat ----------
   A combatant: { id, name, base, level (foes), hard, speed, dodge, ref?, weapon?, blk? }
   ref links to a character ("pc:<id>") or a saved NPC ("npc:<id>"); blk holds a template's own stat block. */
const cbtList = (side) => S.combat[side === 'crew' ? 'crew' : 'foes'];
const cbtOf = (side, id) => cbtList(side).find((x) => x.id === id);
const cbtBlk = (c) => c?.blk || (c?.ref ? blkOf(c.ref) : null);
const cbtRef = (side, c) => (c.blk ? `${side === 'crew' ? 'cc' : 'cf'}:${c.id}` : c.ref);
/** Number of attacks and where they come from. */
function attackParts(c, side) {
  const out = [side === 'crew' ? [t('sCrewOne'), 1] : [tierLabel(c.level), LEVELS.indexOf(c.level) + 1 || 1]];
  if (c.hard) out.push([t('sHardS'), 1]);
  if (c.speed) out.push([t('sSpeedS'), 1]);
  if (S.combat.tactics === side + ':' + c.id) out.push([t('sTacticsS'), 1]);
  return out;
}
const attacksOf = (c, side) => attackParts(c, side).reduce((a, [, n]) => a + n, 0);
/** Attack base for the rolls: the chosen weapon (or the typed base), with the wound penalty of a linked block. */
function cbtBase(c) {
  const b = cbtBlk(c);
  const w = b && woundOf(b);
  return { base: +c.base || 0, wound: w?.mod || 0, wname: w?.name || '' };
}
function cbtWeapon(c) {
  const b = cbtBlk(c);
  if (!b?.weapons.length) return null;
  return b.weapons.find((w) => w.name === c.weapon) || b.weapons.slice().sort((x, y) => (+y.base || 0) - (+x.base || 0))[0];
}
function combatantCard(c, side) {
  const S2 = side === 'crew' ? 'crew' : 'foes';
  const b = cbtBlk(c);
  const bb = cbtBase(c);
  const parts = attackParts(c, side);
  const w = cbtWeapon(c);
  const ref = cbtRef(side, c);
  const wnd = b && woundOf(b);
  const chip = (f, label, tip) => `<label class="chip ${c[f] ? 'on' : ''}" title="${esc(tip)}"><input type="checkbox" data-coll="combat.${S2}" data-id="${c.id}" data-f="${f}" data-rr ${c[f] ? 'checked' : ''}>${label}</label>`;
  return `<li class="cbt ${wnd ? 'w-' + wnd.key : ''}">
    <div class="cbt-h">
      <input class="field sm strong" data-coll="combat.${S2}" data-id="${c.id}" data-f="name" value="${esc(c.name)}" aria-label="${esc(t('sName'))}">
      ${side === 'foe' ? `<select class="field sm" data-coll="combat.foes" data-id="${c.id}" data-f="level" data-rr aria-label="${esc(t('sLevel'))}">${LEVELS.map((l) => `<option value="${l}" ${l === c.level ? 'selected' : ''}>${tierLabel(l)}</option>`).join('')}</select>` : ''}
      ${c.ref || c.blk ? `<span class="tag-link" title="${esc(t('sLinkedT'))}">${c.ref?.startsWith('pc:') ? t('sLinkPc') : c.blk ? t('sLinkTpl') : t('sLinkNpc')}</span>` : ''}
      <button class="mini warn" data-act="c-del" data-side="${S2}" data-id="${c.id}" aria-label="${esc(t('sRemove'))}">×</button>
    </div>
    <div class="cbt-r">
      ${w ? `<label class="lbl">${t('sWeapon')} <select class="field sm" data-act-change="c-weapon" data-side="${S2}" data-id="${c.id}">${b.weapons.map((x) => `<option ${x === w ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}
      <label class="lbl" title="${esc(t('sBaseT'))}">${t('sBaseS')} <input class="num" type="number" data-coll="combat.${S2}" data-id="${c.id}" data-f="base" data-rr value="${esc(c.base ?? '')}"></label>
      ${bb.wound ? `<span class="wmod" title="${esc(bb.wname)}">${bb.wound} ${t('sWoundS')}</span>` : ''}
    </div>
    <div class="cbt-r">
      ${chip('hard', t('sHardS'), t('sHardT'))}${chip('speed', t('sSpeedS'), t('sSpeedT'))}${chip('dodge', t('sDodgeS'), t('sDodgeT'))}
      <span class="atk"><b>${attacksOf(c, side)}</b> ${t('sAttacksN')} <small>= ${parts.map(([l, n]) => `${esc(l)} ${n}`).join(' + ')}</small></span>
    </div>
    ${b ? `<div class="cbt-hp sb" data-blk="${esc(ref)}"><span class="sb-hp ${wnd ? 'w-' + wnd.key : ''}"><small>${t('sHp')}</small>
        <button class="mini" data-act="sb-hp" data-d="-1" aria-label="−1">−</button>
        <input class="num" type="number" data-sb="hpNow" value="${esc(b.hpNow ?? '')}" aria-label="${esc(t('sHp'))}"><span>/ ${esc(b.hp ?? '?')}</span>
        <button class="mini" data-act="sb-hp" data-d="1" aria-label="+1">+</button></span>
      ${b.armor ? `<span class="muted">${t('sBody')} SW ${esc(b.armor.bodyNow)}</span>` : ''}
      ${wnd ? `<span class="sb-wound w-${wnd.key}">${esc(wnd.name)}</span>` : ''}</div>` : ''}
  </li>`;
}
function compare() {
  const C = S.combat;
  const val = (side) => C.slots.filter((s) => s.side === side && !s.lost && s.value !== null && s.value !== '' && !isNaN(s.value))
    .map((s) => ({ ...s, value: +s.value })).sort((a, b) => b.value - a.value);
  const a = val('crew'), b = val('foe');
  const pairs = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const c = a[i], f = b[i];
    pairs.push({ c, f, win: c && f ? (c.value > f.value ? 'crew' : f.value > c.value ? 'foe' : 'tie') : c ? 'crew' : 'foe' });
  }
  return { pairs, crew: pairs.filter((p) => p.win === 'crew').length, foe: pairs.filter((p) => p.win === 'foe').length };
}
function nameOf(side, id) {
  const c = cbtOf(side, id);
  return c ? c.name || '?' : '?';
}
function addOptions(side) {
  const inFight = new Set(cbtList(side).map((c) => c.ref).filter(Boolean));
  if (side === 'crew') {
    const pcs = S.pcs.filter((p) => !inFight.has('pc:' + p.id));
    return `${pcs.length ? `<optgroup label="${esc(t('tab_pc'))}">${pcs.map((p) => `<option value="pc:${esc(p.id)}">${esc(p.name)} · ${esc(p.role || '')}</option>`).join('')}</optgroup>` : ''}
      <option value="free">${t('sFreeEntry')}</option>`;
  }
  const npcs = S.npcs.filter((n) => n.blk && !inFight.has('npc:' + n.id));
  return `${npcs.length ? `<optgroup label="${esc(t('tab_npcs'))}">${npcs.map((n) => `<option value="npc:${esc(n.id)}">${esc(n.name)} · ${esc(n.blk.src)}</option>`).join('')}</optgroup>` : ''}
    ${CORE ? `<optgroup label="${esc(t('sStatsCore'))}">${CORE.npcs.map((n, i) => `<option value="tpl:${i}">${esc(n.name)} · ${tierLabel(n.tier)}</option>`).join('')}</optgroup>` : ''}
    <option value="free">${t('sFreeEntry')}</option>`;
}
function tabCombat() {
  const C = S.combat;
  const all = [...C.crew.map((c) => ['crew', c]), ...C.foes.map((c) => ['foe', c])];
  const crewN = C.crew.reduce((a, c) => a + attacksOf(c, 'crew'), 0);
  const foeN = C.foes.reduce((a, c) => a + attacksOf(c, 'foe'), 0);
  const cmp = C.slots.length ? compare() : null;
  const M = DB.morale;
  const step = (n, title, body, hint) => `<section class="card-sec cstep"><h3><b class="stepno">${n}</b>${title}</h3>${body}${hint ? `<p class="hint">${hint}</p>` : ''}</section>`;
  const side = (k, label, n) => `<div class="cside cside-${k}"><h4>${label} <span class="cnt" title="${esc(t('sAttacksN'))}">${n} ${t('sAttacksN')}</span></h4>
    <ol class="cbts">${(k === 'crew' ? C.crew : C.foes).map((c) => combatantCard(c, k)).join('') || `<li class="empty">${t(k === 'crew' ? 'sNoCrew' : 'sNoFoes')}</li>`}</ol>
    <select class="field sm addsel" data-act-change="c-from-${k === 'crew' ? 'crew' : 'foes'}"><option value="">+ ${t(k === 'crew' ? 'sAddCrew' : 'sAddFoe')} …</option>${addOptions(k)}</select></div>`;
  const slotList = (k) => {
    const rows = C.slots.map((s, i) => [s, i]).filter(([s]) => s.side === k);
    return rows.map(([s, i]) => {
      const bb = { base: s.base ?? 0, wound: s.wound || 0 };
      const detail = s.nat != null ? `${bb.base}${bb.wound ? ` ${bb.wound}` : ''} + W10 ${s.nat}${s.extra ? (s.nat === 10 ? ` + ${s.extra}` : ` − ${s.extra}`) : ''}` : t('sManual');
      return `<li class="${s.lost ? 'lost' : ''}"><span>${esc(nameOf(s.side, s.who))} <small>#${s.n + 1}</small></span>
        <input class="num w" type="number" data-slot="${i}" value="${s.value ?? ''}" ${s.lost ? 'disabled' : ''} aria-label="${esc(t('sResult'))}">
        <small class="nat ${s.nat === 10 ? 'crit' : s.nat === 1 ? 'fumble' : ''}">${s.lost ? t('sLostWhy') : esc(detail)}</small>
        <button class="mini ${s.lost ? 'on' : ''}" data-act="slot-lost" data-i="${i}" title="${esc(t('sLostT'))}">${t('sLost')}</button></li>`;
    }).join('');
  };
  const verdict = cmp && (cmp.crew > cmp.foe ? 'crew' : cmp.foe > cmp.crew ? 'foe' : 'tie');
  return `
  <div class="tab-head"><h2>${t('tab_combat')}</h2><p>${t('sCombatIntro')}</p></div>
  ${step(1, t('sStepWho'), `<div class="two cfight">${side('crew', t('sCrew'), crewN)}${side('foe', t('sFoes'), foeN)}</div>`, t('sStepWhoHint'))}
  ${step(2, t('sStepTactics'), `<div class="frow wrap"><select class="field sm" data-act-change="c-tactics"><option value="">${t('sNobody')}</option>
      ${all.map(([k, c]) => `<option value="${k}:${c.id}" ${C.tactics === k + ':' + c.id ? 'selected' : ''}>${esc(c.name || '?')} (${k === 'crew' ? t('sCrew') : t('sFoes')})</option>`).join('')}</select></div>`, t('sStepTacticsHint'))}
  ${step(3, t('sStepRoll'), `<div class="frow wrap">
      <button class="btn btn-hot" data-act="c-roll" ${all.length ? '' : 'disabled'}>${t('sRollAttacks')} <small>${crewN} : ${foeN}</small></button>
      <button class="btn" data-act="c-slots" ${all.length ? '' : 'disabled'}>${t('sManualSlots')}</button>
      <button class="btn warn" data-act="c-reset" ${C.slots.length ? '' : 'disabled'}>${t('sNewRound')}</button></div>
    ${C.slots.length ? `<div class="two"><div><h4>${t('sCrew')}</h4><ol class="slots">${slotList('crew')}</ol></div><div><h4>${t('sFoes')}</h4><ol class="slots">${slotList('foe')}</ol></div></div>` : ''}`, t('sAttackHint'))}
  ${cmp ? step(4, t('sStepResult'), `
    <table class="cmp"><thead><tr><th>#</th><th>${t('sCrew')}</th><th class="n"></th><th></th><th class="n"></th><th>${t('sFoes')}</th><th>${t('sOutcome')}</th></tr></thead>
    <tbody>${cmp.pairs.map((p, i) => `<tr class="w-${p.win}">
      <td class="muted">${i + 1}</td>
      <td>${p.c ? esc(nameOf('crew', p.c.who)) : '—'}</td><td class="n">${p.c ? p.c.value : ''}</td>
      <td class="vs">${p.win === 'crew' ? '▶' : p.win === 'foe' ? '◀' : '='}</td>
      <td class="n">${p.f ? p.f.value : ''}</td><td>${p.f ? esc(nameOf('foe', p.f.who)) : '—'}</td>
      <td class="out">${pairText(p)}</td></tr>`).join('')}</tbody></table>
    <p class="verdict v-${verdict}">${t('sHits', { a: cmp.crew, b: cmp.foe })} — ${verdict === 'crew' ? t('sCrewWins') : verdict === 'foe' ? t('sFoesWin') : t('sDraw')}</p>
    <button class="mini" data-act="c-log">${t('sToLog')}</button>`, t('sResultHint')) : ''}
  ${M ? step(cmp ? 5 : 4, esc(M.title), `
    <div class="frow wrap">
      <select class="field" data-act-change="morale-row">${M.rows.map((r, i) => `<option value="${i}" ${i === C.moraleRow ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}</select>
      <button class="btn roll" data-act="morale-roll">1d10</button>
    </div>
    ${C.morale ? `<div class="result ${C.morale.end ? 'bad' : 'good'}"><b>${C.morale.n}</b> ${esc(C.morale.end ? M.columns[1] : M.columns[2])}</div>` : ''}`, t('sMoraleHint')) : ''}`;
}
/** What a pair of attacks means, plus the damage roll for a hit. */
function pairText(p) {
  if (p.win === 'tie') return t('sTie');
  const atk = p.win === 'crew' ? p.c : p.f, def = p.win === 'crew' ? p.f : p.c;
  const atkName = nameOf(atk.side, atk.who);
  const slot = S.combat.slots.find((s) => s.side === atk.side && s.who === atk.who && s.n === atk.n);
  const A = cbtOf(atk.side, atk.who);
  const w = A && cbtWeapon(A);
  const dmgBtn = slot?.dmgText ? `<span class="dmg-done">${esc(slot.dmgText)}</span>`
    : w?.dmg ? `<button class="mini dmgb" data-act="c-dmg" data-side="${atk.side}" data-who="${atk.who}" data-n="${atk.n}" data-def-side="${def?.side || ''}" data-def="${def?.who || ''}" title="${esc(w.name)}">${t('sRollDmg')} ${esc(w.dmg)}</button>` : '';
  if (!def) return `${t('sUnopposed', { a: atkName })} ${dmgBtn}`;
  const defName = nameOf(def.side, def.who);
  const defC = cbtOf(def.side, def.who);
  return `${t('sHitsOn', { a: atkName, b: defName })}${defC?.dodge ? ` <em>${t('sCanDodge')}</em>` : ''} ${dmgBtn}`;
}
/** Damage of the attacker's weapon; against a linked block it goes through the body armor (SP) and ablates it by 1. */
function combatDamage(el) {
  const { side, who, n, defSide, def } = el.dataset;
  const A = cbtOf(side, who), D = def ? cbtOf(defSide, def) : null;
  const w = A && cbtWeapon(A);
  const m = String(w?.dmg || '').match(/(\d+)\s*W\s*(\d+)/i);
  if (!m) return toast(t('sNoDmg'), true);
  const slot = S.combat.slots.find((s) => s.side === side && s.who === who && s.n === +n);
  const title = `${A.name} → ${D ? D.name : '?'}: ${w.name}`;
  CgCheck.run({ title, dice: { n: +m[1], s: +m[2] }, critInjury: coreInfo().critInjury, onResult: (v) => {
    const b = D && cbtBlk(D);
    if (b) {
      const sp = b.armor ? +b.armor.bodyNow || 0 : 0;
      const thr = Math.max(0, v - sp);
      const before = +b.hpNow || 0;
      b.hpNow = before - thr;
      if (thr > 0 && b.armor && sp > 0) b.armor.bodyNow = sp - 1;
      slot.dmgText = t('sDmgApplied', { v, sp, thr, a: before, b: b.hpNow });
    } else slot.dmgText = `${v} ${t('sDmg')}`;
    addLog('combat', title, slot.dmgText);
    save(); renderTab();
  } });
}
/** Bring a character, a saved NPC or a core rulebook template into the fight. */
function combatAdd(side, v) {
  const list = S.combat[side];
  const blank = { id: uid(), base: '', hard: false, speed: false, dodge: false };
  if (v === 'free') {
    list.push(side === 'crew' ? { ...blank, name: `${t('sCrewOne')} ${list.length + 1}` } : { ...blank, name: `${t('sFoeOne')} ${list.length + 1}`, level: 'Mook' });
    return;
  }
  const [k, id] = [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)];
  let c;
  if (k === 'pc') {
    const p = S.pcs.find((x) => x.id === id);
    if (p) c = { ...blank, name: p.name, ref: 'pc:' + p.id };
  } else if (k === 'npc') {
    const n = S.npcs.find((x) => x.id === id);
    if (n?.blk) c = { ...blank, name: n.name || n.blk.name, level: n.blk.tier || 'Mook', ref: 'npc:' + n.id };
  } else if (k === 'tpl' && CORE?.npcs[+id]) {
    const blk = npcBlock(CORE.npcs[+id]);
    const same = list.filter((x) => x.blk?.src === blk.src).length;
    c = { ...blank, name: blk.name + (same ? ` ${same + 1}` : ''), level: blk.tier || 'Mook', blk };
  }
  if (!c) return;
  const b = cbtBlk(c);
  const w = cbtWeapon(c);
  c.weapon = w?.name || '';
  c.base = w ? w.base : '';
  c.speed = speedware(b);
  c.dodge = (eff(b.stats.REF) || 0) >= 8;
  list.push(c);
}

/* ---------- quick & dirty checks ---------- */
const CHECK_TYPES = ['netrun', 'invest', 'social'];
function floorsToChecks(f) { return f >= 13 ? 7 : f >= 7 ? 5 : 3; }
function checkStatus(c) {
  const n = c.items.length;
  const need = Math.floor(n / 2) + 1;
  let succ = 0, fail = 0, ice = 0;
  for (const it of c.items) {
    if (it.res === true) succ += c.type === 'social' && it.x2 ? 2 : 1;
    if (it.res === false) { fail++; if (it.ice) ice++; }
  }
  const state = succ >= need ? 'win' : fail > n - need ? 'lose' : 'open';
  return { n, need, succ, fail, ice, state, hits: ice * (state === 'lose' ? 2 : 1) };
}
function tabChecks() {
  return `
  <div class="tab-head"><h2>${t('tab_checks')}</h2><p>${t('sChecksIntro')}</p>
    <div class="actions">${CHECK_TYPES.map((k) => `<button class="btn" data-act="k-new" data-type="${k}">+ ${t('chk_' + k)}</button>`).join('')}</div></div>
  ${S.checks.map((c) => {
    const st = checkStatus(c);
    return `<section class="card-sec chk chk-${st.state}">
      <div class="frow wrap">
        <span class="bt">${t('chk_' + c.type)}</span>
        <input class="field grow" data-coll="checks" data-id="${c.id}" data-f="goal" value="${esc(c.goal)}" placeholder="${esc(t('sGoalPh'))}">
        <button class="mini warn" data-act="k-del" data-id="${c.id}" aria-label="${esc(t('sRemove'))}">×</button>
      </div>
      <div class="frow wrap">
        ${c.type === 'netrun' ? `<label class="lbl">${t('sFloors')} <input class="num" type="number" min="1" data-coll="checks" data-id="${c.id}" data-f="floors" data-rr value="${c.floors}"></label>
          <button class="mini" data-act="k-import" data-id="${c.id}" title="${esc(t('sFromNetrunT'))}">${t('sFromNetrun')}</button>` : ''}
        ${c.type === 'invest' ? `<select class="field sm" data-coll="checks" data-id="${c.id}" data-f="size" data-rr>${[3, 5, 7].map((n, i) => `<option value="${n}" ${c.size == n ? 'selected' : ''}>${t('sInvest' + i)} (${n})</option>`).join('')}</select>` : ''}
        ${c.type === 'social' ? `<label class="lbl">${t('sChecksN')} <input class="num" type="number" min="1" max="15" data-coll="checks" data-id="${c.id}" data-f="size" data-rr value="${c.size}"></label>` : ''}
        <span class="meter">${t('sNeed', { s: st.succ, need: st.need, n: st.n })}</span>
      </div>
      <ol class="checks">${c.items.map((it, i) => `<li class="${it.res === true ? 'ok' : it.res === false ? 'ko' : ''}">
        <span class="no">${i + 1}</span>
        <input class="field sm grow" data-chk="${c.id}" data-i="${i}" data-f="desc" value="${esc(it.desc)}" placeholder="${esc(t('sCheckPh'))}">
        <label class="lbl">DV <input class="num" type="number" data-chk="${c.id}" data-i="${i}" data-f="dv" value="${esc(it.dv ?? '')}"></label>
        ${c.type === 'netrun' ? `<button class="mini ${it.ice ? 'on' : ''}" data-act="k-flag" data-id="${c.id}" data-i="${i}" data-f="ice" title="${esc(t('sIceT'))}">ICE</button>` : ''}
        ${c.type === 'social' ? `<button class="mini ${it.x2 ? 'on' : ''}" data-act="k-flag" data-id="${c.id}" data-i="${i}" data-f="x2" title="${esc(t('sX2T'))}">×2</button>` : ''}
        <button class="mini okb ${it.res === true ? 'on' : ''}" data-act="k-res" data-id="${c.id}" data-i="${i}" data-v="1">${t('sPass')}</button>
        <button class="mini kob ${it.res === false ? 'on' : ''}" data-act="k-res" data-id="${c.id}" data-i="${i}" data-v="0">${t('sFail')}</button>
      </li>`).join('')}</ol>
      ${st.state !== 'open' ? `<p class="verdict v-${st.state === 'win' ? 'crew' : 'foe'}">${t(st.state === 'win' ? 'sChkWin' : 'sChkLose')}${c.type === 'netrun' && st.hits ? ' — ' + t('sIceHits', { n: st.hits }) : ''}</p>` : ''}
      <p class="hint">${t('chkHint_' + c.type)}</p>
    </section>`;
  }).join('') || `<p class="empty">${t('sChecksEmpty')}</p>`}`;
}
function resizeChecks(c) {
  const n = c.type === 'netrun' ? floorsToChecks(+c.floors || 3) : Math.max(1, Math.min(15, +c.size || 3));
  while (c.items.length < n) c.items.push({ desc: '', dv: '', res: null, ice: false, x2: false });
  c.items.length = n;
}

/* ---------- solo play clocks ---------- */
function tabClocks() {
  return `
  <div class="tab-head"><h2>${t('tab_clocks')}</h2><p>${t('sClocksIntro')}</p>
    <div class="actions">
      <input class="field" id="clockName" placeholder="${esc(t('sClockNamePh'))}">
      <select class="field sm" id="clockPool">${[3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}" ${n === 5 ? 'selected' : ''}>${n}d6</option>`).join('')}</select>
      <button class="btn" data-act="k-clock">+ ${t('sClockAdd')}</button>
    </div></div>
  <div class="clocks">
  ${S.clocks.map((c) => `<section class="card-sec clock ${c.pool <= 0 ? 'fired' : ''}">
    <div class="frow"><input class="field grow strong" data-coll="clocks" data-id="${c.id}" data-f="name" value="${esc(c.name)}">
      <button class="mini warn" data-act="cl-del" data-id="${c.id}" aria-label="${esc(t('sRemove'))}">×</button></div>
    <div class="pool">${Array.from({ length: Math.max(c.start, c.pool) }, (_, i) => {
      const face = c.last && c.last[i];
      const gone = i >= c.pool;
      return `<span class="die ${gone ? 'gone' : ''} ${face && c.removed?.includes(i) ? 'hitd' : ''}">${face ?? ''}</span>`;
    }).join('')}<span class="pcount">${c.pool}/${c.start}</span></div>
    ${c.pool <= 0 ? `<p class="fire">${t('sClockFired')}${c.multi ? ' ' + t('sClockMulti') : ''}</p>` : ''}
    <div class="frow wrap">
      <button class="btn btn-hot" data-act="cl-roll" data-id="${c.id}" ${c.pool > 0 ? '' : 'disabled'}>${t('sTrigger')} <small>${c.pool}d6</small></button>
      <button class="mini" data-act="cl-add" data-id="${c.id}" title="${esc(t('sReclaimT'))}">+1d6</button>
      <button class="mini" data-act="cl-sub" data-id="${c.id}" title="${esc(t('sDevilT'))}">−1d6</button>
      <label class="tick lbl"><input type="checkbox" data-coll="clocks" data-id="${c.id}" data-f="hard" ${c.hard ? 'checked' : ''}> ${t('sHardMode')}</label>
      <button class="mini" data-act="cl-reset" data-id="${c.id}">${t('sReset')}</button>
    </div>
    <textarea class="field" rows="2" data-coll="clocks" data-id="${c.id}" data-f="triggers" placeholder="${esc(t('sTriggersPh'))}">${esc(c.triggers)}</textarea>
    <input class="field" data-coll="clocks" data-id="${c.id}" data-f="outcome" value="${esc(c.outcome)}" placeholder="${esc(t('sOutcomePh'))}">
  </section>`).join('') || `<p class="empty">${t('sClocksEmpty')}</p>`}
  </div>`;
}

/* ---------- NPCs ---------- */
const NPC_FIELDS = [['name', null], ['handle', 'handle'], ['look', 'adj'], ['job', 'people'], ['quirk', 'verb'], ['mood', 'mood']];
function tabNpcs() {
  const D = S.draft;
  const field = ([k, role]) => {
    const tb = role ? TB[role] : TB.names[0];
    return `<label class="nf ${k === 'name' ? 'wide' : ''}"><span>${t('npc_' + k)}</span><div class="frow">
      ${k === 'name' || k === 'handle' ? `<input class="field" data-bind="draft.${k}" value="${esc(D[k])}">`
        : `<textarea class="field auto" rows="1" data-bind="draft.${k}">${esc(D[k])}</textarea>`}
      ${k === 'name' ? `<select class="field sm" data-bind="draft.list" aria-label="${esc(t('sNameList'))}"><option value="rnd">${t('sAnyList')}</option>${TB.names.map((x) => `<option value="${x.id}" ${D.list === x.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select>` : ''}
      ${rollBtn('n-roll', tb, `data-k="${k}"`)}</div></label>`;
  };
  return `
  <div class="tab-head"><h2>${t('tab_npcs')}</h2><p>${t('sNpcIntro')}</p></div>
  <section class="card-sec npc-gen">
    <div class="ngrid">${NPC_FIELDS.map(field).join('')}</div>
    <textarea class="field" rows="2" data-bind="draft.notes" placeholder="${esc(t('sNotePh'))}">${esc(D.notes)}</textarea>
    ${npcGenHTML()}
    <div class="frow wrap">
      <button class="btn btn-hot" data-act="n-all">${t('sRollAll')}</button>
      <button class="btn" data-act="n-role" ${TB.role ? '' : 'disabled'}>${t('sByRole')}</button>
      <button class="btn" data-act="n-save">${t('sSaveNpc')}</button>
      <button class="btn warn" data-act="n-clear">${t('sClear')}</button>
    </div>
  </section>
  ${S.npcs.length ? `<div class="frow npc-printbar"><span class="muted">${S.npcs.filter((n) => n.print !== false).length} / ${S.npcs.length}</span>
    <button class="btn" data-act="n-print" title="${esc(t('sPrintT'))}">${t('sPrint')}</button></div>` : ''}
  <div class="npcs">${S.npcs.map((n) => `<article class="npc">
    <header><input class="field strong" data-coll="npcs" data-id="${n.id}" data-f="name" value="${esc(n.name)}">
      <label class="npc-pr" title="${esc(t('sPrintT'))}"><input type="checkbox" data-act="n-print-on" data-id="${n.id}" ${n.print !== false ? 'checked' : ''}> ${t('sPrintOn')}</label>
      ${n.blk ? `<button class="mini" data-act="sb-fight" data-id="${n.id}" title="${esc(t('sToCombatT'))}">+ ${t('sFoes')}</button>` : ''}
      <button class="mini warn" data-act="n-del" data-id="${n.id}" aria-label="${esc(t('sRemove'))}">×</button></header>
    <details class="npc-det npc-info" data-det="info" data-id="${n.id}" ${n.infoOpen ? 'open' : ''}>
      <summary>${t('sInfo')} <small>${esc([n.handle && `„${n.handle}“`, n.job, n.mood].filter(Boolean).join(' · '))}</small></summary>
      <div class="npc-info-body">
      ${NPC_FIELDS.slice(1).map(([k]) => `<label><span>${t('npc_' + k)}</span>${k === 'handle' ? `<input class="field sm" data-coll="npcs" data-id="${n.id}" data-f="${k}" value="${esc(n[k] || '')}">`
        : `<textarea class="field sm auto" rows="1" data-coll="npcs" data-id="${n.id}" data-f="${k}">${esc(n[k] || '')}</textarea>`}</label>`).join('')}
      <textarea class="field" rows="2" data-coll="npcs" data-id="${n.id}" data-f="notes" placeholder="${esc(t('sNotePh'))}">${esc(n.notes || '')}</textarea>
      </div>
    </details>
    ${n.blk ? `<p class="sb-src">${esc(n.blk.src)} · ${tierLabel(n.blk.tier)}</p>${blockHTML(n.blk, 'npc:' + n.id)}`
      : CORE ? `<button class="mini" data-act="sb-npc" data-id="${n.id}">${t('sSbAdd')}</button>` : ''}
  </article>`).join('')}</div>`;
}

/* ---------- table browser ---------- */
function tabTables() {
  const q = norm(S.tbl.q || '');
  const sections = [];
  for (const tb of DB.tables) {
    if (q && !norm(tb.title + ' ' + tb.section + ' ' + tb.columns.join(' ')).includes(q)
      && !tb.rows.some((r) => norm(r.cells.join(' ')).includes(q))) continue;
    let s = sections.find((x) => x.name === tb.section);
    if (!s) sections.push(s = { name: tb.section, list: [] });
    s.list.push(tb);
  }
  const cur = tById(S.tbl.open) || DB.tables[0];
  const hit = S.tbl.hit && S.tbl.hit.id === cur.id ? S.tbl.hit : null;
  const chain = hit ? chainFor(cur, cur.rows[hit.idx]) : null;
  return `
  <div class="tbl-wrap">
    <aside class="tbl-list">
      <input type="search" id="tblSearch" value="${esc(S.tbl.q || '')}" placeholder="${esc(t('sSearchPh'))}">
      ${sections.map((s) => `<h4>${esc(s.name)}</h4><ul>${s.list.map((x) =>
        `<li><button class="${x.id === cur.id ? 'on' : ''}" data-act="t-open" data-id="${x.id}">${esc(x.title)} <small>${esc(x.dice.label)}</small></button></li>`).join('')}</ul>`).join('') || `<p class="muted">${t('sNoHits')}</p>`}
    </aside>
    <section class="tbl-view">
      <header>
        <div><h2>${esc(cur.title)}</h2><span class="src">${esc(cur.section)} · ${t('sPage')} ${cur.page - 1} · ${cur.rows.length} ${t('sRows')}</span>
          ${dictOn() && TRANS[cur.id] ? `<span class="src dict-src">${t(TRANS[cur.id] === 'gloss' ? 'sDictSrcGloss' : 'sDictSrc')}</span>` : ''}</div>
        <button class="btn btn-hot" data-act="t-roll" data-id="${cur.id}">${t('sRoll')} <small>${esc(cur.dice.label)}</small></button>
      </header>
      ${hit ? `<div class="result"><b>${hit.total}</b> ${esc(cur.rows[hit.idx] ? cur.rows[hit.idx].cells.filter(Boolean).map((c) => trCell(cur, c)).join(' — ') : hit.text)}
        ${chain ? `<button class="mini" data-act="t-chain" data-id="${chain.id}">→ ${esc(chain.title)} (${esc(chain.dice.label)})</button>` : ''}</div>` : ''}
      <table class="rows">
        <thead><tr><th>${esc(cur.dice.label)}</th>${cur.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${cur.rows.map((r, i) => `<tr class="${hit && hit.idx === i ? 'hit' : ''}" ${hit && hit.idx === i ? 'id="hitRow"' : ''}><td class="k">${esc(r.key)}</td>${r.cells.map((c) => { const d = deOf(cur, c); return `<td>${esc(c)}${d ? ` <span class="de">${esc(d)}</span>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody>
      </table>
    </section>
  </div>`;
}

/* ---------------- log ---------------- */
function renderLog() {
  const fmt = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit' });
  $('#logList').innerHTML = S.log.slice(0, 200).map((e) =>
    `<li class="lk-${e.kind}"><time>${fmt.format(e.at)}</time><b>${esc(e.title)}</b><span>${esc(e.text)}</span></li>`).join('')
    || `<li class="muted">${t('sLogEmpty')}</li>`;
  $('#logMeta').textContent = S.log.length ? String(S.log.length) : '';
}

function renderAll() {
  applyI18n();
  renderOracle();
  renderOpenQ();
  renderDice();
  renderTab();
  renderLog();
  renderSrcTag();
}

/* =========================================================
   ACTIONS
   ========================================================= */
const A = {
  'toggle-menu': () => { $('#sysMenu').hidden = !$('#sysMenu').hidden; },
  tab: (el) => { S.tab = el.dataset.tab; save(); renderTab(); },

  'o-prob': (el) => { S.oracle.p = +el.dataset.i; save(); renderOracle(); },
  'o-roll': () => {
    const O = DB.oracle;
    const p = Math.min(S.oracle.p, O.rows.length - 1);
    const n = rnd(100);
    const res = O.rows[p].results.find((r) => n >= r.range[0] && n <= r.range[1]);
    const o = res ? res.outcome : 0;
    S.oracle.last = { n, o, p, q: S.oracle.q.trim() };
    addLog('oracle', (S.oracle.q.trim() || t('sOracle')), `${probLabel(p)} · 1d100=${n} → ${outcomeLabel(o)}`);
    renderOracle();
    flash('#oracle .readout');
  },
  'open-roll': () => {
    S.open = [TB.verb, TB.noun, TB.adj].map(rollOn);
    addLog('open', t('sOpenQ'), S.open.map((r) => r.main).join(' · '));
    renderOpenQ();
  },
  'open-re': (el) => {
    const i = +el.dataset.i;
    S.open[i] = rollOn([TB.verb, TB.noun, TB.adj][i]);
    addLog('open', S.open[i].title, `${S.open[i].dice}=${S.open[i].total} → ${S.open[i].main}`);
    renderOpenQ();
  },
  dice: (el) => doDice(el.dataset.f),
  'dice-f': () => {
    const f = $('#diceF').value;
    if (!parseFormula(f)) return toast(t('sBadFormula'), true);
    doDice(f);
  },
  'cp-check': () => {
    const base = +$('#cpBase').value || 0;
    S.cpBase = base;
    const r = cpCheck(base);
    const detail = r.nat === 10 ? t('sCrit', { x: r.extra }) : r.nat === 1 ? t('sFumble', { x: r.extra }) : `d10=${r.nat}`;
    S.dice = { total: r.total, label: `${t('sCpCheck')} (${base})`, detail };
    addLog('dice', t('sCpCheck'), `${base} + ${detail} = ${r.total}`);
    renderDice();
  },

  /* mission */
  'm-roll': (el) => missionRoll(el.dataset.k),
  'm-all': () => { ['hiring', 'type', 'twist'].forEach(missionRoll); },
  'm-focus': (el) => {
    const tb = TB[el.dataset.k];
    const r = rollChain(tb);
    S.mission.focus.push({ k: tb.title, v: r.text });
    logChain('mission', r);
    save(); renderTab();
  },
  'm-focus-open': () => {
    const rs = [TB.verb, TB.noun, TB.adj].map(rollOn);
    S.mission.focus.push({ k: t('sOpenQ'), v: rs.map((r) => r.main).join(' · ') });
    addLog('open', t('sOpenQ'), rs.map((r) => r.main).join(' · '));
    save(); renderTab();
  },
  'm-focus-del': (el) => { S.mission.focus.splice(+el.dataset.i, 1); save(); renderTab(); },
  'm-clear': () => {
    if (!confirm(t('sConfirmNew'))) return;
    S.mission = blankState().mission; save(); renderTab();
  },
  'm-log': () => {
    const M = S.mission;
    const txt = [M.hiring && `${t('m_hiring')}: ${M.hiring}`, M.type && `${t('m_type')}: ${M.type}`,
      ...M.focus.map((f) => `${f.k}: ${f.v}`), M.notes, M.payment && `${t('m_payment')}: ${M.payment}`, M.twist && `${t('m_twist')}: ${M.twist}`].filter(Boolean).join(' | ');
    addLog('mission', t('tab_mission'), txt || '—');
    toast(t('sLogged'));
  },

  /* beats */
  'b-add': (el) => addBeat(el.dataset.type),
  'b-next': () => {
    const d6 = rnd(6);
    addBeat(d6 % 2 ? 'cliff' : 'dev', d6);
  },
  'b-re': (el) => {
    const b = S.beats.find((x) => x.id === el.dataset.id);
    const r = rollOn(beatTable(b.type));
    b.text = r.text;
    addLog('beat', t('beat_' + b.type), `${r.dice}=${r.total} → ${r.text}`);
    save(); renderTab();
  },
  'b-del': (el) => { S.beats = S.beats.filter((x) => x.id !== el.dataset.id); save(); renderTab(); },
  'b-clear': () => { if (S.beats.length && !confirm(t('sConfirmClear'))) return; S.beats = []; save(); renderTab(); },
  'enc-roll': () => {
    const tb = tById(ENC.map[ENC.areas[S.enc.area] + '|' + ENC.times[S.enc.time]]);
    const r = rollOn(tb);
    S.enc.last = r;
    addLog('enc', tb.title, `${r.dice}=${r.total} → ${r.text}`);
    save(); renderTab();
  },

  /* combat */
  'c-add': (el) => {
    const side = el.dataset.side;
    const list = S.combat[side];
    list.push(side === 'crew'
      ? { id: uid(), name: `${t('sCrewOne')} ${list.length + 1}`, base: '', hard: false, speed: false, dodge: false }
      : { id: uid(), name: `${t('sFoeOne')} ${list.length + 1}`, base: '', level: 'Mook', hard: false, speed: false, dodge: false });
    save(); renderTab();
  },
  'c-del': (el) => {
    const side = el.dataset.side;
    S.combat[side] = S.combat[side].filter((c) => c.id !== el.dataset.id);
    S.combat.slots = S.combat.slots.filter((s) => s.who !== el.dataset.id);
    save(); renderTab();
  },
  'c-slots': () => { buildSlots(); save(); renderTab(); },
  'c-roll': () => {
    buildSlots();
    const C = S.combat;
    for (const s of C.slots) {
      if (s.lost) continue;
      const who = C[s.side === 'crew' ? 'crew' : 'foes'].find((c) => c.id === s.who);
      const bb = cbtBase(who);
      const r = cpCheck(bb.base + bb.wound);
      s.value = r.total; s.nat = r.nat; s.extra = r.extra; s.base = bb.base; s.wound = bb.wound;
      if (r.nat === 1) {
        const next = C.slots.find((o) => o.side === s.side && o.who === s.who && o.n === s.n + 1);
        if (next) { next.lost = true; next.value = null; }
      }
    }
    const cmp = compare();
    addLog('combat', t('tab_combat'), t('sHits', { a: cmp.crew, b: cmp.foe }));
    save(); renderTab();
  },
  'slot-lost': (el) => {
    const s = S.combat.slots[+el.dataset.i];
    s.lost = !s.lost;
    save(); renderTab();
  },
  'c-reset': () => { S.combat.slots = []; S.combat.tactics = ''; S.combat.morale = null; save(); renderTab(); },
  'c-dmg': (el) => combatDamage(el),
  'c-log': () => {
    const cmp = compare();
    addLog('combat', t('tab_combat'), `${t('sHits', { a: cmp.crew, b: cmp.foe })} — ${cmp.crew > cmp.foe ? t('sCrewWins') : cmp.foe > cmp.crew ? t('sFoesWin') : t('sDraw')}`);
    toast(t('sLogged'));
  },
  'morale-roll': () => {
    const M = DB.morale;
    const row = M.rows[S.combat.moraleRow] || M.rows[0];
    const n = rnd(10);
    const end = n >= row.end[0] && n <= row.end[1];
    S.combat.morale = { n, end };
    addLog('combat', M.title, `1d10=${n} → ${end ? M.columns[1] : M.columns[2]} (${row.label.replace(/\s*\(.*$/, '')})`);
    save(); renderTab();
  },

  /* checks */
  'k-new': (el) => {
    const type = el.dataset.type;
    const c = { id: uid(), type, goal: '', floors: 4, size: type === 'social' ? 3 : 3, items: [] };
    resizeChecks(c);
    S.checks.unshift(c);
    save(); renderTab();
  },
  'k-del': (el) => { S.checks = S.checks.filter((c) => c.id !== el.dataset.id); save(); renderTab(); },
  'k-res': (el) => {
    const c = S.checks.find((x) => x.id === el.dataset.id);
    const it = c.items[+el.dataset.i];
    const v = el.dataset.v === '1';
    const before = checkStatus(c).state;
    it.res = it.res === v ? null : v;
    const st = checkStatus(c);
    if (st.state !== 'open' && before === 'open') addLog('check', t('chk_' + c.type) + (c.goal ? ': ' + c.goal : ''), `${st.succ}/${st.n} → ${t(st.state === 'win' ? 'sChkWin' : 'sChkLose')}${c.type === 'netrun' && st.hits ? ', ' + t('sIceHits', { n: st.hits }) : ''}`);
    save(); renderTab();
  },
  'k-flag': (el) => {
    const c = S.checks.find((x) => x.id === el.dataset.id);
    const it = c.items[+el.dataset.i];
    it[el.dataset.f] = !it[el.dataset.f];
    save(); renderTab();
  },
  'k-import': (el) => {
    const c = S.checks.find((x) => x.id === el.dataset.id);
    try {
      const ns = JSON.parse(localStorage.getItem(NETRUN_STATE));
      const n = ns?.floors?.length;
      if (!n) return toast(t('sNoNetrun'), true);
      c.floors = n;
      resizeChecks(c);
      toast(t('sImportedFloors', { n }));
      save(); renderTab();
    } catch { toast(t('sNoNetrun'), true); }
  },

  /* clocks */
  'k-clock': () => {
    const pool = +$('#clockPool').value || 5;
    S.clocks.unshift({ id: uid(), name: $('#clockName').value.trim() || t('sClockDefault'), pool, start: pool, triggers: '', outcome: '', hard: false, last: null, removed: [], multi: false });
    save(); renderTab();
  },
  'cl-roll': (el) => {
    const c = S.clocks.find((x) => x.id === el.dataset.id);
    const faces = rollDice(c.pool, 6).faces;
    const removed = [];
    faces.forEach((f, i) => { if (f === 1 || (c.hard && f === 6)) removed.push(i); });
    // keep surviving dice first, then the removed ones (shown crossed out)
    const keep = faces.filter((_, i) => !removed.includes(i));
    const gone = faces.filter((_, i) => removed.includes(i));
    c.last = [...keep, ...gone];
    c.removed = gone.map((_, k) => keep.length + k);
    const before = c.pool;
    c.pool = keep.length;
    c.multi = c.pool === 0 && removed.length >= 2;
    addLog('clock', c.name, `${before}d6: ${faces.join(' ')} → ${c.pool ? t('sClockLeft', { n: c.pool }) : t('sClockFired')}`);
    if (!c.pool) toast(t('sClockFiredToast', { name: c.name }), true);
    save(); renderTab();
  },
  'cl-add': (el) => { const c = S.clocks.find((x) => x.id === el.dataset.id); c.pool++; c.start = Math.max(c.start, c.pool); c.last = null; c.removed = []; save(); renderTab(); },
  'cl-sub': (el) => { const c = S.clocks.find((x) => x.id === el.dataset.id); c.pool = Math.max(0, c.pool - 1); c.last = null; c.removed = []; save(); renderTab(); },
  'cl-reset': (el) => { const c = S.clocks.find((x) => x.id === el.dataset.id); c.pool = c.start; c.last = null; c.removed = []; c.multi = false; save(); renderTab(); },
  'cl-del': (el) => { S.clocks = S.clocks.filter((x) => x.id !== el.dataset.id); save(); renderTab(); },

  /* npcs */
  'n-roll': (el) => { npcRoll(el.dataset.k); save(); renderTab(); },
  'n-all': () => {
    NPC_FIELDS.forEach(([k]) => npcRoll(k));
    if (CORE) S.draft.blk = sbRollTemplate(S.draft.tier);
    save(); renderTab();
  },
  'n-role': () => {
    const r = rollChain(TB.role);
    const last = r.steps[r.steps.length - 1];
    const tb = tById(last.id);
    if (r.steps.length > 1) {
      const row = tb.rows[last.idx];
      S.draft.name = row.cells[0] || '';
      S.draft.notes = row.cells.slice(1).join(' ');
      S.draft.job = r.steps[0].main;
    } else S.draft.job = r.steps[0].main;
    logChain('npc', r);
    const tpl = sbMatch(`${S.draft.job} ${S.draft.name}`);
    if (tpl) S.draft.blk = npcBlock(tpl);
    save(); renderTab();
  },
  'n-save': () => {
    const D = S.draft;
    if (!D.name && !D.look && !D.job && !D.blk) return toast(t('sNpcEmpty'), true);
    S.npcs.unshift({ id: uid(), name: D.name || D.blk?.name || '?', handle: D.handle, look: D.look, job: D.job, quirk: D.quirk, mood: D.mood, notes: D.notes, blk: D.blk || null });
    addLog('npc', t('sSaveNpc'), [S.npcs[0].name, D.handle && `"${D.handle}"`, D.job].filter(Boolean).join(' · '));
    S.draft = { ...blankState().draft, list: D.list, tier: D.tier };
    save(); renderTab();
  },
  'n-clear': () => { S.draft = { ...blankState().draft, list: S.draft.list, tier: S.draft.tier }; save(); renderTab(); },
  'n-print-on': (el) => { const n = S.npcs.find((x) => x.id === el.dataset.id); if (n) { n.print = el.checked; save(); renderTab(); } },
  'n-print': () => { if (!renderNpcPrint()) return toast(t('sPrintNone'), true); setTimeout(() => window.print(), 50); },
  'n-del': (el) => { S.npcs = S.npcs.filter((n) => n.id !== el.dataset.id); save(); renderTab(); },

  /* tables */
  't-open': (el) => { S.tbl.open = el.dataset.id; save(); renderTab(); },
  't-roll': (el) => tableRoll(tById(el.dataset.id)),
  't-chain': (el) => { S.tbl.open = el.dataset.id; tableRoll(tById(el.dataset.id)); },

  /* system */
  'clear-log': () => { if (S.log.length && confirm(t('sConfirmLog'))) { S.log = []; save(); renderLog(); } },
  export: () => download(`solo-session-${stamp()}.json`, JSON.stringify(S, null, 1), 'application/json'),
  import: () => $('#importInput').click(),
  'export-log': () => {
    const fmt = new Intl.DateTimeFormat(lang, { dateStyle: 'short', timeStyle: 'short' });
    const txt = S.log.slice().reverse().map((e) => `[${fmt.format(e.at)}] ${e.title}: ${e.text}`).join('\n');
    download(`solo-log-${stamp()}.txt`, txt, 'text/plain');
  },
  reparse: async () => {
    const rec = await idbGet('pdf').catch(() => null);
    if (!rec) return toast(t('sNoStoredPdf'), true);
    toast(t('sParsing'));
    DB = await parsePdf(new Uint8Array(rec));
    await idbSet('parsed', { v: PARSER_VERSION, data: DB });
    resolveRoles();
    renderAll();
    toast(t('sTablesLoaded', { n: DB.tables.length }));
  },
  'clear-all': () => {
    if (!confirm(t('sConfirmAll'))) return;
    S = blankState(); save(); renderAll();
  },
  eject: async () => {
    if (!confirm(t('sConfirmEject'))) return;
    await idbClear();
    localStorage.removeItem(CACHED);
    if (hasDict()) SoloDict.clear();
    location.reload();
  },
  'dict-toggle': () => {
    const on = localStorage.getItem(DICT_ON) === '0';
    localStorage.setItem(DICT_ON, on ? '1' : '0');
    renderAll();
    if (on) dictWarm();
    toast(t(on ? 'sDictOn' : 'sDictOff'));
  },
};

Object.assign(A, SB_ACTS);

function doDice(f) {
  const p = parseFormula(f);
  const r = rollDice(p.n, p.s);
  const total = r.total + p.mod;
  S.dice = { total, label: f, detail: r.faces.length > 1 || p.mod ? `[${r.faces.join(', ')}]${p.mod ? (p.mod > 0 ? '+' : '') + p.mod : ''}` : '' };
  addLog('dice', f, `${S.dice.detail ? S.dice.detail + ' = ' : ''}${total}`);
  renderDice();
}

function missionRoll(k) {
  const tb = { hiring: TB.people, type: TB.mission, twist: TB.twist }[k];
  if (!tb) return;
  const r = rollChain(tb);
  S.mission[k] = k === 'hiring' ? r.short : r.text;
  logChain('mission', r);
  save(); renderTab();
}

function beatTable(type) {
  return { hook: TB.hook, cliff: TB.cliff, dev: TB.dev, climax: TB.climax, res: TB.resolution }[type];
}
function addBeat(type, d6) {
  const r = rollOn(beatTable(type));
  if (!r) return;
  S.beats.push({ id: uid(), type, text: r.text, note: '', done: false, d6: d6 || null });
  addLog('beat', t('beat_' + type), `${d6 ? `1d6=${d6} · ` : ''}${r.dice}=${r.total} → ${r.text}`);
  save(); renderTab();
  const body = $('#tabBody');
  const items = $$('.beat', body);
  items[items.length - 1]?.scrollIntoView({ block: 'nearest' });
}

function buildSlots() {
  const C = S.combat;
  const old = C.slots;
  const slots = [];
  for (const [side, list] of [['crew', C.crew], ['foe', C.foes]]) {
    for (const c of list) {
      const n = attacksOf(c, side);
      for (let i = 0; i < n; i++) {
        const prev = old.find((s) => s.side === side && s.who === c.id && s.n === i);
        slots.push({ side, who: c.id, n: i, value: prev?.value ?? null, nat: prev?.nat ?? null, extra: prev?.extra ?? 0, lost: false });
      }
    }
  }
  C.slots = slots;
}

function npcRoll(k) {
  const D = S.draft;
  if (k === 'name') {
    const list = tById(D.list) || TB.names[rnd(TB.names.length) - 1];
    if (!list) return;
    const r = rollOn(list);
    D.name = r.main;
    addLog('npc', list.title, `${r.dice}=${r.total} → ${r.main}`);
    return;
  }
  const role = NPC_FIELDS.find(([f]) => f === k)[1];
  const tb = TB[role];
  if (!tb) return;
  const r = rollChain(tb);
  D[k] = k === 'job' ? r.short : r.text;
  logChain('npc', r);
}

function tableRoll(tb) {
  const r = rollOn(tb);
  S.tbl.hit = r;
  addLog('table', tb.title, `${r.dice}=${r.total} → ${r.text}`);
  save(); renderTab();
  $('#hitRow')?.scrollIntoView({ block: 'center' });
}

function flash(sel) {
  const el = $(sel);
  if (!el) return;
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
}

/* ---------------- helpers ---------------- */
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
let toastT = 0;
function toast(msg, err) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.toggle('err', !!err);
  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), 2600);
}
function setPath(obj, path, v) {
  const ks = path.split('.');
  let o = obj;
  for (const k of ks.slice(0, -1)) o = o[k];
  o[ks[ks.length - 1]] = v;
}
const getPath = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);
const inputVal = (el) => (el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? '' : +el.value) : el.value);

/* =========================================================
   EVENTS
   ========================================================= */
document.addEventListener('click', (e) => {
  const langBtn = e.target.closest('[data-lang]');
  if (langBtn) {
    setLang(langBtn.dataset.lang);
    if (DB) { renderAll(); dictWarm(); } else applyI18n();
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el || el.dataset.act !== 'toggle-menu') $('#sysMenu').hidden = true;
  if (!el || el.disabled) return;
  const fn = A[el.dataset.act];
  if (fn) fn(el, e);
});

function onField(e, final) {
  const el = e.target;
  if (el.dataset.sb) {
    const b = blkOf(el.closest('[data-blk]')?.dataset.blk || '');
    if (!b) return;
    setPath(b, el.dataset.sb, inputVal(el));
    if (el.dataset.sb === 'hpNow' && +b.hpNow >= 1) { b.deathPen = 0; if (b.trauma) CgTrauma.stabilise(b); }
    save();
    if (final) renderTab();
    return;
  }
  if (el.id === 'tblSearch') {
    S.tbl.q = el.value; save();
    const pos = el.selectionStart;
    renderTab();
    const n = $('#tblSearch'); n.focus(); n.setSelectionRange(pos, pos);
    return;
  }
  if (el.dataset.bind) {
    setPath(S, el.dataset.bind, inputVal(el));
    save();
    if (final && el.dataset.bind.startsWith('mission.')) renderTab();
    return;
  }
  if (el.dataset.coll) {
    const list = getPath(S, el.dataset.coll);
    const item = list?.find((x) => x.id === el.dataset.id);
    if (!item) return;
    item[el.dataset.f] = inputVal(el);
    if (el.dataset.coll === 'checks' && (el.dataset.f === 'floors' || el.dataset.f === 'size')) resizeChecks(item);
    save();
    if (final && (el.dataset.rr !== undefined || el.type === 'checkbox')) renderTab();
    return;
  }
  if (el.dataset.focus !== undefined) {
    const f = S.mission.focus[+el.dataset.focus];
    if (f) { f.v = el.value; save(); }
    return;
  }
  if (el.dataset.chk) {
    const c = S.checks.find((x) => x.id === el.dataset.chk);
    c.items[+el.dataset.i][el.dataset.f] = inputVal(el);
    save();
    return;
  }
  if (el.dataset.slot) {
    const s = S.combat.slots[+el.dataset.slot];
    s.value = el.value === '' ? null : +el.value;
    s.nat = null;
    save();
    if (final) renderTab();
  }
}
document.addEventListener('input', (e) => {
  if (e.target.matches('textarea.auto')) autosize(e.target.parentElement);
  if (e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') onField(e, false);
});
document.addEventListener('change', (e) => {
  const el = e.target;
  const act = el.dataset.actChange;
  if (act) {
    const v = el.value;
    if (act === 'm-focus-any' && v) {
      const tb = tById(v);
      const r = rollChain(tb);
      S.mission.focus.push({ k: tb.title, v: r.text });
      logChain('mission', r);
    } else if (act === 'enc-area') { S.enc.area = +v; }
    else if (act === 'enc-time') { S.enc.time = +v; }
    else if (act === 'c-tactics') { S.combat.tactics = v; }
    else if (act === 'c-from-crew' || act === 'c-from-foes') { if (v) combatAdd(act.slice(7), v); }
    else if (act === 'c-weapon') {
      const c = S.combat[el.dataset.side].find((x) => x.id === el.dataset.id);
      const w = c && cbtBlk(c)?.weapons.find((x) => x.name === v);
      if (w) { c.weapon = w.name; c.base = w.base; }
    }
    else if (act === 'morale-row') { S.combat.moraleRow = +v; S.combat.morale = null; }
    else sbChange(act, v, el);
    save(); renderTab();
    return;
  }
  if (el.id === 'importInput') return importFile(el);
  if (el.id === 'pdfInput') { if (el.files[0]) handlePdf(el.files[0]); el.value = ''; return; }
  if (el.id === 'coreInput') { if (el.files[0]) coreRead(el.files[0]); el.value = ''; return; }
  onField(e, true);
});

async function importFile(el) {
  const f = el.files[0];
  el.value = '';
  if (!f) return;
  try {
    const s = JSON.parse(await f.text());
    if (!s || s.v !== 1) throw new Error('format');
    S = Object.assign(blankState(), s);
    save(); renderAll();
    toast(t('sImported'));
  } catch { toast(t('sImportFail'), true); }
}

/* =========================================================
   GATE / BOOT
   ========================================================= */
function bootLine(txt, cls) {
  const el = $('#bootLog');
  el.innerHTML += `<span class="${cls || ''}">${esc(txt)}</span>\n`;
}
function showGate() {
  $('#app').hidden = true;
  $('#gate').hidden = false;
  applyI18n();
  $('#bootLog').innerHTML = '';
  t('sBoot').split('|').forEach((l, i) => setTimeout(() => bootLine(l, i === 2 ? 'dim' : ''), 120 * i));
}
function gateStatus(msg, err) {
  const el = $('#gateStatus');
  el.textContent = msg;
  el.classList.toggle('err', !!err);
}
async function handlePdf(file) {
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...head) !== '%PDF-') return gateStatus(t('sNotPdf'), true);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const bar = $('#gateProgress');
  bar.hidden = false;
  gateStatus(t('sParsing'));
  try {
    const data = await parsePdf(bytes, (p, n) => {
      bar.firstElementChild.style.width = (p / n * 100).toFixed(1) + '%';
      gateStatus(t('sParsingPage', { p, n }));
    });
    if (!data.oracle || data.tables.length < 10) throw new Error('notables');
    DB = data;
    if ($('#rememberPdf').checked) {
      try {
        await idbSet('pdf', bytes);
        await idbSet('parsed', { v: PARSER_VERSION, data });
        localStorage.setItem(CACHED, '1');
      } catch { /* storage full or blocked: run without cache */ }
    }
    start();
  } catch (err) {
    console.error(err);
    bar.hidden = true;
    gateStatus(err.message === 'notables' ? t('sNoTables') : t('sParseFail', { e: err.message }), true);
  }
}
function start() {
  resolveRoles();
  sbHash();
  if (S.tbl.open && !tById(S.tbl.open)) S.tbl.open = null;
  $('#gate').hidden = true;
  $('#app').hidden = false;
  renderAll();
  dictWarm();
}

(function initGate() {
  const dz = $('#dropZone');
  dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#pdfInput').click(); } });
  ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', (e) => { const f = e.dataTransfer.files[0]; if (f) handlePdf(f); });
})();

async function init() {
  applyI18n();
  await coreLoad();
  if (localStorage.getItem(CACHED)) {
    try {
      const rec = await idbGet('parsed');
      if (rec && rec.v === PARSER_VERSION && rec.data?.tables?.length) { DB = rec.data; return start(); }
      const pdf = await idbGet('pdf');
      if (pdf) {
        showGate();
        $('#gateProgress').hidden = false;
        gateStatus(t('sReparsing'));
        DB = await parsePdf(new Uint8Array(pdf), (p, n) => { $('#gateProgress').firstElementChild.style.width = (p / n * 100) + '%'; });
        await idbSet('parsed', { v: PARSER_VERSION, data: DB });
        return start();
      }
    } catch (e) { console.warn('cache', e); }
  }
  showGate();
}
init();
