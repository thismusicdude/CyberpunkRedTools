/* =========================================================
   NETRUN//GM — NET architecture generator (core rules procedure)
   The roll tables are read once from the user's own core rulebook PDF;
   only the two small tables are kept (localStorage), never the PDF.
   Uses globals from app.js: state, mutate, newFloor, newArchCard, inUse,
   info, A, $, esc, t, toast, render.
   ========================================================= */
'use strict';

const LS_ARCH = 'netrun-gm:archtables:v1';
const GEN_UI = 'netrun-gm:gen:v1';

/* Card names in German and English editions → card names of the deck */
const ICE_NAMES = {
  'höllenhund': 'Hellhound', hellhound: 'Hellhound',
  'säbelzahntiger': 'Sabertooth', sabertooth: 'Sabertooth',
  rabe: 'Raven', raven: 'Raven',
  irrlicht: 'Wisp', wisp: 'Wisp',
  stinktier: 'Skunk', skunk: 'Skunk',
  skorpion: 'Scorpion', scorpion: 'Scorpion',
  viper: 'Asp', asp: 'Asp',
  lich: 'Liche', liche: 'Liche',
  krake: 'Kraken', kraken: 'Kraken',
  riese: 'Giant', giant: 'Giant',
  drache: 'Dragon', dragon: 'Dragon',
  killer: 'Killer',
  passwort: 'Password', password: 'Password',
  datei: 'File', file: 'File',
  kontrollknoten: 'Control Node', 'control node': 'Control Node', controlnode: 'Control Node',
};
const FLOOR_CARDS = new Set(['Password', 'File', 'Control Node']);
const DEMON_BY_DIFF = ['Imp', 'Imp', 'Efreet', 'Balron'];

let archTables = (() => { try { return JSON.parse(localStorage.getItem(LS_ARCH)); } catch { return null; } })();
let gen = Object.assign({ diff: 1, floorsAuto: true, floors: 8, branches: true, demon: 'auto', preview: null },
  (() => { try { return JSON.parse(localStorage.getItem(GEN_UI)) || {}; } catch { return {}; } })());
const saveGen = () => localStorage.setItem(GEN_UI, JSON.stringify({ ...gen, preview: null }));

const d = (s) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return 1 + (a[0] % s); };

/* "Höllenhund x2" / "Höllenhund, Killer" / "Passwort (SG 8)" → [{name, dv}] */
function parseEntry(text) {
  const out = [];
  for (const part of text.split(/,|\band\b|\bund\b/)) {
    const p = part.trim();
    if (!p) continue;
    // DV as "(SG 8)" (German) or "DV8" / "(DV 8)" (English)
    const dv = +(p.match(/\b(?:SG|DV)\s*(\d+)/i) || [])[1] || null;
    const mult = +(p.match(/[x×]\s*(\d+)\s*$/i) || [])[1] || 1;
    const key = p.replace(/\(.*?\)/g, '').replace(/\b(?:SG|DV)\s*\d+\b/ig, '').replace(/[x×]\s*\d+\s*$/i, '')
      .replace(/\s+/g, ' ').trim().toLowerCase();
    const name = ICE_NAMES[key] || ICE_NAMES[key.replace(/\s+/g, '')] || null;
    for (let i = 0; i < mult; i++) out.push({ name: name || p, dv, known: !!name });
  }
  return out;
}

/* ---------------- reading the rulebook ---------------- */
async function scanRulebook(file, onPage) {
  const pdfjs = await import(new URL('lib/pdf.min.mjs', location.href).href);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', location.href).href;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  let lobby = null, body = null;
  for (let p = 1; p <= doc.numPages && !(lobby && body); p++) {
    onPage(p, doc.numPages);
    const pg = await doc.getPage(p);
    const vp = pg.getViewport({ scale: 1 });
    const tc = await pg.getTextContent();
    const raw = tc.items.filter((i) => i.str.trim());
    const items = SoloParser.prep(raw.map((i) => ({ s: i.str, x: i.transform[4], y: vp.height - i.transform[5], w: i.width, h: i.height })));
    const rows = [];
    for (const l of SoloParser.lines(items)) {
      const [first, ...rest] = l.items;
      const k = SoloParser.parseKey(first.s.trim());
      if (!k || k[0] !== k[1] || !rest.length) continue;
      // cells: runs of items separated by wide gaps (table columns)
      const cells = [];
      let prev = null;
      for (const it of rest) {
        if (!prev || it.x - (prev.x + prev.w) > 12) cells.push([it]); else cells[cells.length - 1].push(it);
        prev = it;
      }
      rows.push({ k: k[0], cells: cells.map(SoloParser.joinText) });
    }
    const run = (from, to, nCells) => {
      for (let i = 0; i + (to - from) < rows.length; i++) {
        let ok = true;
        for (let k = from; k <= to; k++) {
          const r = rows[i + k - from];
          if (r.k !== k || r.cells.length !== nCells) { ok = false; break; }
        }
        if (ok) return rows.slice(i, i + to - from + 1);
      }
      return null;
    };
    const text = raw.map((i) => i.str).join(' ');
    if (!lobby && /lobby/i.test(text)) {
      const r = run(1, 6, 1);
      if (r) lobby = { page: p, rows: r.map((x) => ({ k: x.k, text: x.cells[0] })) };
    }
    if (!body) {
      const r = run(3, 18, 4);
      // sanity check: some entries must be recognised as cards
      if (r && r.filter((x) => parseEntry(x.cells[0]).every((e) => e.known)).length >= 12) {
        body = { page: p, rows: r.map((x) => ({ k: x.k, cells: x.cells })) };
      }
    }
  }
  const pages = doc.numPages;
  // easter egg: the German core rulebook also brings its adverts (net-ads.js)
  if (window.NetAds) await NetAds.fromDoc(doc).catch((e) => console.warn('ads', e));
  doc.destroy();
  if (!lobby || !body) return null;
  // DV per difficulty column from the Password rows
  const dvs = [0, 1, 2, 3].map((c) => {
    for (const r of body.rows) { const e = parseEntry(r.cells[c]).find((x) => x.dv); if (e) return e.dv; }
    return null;
  });
  return { lobby: lobby.rows, body: body.rows, dvs, page: lobby.page, pages, name: file.name };
}

/* ---------------- generating ---------------- */
function generate() {
  const T = archTables;
  const steps = [];
  const total = gen.floorsAuto ? [d(6), d(6), d(6)] : null;
  const N = total ? total.reduce((a, b) => a + b, 0) : Math.max(1, Math.min(40, +gen.floors || 1));
  steps.push(total ? t('genStepFloors', { r: total.join('+'), n: N }) : t('genStepFixed', { n: N }));

  // branches: d10, 7+ adds a branch, roll again until it fails
  let branches = 0, rolled = 0;
  if (gen.branches) {
    const rolls = [];
    for (let i = 0; i < 6; i++) { const r = d(10); rolls.push(r); if (r >= 7) branches++; else break; }
    steps.push(t('genStepBranch', { r: rolls.join(', '), n: branches }));
    rolled = branches;
  }
  // split floors: the main branch stays the longest, branches start at floor 2 or deeper
  let len = branches ? Math.floor(N / (branches + 1)) : 0;
  let main = N - len * branches;
  while (branches && (len < 1 || main <= len || main < 3)) {
    if (len > 1) len--; else branches--;
    main = N - len * branches;
  }
  if (branches < rolled) steps.push(t('genStepNoRoom', { n: branches }));

  const used = new Set();
  const roll = (lobbyFloor) => {
    for (let tries = 0; ; tries++) {
      let r, text;
      if (lobbyFloor) { r = d(6); text = T.lobby.find((x) => x.k === r)?.text; }
      else { r = d(6) + d(6) + d(6); text = T.body.find((x) => x.k === r)?.cells[gen.diff]; }
      const entries = parseEntry(text || '?');
      const dupBlocked = entries.some((e) => e.name !== 'File' && e.name !== 'Control Node');
      if (tries < 30 && dupBlocked && used.has((lobbyFloor ? 'L' : 'B') + text)) continue;
      used.add((lobbyFloor ? 'L' : 'B') + text);
      return { r, text, entries, lobby: lobbyFloor };
    }
  };
  const floors = [];
  for (let i = 1; i <= main; i++) floors.push({ branch: 0, pos: i, ...roll(i <= 2) });
  // branch off at floor 2 … main-1; the highest split gets the first letter, like on the board's map
  const froms = Array.from({ length: branches }, () => 2 + d(Math.max(1, main - 2)) - 1).sort((a, b) => b - a);
  for (let b = 1; b <= branches; b++) {
    for (let i = 1; i <= len; i++) floors.push({ branch: b, from: froms[b - 1], pos: i, ...roll(false) });
  }
  const hasNode = floors.some((f) => f.entries.some((e) => e.name === 'Control Node'));
  const demon = gen.demon === 'none' || !hasNode ? null : gen.demon === 'auto' ? DEMON_BY_DIFF[gen.diff] : gen.demon;
  return { N, main, branches, len, floors, demon, steps, diff: gen.diff };
}

function applyPreview() {
  const P = gen.preview;
  if (!P) return;
  if (state.floors.some((f) => f.cards.length) && !confirm(t('genConfirm'))) return;
  mutate(() => {
    state.floors = [];
    let demonPlaced = !P.demon;
    const mainIds = [];
    const last = {};
    for (const f of P.floors) {
      // the main line stacks up, a branch starts on top of its floor of the main line
      const fl = newFloor(f.branch ? last[f.branch] || mainIds[f.from - 1] : mainIds.length ? mainIds[mainIds.length - 1] : null);
      fl.label = f.lobby ? t('genLobby') : '';
      if (f.branch) last[f.branch] = fl.id;
      else mainIds.push(fl.id);
      for (const e of f.entries) {
        const c = newArchCard(e.name);
        if (FLOOR_CARDS.has(e.name)) c.dv = e.dv;
        fl.cards.push(c);
        if (!demonPlaced && e.name === 'Control Node') { fl.cards.push(newArchCard(P.demon)); demonPlaced = true; }
      }
      state.floors.push(fl);
    }
    state.runnerFloor = null;
    state.turn = 1;
    ui.selected = state.floors[0]?.id ?? null;
    saveUI();
  }, () => t('logGen', { n: P.N, d: t('diff' + P.diff) }));
  closeGen();
  const sc = $('#archScroll');
  sc.scrollTop = sc.scrollHeight;
}

/* ---------------- modal ---------------- */
function genModal() {
  let m = $('#genModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'genModal';
    m.className = 'gen-modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target === m) closeGen(); });
    m.addEventListener('change', onGenChange);
  }
  return m;
}
function closeGen() { const m = $('#genModal'); if (m) m.hidden = true; }

function renderGen(status) {
  const m = genModal();
  m.hidden = false;
  const T = archTables;
  const floorLi = (f) => `<li class="${f.lobby ? 'lobby' : ''}">
      <span class="gf">${f.branch ? String.fromCharCode(65 + f.branch) + f.pos : f.pos}</span>
      <span class="gr">${f.lobby ? '1W6' : '3W6'}=${f.r}</span>
      <span class="gc">${f.entries.map((e) => `<b class="${e.known ? '' : 'unk'}">${esc(cardName(e.name))}${e.dv ? ` <small>${esc(t('stDV'))}${e.dv}</small>` : ''}</b>`).join(' ')}</span>
      <span class="gt">${esc(f.text)}</span></li>`;
  const P = gen.preview;
  m.innerHTML = `<div class="gen-box">
    <header><h2>${t('genTitle')}</h2><button class="mini" data-act="gen-close" aria-label="${esc(t('genClose'))}">✕</button></header>
    ${!T ? `
      <p class="gen-p">${t('genNeedBook')}</p>
      <label class="drop gen-drop" tabindex="0">
        <input type="file" id="genPdf" accept=".pdf,application/pdf" hidden>
        <span class="drop-title">${t('genDrop')}</span>
        <span class="drop-hint">${t('genDropHint')}</span>
      </label>
      <p class="buy">${t('buyCore')}</p>
      <div class="gen-status ${status?.err ? 'err' : ''}">${esc(status?.msg || '')}</div>` : `
      <div class="gen-opts">
        <div><span class="glbl">${t('genDiff')}</span>
          <div class="gseg">${[0, 1, 2, 3].map((i) => `<button class="${gen.diff === i ? 'on' : ''}" data-act="gen-diff" data-i="${i}">${t('diff' + i)}${T.dvs[i] ? ` <small>${esc(t('stDV'))}${T.dvs[i]}</small>` : ''}</button>`).join('')}</div></div>
        <div><span class="glbl">${t('genFloors')}</span>
          <label class="gopt"><input type="radio" name="gfl" value="auto" ${gen.floorsAuto ? 'checked' : ''}> 3W6</label>
          <label class="gopt"><input type="radio" name="gfl" value="fix" ${gen.floorsAuto ? '' : 'checked'}> <input type="number" class="num" id="genN" min="1" max="40" value="${gen.floors}"></label></div>
        <div><label class="gopt"><input type="checkbox" id="genBr" ${gen.branches ? 'checked' : ''}> ${t('genBranches')}</label></div>
        <div><span class="glbl">${t('genDemon')}</span>
          <select id="genDemon">${['auto', 'Imp', 'Efreet', 'Balron', 'none'].map((v) => `<option value="${v}" ${gen.demon === v ? 'selected' : ''}>${v === 'auto' ? t('genDemonAuto', { d: cardName(DEMON_BY_DIFF[gen.diff]) }) : v === 'none' ? t('genDemonNone') : cardName(v)}</option>`).join('')}</select></div>
      </div>
      <div class="gen-act">
        <button class="btn btn-hot" data-act="gen-roll">${t('genRoll')}</button>
        <button class="btn" data-act="gen-apply" ${P ? '' : 'disabled'}>${t('genApply')}</button>
      </div>
      ${P ? `<div class="gen-prev">
        <p class="gen-steps">${P.steps.map(esc).join(' · ')}${P.branches ? ' · ' + esc(t('genSplit', { m: P.main, b: P.branches, l: P.len })) : ''}${P.demon ? ' · ' + esc(t('genDemonIs', { d: cardName(P.demon) })) : ''}</p>
        <ol class="gen-list">${P.floors.map((f, i) => (f.branch && (i === 0 || P.floors[i - 1].branch !== f.branch)
          ? `<li class="gsep">${esc(t('genBranchHead', { b: String.fromCharCode(65 + f.branch), f: f.from }))}</li>` : '') + floorLi(f)).join('')}</ol>
      </div>` : `<p class="gen-p muted">${t('genIntro')}</p>`}
      <footer>${esc(t('genSource', { f: T.name, p: T.page }))} · <button class="link" data-act="gen-forget">${t('genReload')}</button> · <button class="link danger" data-act="gen-eject">${t('mGenEject')}</button></footer>`}
  </div>`;
  const inp = $('#genPdf');
  if (inp) {
    inp.addEventListener('change', () => inp.files[0] && loadBook(inp.files[0]));
    const dz = inp.closest('.drop');
    dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
    ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
    dz.addEventListener('drop', (e) => { const f = e.dataTransfer.files[0]; if (f) loadBook(f); });
  }
}

async function loadBook(file) {
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...head) !== '%PDF-') return renderGen({ msg: t('genNotPdf'), err: true });
  renderGen({ msg: t('genScanning', { p: 0, n: '…' }) });
  try {
    let last = 0;
    const res = await scanRulebook(file, (p, n) => {
      if (Date.now() - last < 120) return;
      last = Date.now();
      const s = $('#genModal .gen-status');
      if (s) s.textContent = t('genScanning', { p, n });
    });
    if (!res) return renderGen({ msg: t('genNotFound'), err: true });
    archTables = res;
    localStorage.setItem(LS_ARCH, JSON.stringify(res));
    toast(t('genFound', { p: res.page }));
    renderGen();
  } catch (e) {
    console.error(e);
    renderGen({ msg: t('genFail', { e: e.message }), err: true });
  }
}

function onGenChange(e) {
  const el = e.target;
  if (el.name === 'gfl') gen.floorsAuto = el.value === 'auto';
  else if (el.id === 'genN') { gen.floors = Math.max(1, Math.min(40, +el.value || 1)); gen.floorsAuto = false; }
  else if (el.id === 'genBr') gen.branches = el.checked;
  else if (el.id === 'genDemon') gen.demon = el.value;
  else return;
  saveGen();
  renderGen();
}

Object.assign(A, {
  'gen-open': () => renderGen(),
  'gen-close': () => closeGen(),
  'gen-diff': (el) => { gen.diff = +el.dataset.i; saveGen(); renderGen(); },
  'gen-roll': () => { gen.preview = generate(); renderGen(); },
  'gen-apply': () => applyPreview(),
  'gen-eject': () => {
    if (!archTables) return toast(t('genNoBook'), true);
    if (!confirm(t('genConfirmEject'))) return;
    archTables = null; gen.preview = null;
    localStorage.removeItem(LS_ARCH);
    closeGen();
    toast(t('genEjected'));
  },
  'gen-forget': () => { archTables = null; localStorage.removeItem(LS_ARCH); gen.preview = null; renderGen(); },
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#genModal') && !$('#genModal').hidden) closeGen(); });
