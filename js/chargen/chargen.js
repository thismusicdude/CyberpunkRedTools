/* =========================================================
   CHAR//GEN — character generator after the German core rulebook.
   Every table, description and rule number comes from the user's own
   PDF (see cg-parser.js). German UI only, because only the German
   edition is parsed.
   ========================================================= */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const letters = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
const euro = (n) => `${(+n || 0).toLocaleString('de-DE')} €`;

const DATA_VERSION = CgParser.VERSION; // bumped by the parser when the stored data changes shape
const SOLO_SNAPS = 'netrun-cg:solo:v1'; // characters handed over to SOLO//MODE, by id
const CUR = 'netrun-cg:cur:v1';
const ROSTER = 'netrun-cg:chars:v1';
const CACHED = 'netrun-cg:cached';
const STATS = CgParser.STATS;
/* Used only when the book text cannot be found; normally all of it is read from the PDF. */
const FALLBACK = {
  methods: { kind: 'Straßenkind', edge: 'Edgerunner', paket: 'Komplettpaket' },
  rules: { statPoints: 62, statMin: 2, statMax: 8, skillPoints: 86, skillMin: 2, skillMax: 6, basicMin: 2, money: 2550, fashion: 800, extra: 500 },
};
const METHOD_KEYS = ['kind', 'edge', 'paket'];
const STEPS = [['role', 'Rolle'], ['life', 'Lebensweg'], ['rlife', 'Rollen-Lebensweg'], ['stats', 'Attribute'], ['skills', 'Fertigkeiten'], ['gear', 'Ausrüstung'], ['id', 'Identität']];
const SHOP_KINDS = [['gear', 'Waffen, Panzerung, Ausrüstung'], ['cyber', 'Cyberware'], ['mode', 'Mode']];

let DB = null;   // parsed rulebook data
let S = null;    // current character
const UI = { start: false, lifeTab: 0, wzTab: 0, editing: new Set(), ownOpen: new Set(), skillQ: '', pickQ: '', pickCat: 'all' };

/* ---------------- dice ---------------- */
const rnd = (n) => 1 + Math.floor(Math.random() * n);
const roll = (n, s) => { let t = 0; for (let i = 0; i < n; i++) t += rnd(s); return t; };
const pick = (arr) => arr[rnd(arr.length) - 1];
function rowFor(t, total) {
  let i = t.rows.findIndex((r) => total >= r.range[0] && total <= r.range[1]);
  if (i < 0) i = total < t.rows[0].range[0] ? 0 : t.rows.length - 1;
  return i;
}
const rollRow = (t) => rowFor(t, roll(t.dice?.n || 1, t.dice?.s || 10));
const cell = (t, i, c = 0) => (t && t.rows[i] ? t.rows[i].cells[c] || '' : '');

/* ---------------- book data ---------------- */
const info = () => DB.info || {};
const rule = (k) => info().rules?.[k] ?? FALLBACK.rules[k];
const method = (k = S.method) => ({ key: k, name: FALLBACK.methods[k], sub: '', desc: '', ...(info().methods || []).find((m) => m.key === k) });
const statName = (s) => info().stats?.[s]?.name || s;
const bookPage = (printed) => printed + (info().pageOffset || 0); // printed page → PDF page
const role = () => DB.roles.find((r) => r.key === S.role) || DB.roles[0];
const life = () => DB.lifepath;
const isCount = (t) => t.minus > 0;
const isRevenge = (t) => /rache/i.test(t.title);
const revengeT = () => life().find(isRevenge);
const isCulture = (t) => /kulturelle herkunft/i.test(t.title);
const optionsOf = (item) => item.split(/\s+oder\s+/).map((s) => s.trim()).filter(Boolean);
const label = (t) => (!isCount(t) && t.columns.length === 1 && ((/\?$/.test(t.columns[0]) && !/\?$/.test(t.title))
  || DB.lifepath.some((o) => o !== t && o.title === t.title)) ? t.columns[0] : t.title);
const findTable = (id) => life().find((t) => t.id === id) || (role().lifepath || []).find((t) => t.id === id);

/** Role lifepath entry that depends on an earlier choice ("Wenn auf See spezialisiert …"). */
function conditionOf(rl, t) {
  if (t.choice) return null;
  const i = rl.indexOf(t);
  const choices = rl.slice(0, i).filter((x) => x.choice);
  const title = t.title.toLowerCase();
  for (const c of choices) {
    let hit = c.choice.findIndex((o) => o.split(' ').length > 1 && title.includes(o.toLowerCase()));
    if (hit < 0 && /^(wenn|falls)\b/i.test(t.title)) {
      const words = t.title.split(/[^\p{L}]+/u).slice(1).filter((w) => /^\p{Lu}/u.test(w) && w.length >= 3);
      hit = c.choice.findIndex((o) => words.some((w) => o.toLowerCase().includes(w.toLowerCase())));
    }
    if (hit < 0) {
      const key = c.choice.map((o) => o.split(' ')).find((ws) => ws.length > 1);
      if (key && title.includes(key[key.length - 1].toLowerCase())) hit = c.choice.findIndex((o) => o.split(' ').length > 1);
    }
    if (hit >= 0) return { choice: c, opt: hit };
  }
  return null;
}
const activeRL = (rl, t) => { const c = conditionOf(rl, t); return !c || (S.rlp[c.choice.id]?.opt ?? 0) === c.opt; };

/** Lifepath tabs: the book's order, cut where a new topic starts. */
function lifeTabs() {
  const defs = [['Herkunft', null], ['Motivation', (t) => /motivation/i.test(t.title)], ['Familie', (t) => /famil/i.test(t.title)],
    ['Beziehungen', isCount], ['Ziele', (t) => /lebensziel/i.test(t.title)]];
  const tabs = defs.map(([name]) => ({ name, tables: [] }));
  let g = 0;
  for (const t of life()) {
    if (isRevenge(t)) continue;
    for (let k = defs.length - 1; k > g; k--) if (defs[k][1](t)) { g = k; break; }
    tabs[g].tables.push(t);
  }
  return tabs.filter((x) => x.tables.length);
}

/* clothing styles from the book's "Kleidungsstil" column split the template outfit into gear and fashion */
function fashionStyles() {
  for (const t of life()) {
    const ci = t.columns.findIndex((c) => /kleidungsstil/i.test(c));
    if (ci >= 0) return t.rows.map((r) => (r.cells[ci] || '').split('(')[0].trim()).filter(Boolean);
  }
  return [];
}
function gearGroups(r = role()) {
  const styles = fashionStyles();
  const fash = (it) => styles.some((st) => it.startsWith(st + ':'));
  const out = (r.outfit || []).map((it, i) => ({ it, key: 'outfit:' + i }));
  return [
    { name: 'Waffen & Panzerung', items: (r.weapons || []).map((it, i) => ({ it, key: 'weapons:' + i })) },
    { name: 'Ausrüstung', items: out.filter((x) => !fash(x.it)) },
    { name: 'Mode', items: out.filter((x) => fash(x.it)) },
    { name: 'Cyberware', items: (r.cyber?.items || []).map((it, i) => ({ it, key: 'cyber:' + i })), note: r.cyber?.loss ? `${r.cyber.loss} MEN-Verlust` : '' },
  ];
}
const gearPick = (x) => { const o = optionsOf(x.it); return o[S.gear[x.key] ?? 0] ?? o[0]; };

/* ---------------- skills ---------------- */
const baseName = (n) => n.replace(/\s*\(x2\)/, '').trim();
const isBasic = (n) => (info().basics || []).some((b) => letters(b) === letters(baseName(n)));
const skillCost = (sk) => sk.lvl * (sk.x2 ? 2 : 1);
const isX2 = (name) => /\(x2\)/.test(name) || !!attOf(name)?.x2;
const skillMin = (sk) => (S.method === 'edge' ? rule('skillMin') : S.method === 'paket' && isBasic(sk.name) ? rule('basicMin') : 0);
const skillTotal = () => (S.skills || []).reduce((a, s) => a + skillCost(s), 0);
function attOf(name) {
  const A = DB.skillAtt;
  const n = baseName(name);
  const base = n.replace(/\s*\(.*?\)\s*/g, ' ').trim();
  if (A[n]) return A[n];
  if (A[base]) return A[base];
  const k = Object.keys(A).find((k) => k.replace(/\s*\(.*?\)\s*/g, ' ').trim() === base || k.startsWith(base + ' ') || base.startsWith(k + ' '));
  return k ? A[k] : null;
}
function skillDesc(name) {
  const D = info().skills || {};
  const n = baseName(name), base = n.replace(/\s*\(.*?\)\s*/g, ' ').trim();
  return D[n] || D[base] || D[Object.keys(D).find((k) => k.startsWith(base + ' ') || base.startsWith(k + ' ')) || ''] || '';
}
/** Skills on offer: the role's list; Komplettpaket also every other skill of the book. */
function skillPool() {
  const names = role().skills.map((s) => s.name);
  if (S.method !== 'paket') return names;
  const seen = new Set(names.map((n) => letters(baseName(n))));
  return names.concat([...(info().basics || []), ...Object.keys(DB.skillAtt)].filter((n) => {
    const k = letters(baseName(n));
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }));
}
function rollSkills(random = true) {
  const tpl = role().skills;
  const list = skillPool().map((name) => {
    const s = { name, lvl: 0, x2: isX2(name) };
    s.lvl = S.method === 'kind' ? (tpl.find((x) => x.name === name)?.lvl ?? 0) : skillMin(s);
    return s;
  });
  if (S.method !== 'kind' && random) {
    const own = new Set(tpl.map((s) => s.name));
    const cand = list.filter((s) => own.has(s.name));
    let left = rule('skillPoints') - list.reduce((a, s) => a + skillCost(s), 0);
    for (let guard = 0; left > 0 && guard < 5000; guard++) {
      const s = pick(cand);
      const c = s.x2 ? 2 : 1;
      if (s.lvl < rule('skillMax') && c <= left) { s.lvl++; left -= c; }
    }
  }
  S.skills = list;
}

/* ---------------- character ---------------- */
function blankChar() {
  return { id: uid(), name: '', handle: '', role: DB.roles[0].key, method: 'kind', stats: {}, statRoll: null, statRolls: null,
    skills: null, lp: {}, rlp: {}, own: {}, ownLife: [], gear: {}, shop: [], notes: '', wiz: null, view: 'sheet', locked: false, inv: null, play: null, created: Date.now() };
}
const setRow = (n) => { S.statRoll = n; S.statRolls = null; STATS.forEach((s, i) => { S.stats[s] = role().stats[n - 1][i]; }); };
const setStatRow = (s, n) => { S.statRolls = S.statRolls || {}; S.statRolls[s] = n; S.stats[s] = role().stats[n - 1][STATS.indexOf(s)]; };
function rollStats(random = true) {
  S.statRoll = null; S.statRolls = null;
  if (S.method === 'kind') return setRow(rnd(10));
  if (S.method === 'edge') return STATS.forEach((s) => setStatRow(s, rnd(10)));
  STATS.forEach((s) => { S.stats[s] = rule('statMin'); });
  if (!random) return;
  for (let left = rule('statPoints') - STATS.length * rule('statMin'), guard = 0; left > 0 && guard < 5000; guard++) {
    const s = pick(STATS);
    if (S.stats[s] < rule('statMax')) { S.stats[s]++; left--; }
  }
}
function rollGear(random = true) {
  S.gear = {};
  if (!random) return;
  for (const g of gearGroups()) for (const x of g.items) { const o = optionsOf(x.it); if (o.length > 1) S.gear[x.key] = rnd(o.length) - 1; }
}
function rollLifeTable(t) {
  if (isRevenge(t)) return;
  if (isCount(t)) {
    const n = rnd(10);
    const old = S.lp[t.id]?.items || [];
    const kept = old.reduce((m, e, k) => (e.name || e.note ? k + 1 : m), 0); // named people stay, even with a lower roll
    S.lp[t.id] = { roll: n, items: Array.from({ length: Math.max(0, n - t.minus, kept) }, (_, k) => ({ ...newEntry(t), name: old[k]?.name || '', note: old[k]?.note || '' })) };
    return;
  }
  const v = t.perColumn ? { idxs: t.columns.map(() => rollRow(t)) } : { idx: rollRow(t) };
  if (isCulture(t)) v.lang = pick(langsOf(t, v.idx));
  S.lp[t.id] = v;
}
function newEntry(t) {
  const e = { idxs: t.columns.map(() => rollRow(t)) };
  const rev = revengeT();
  if (/feind/i.test(t.title) && rev) e.rev = rollRow(rev);
  return e;
}
const langsOf = (t, i) => (cell(t, i, 1) || '').split(/\s*,\s*/).map((s) => s.trim()).filter(Boolean);
const rollRL = (t) => { S.rlp[t.id] = t.choice ? { opt: rnd(t.choice.length) - 1 } : { idx: rollRow(t) }; };
function rollRoleLife() { S.rlp = {}; (role().lifepath || []).forEach(rollRL); }
function rollLife() { S.lp = {}; life().forEach(rollLifeTable); rollRoleLife(); }
function rollAll() { rollStats(); rollSkills(); rollGear(); rollLife(); }
/** Fresh start for the guided creation: stats, skills and gear wait for the player. */
function setupMethod() { rollStats(false); rollSkills(false); rollGear(false); S.shop = S.shop || []; }

/* ---------------- derived ---------------- */
/** Derived values. The humanity loss is the sum of the installed cyberware's values from the book's
    cyberware tables (cyberLoss in cg-play.js), plus losses and therapy entered in the play view. */
function derived() {
  const st = S.stats;
  const hp = 10 + 5 * Math.ceil(((+st.KRA || 0) + (+st.WIL || 0)) / 2);
  const loss = cyberLoss();
  const adj = humAdj();
  const humMax = (+st.EMP || 0) * 10;
  const hum = Math.min(humMax, humMax - loss + adj);
  return { hp, wound: Math.ceil(hp / 2), death: +st.KRA || 0, hum, humMax, empNow: Math.max(0, Math.floor(hum / 10)), loss, adj };
}
function cultureLang() {
  const t = life().find(isCulture);
  return t && S.lp[t.id]?.lang ? S.lp[t.id].lang : null;
}
const statTotal = () => STATS.reduce((a, s) => a + (+S.stats[s] || 0), 0);
function shopSums() {
  const sum = (f) => (S.shop || []).filter(f).reduce((a, x) => a + (+x.price || 0), 0);
  return { money: sum((x) => x.kind !== 'mode'), fashion: sum((x) => x.kind === 'mode') };
}
/** Rule problems of the current step (shown, not blocking). */
function problems(step) {
  const out = [];
  if (step === 'stats' && S.method === 'paket') {
    const t = statTotal();
    if (t !== rule('statPoints')) out.push(`${rule('statPoints') - t} Attributspunkte offen`);
  }
  if (step === 'skills' && S.method !== 'kind') {
    const t = skillTotal();
    if (t !== rule('skillPoints')) out.push(t > rule('skillPoints') ? `${t - rule('skillPoints')} Fertigkeitspunkte zu viel` : `${rule('skillPoints') - t} Fertigkeitspunkte offen`);
  }
  if (step === 'gear' && S.method === 'paket') {
    const m = shopSums();
    if (m.money > rule('money')) out.push(`${euro(m.money - rule('money'))} über dem Budget`);
    if (m.fashion > rule('fashion')) out.push(`${euro(m.fashion - rule('fashion'))} über dem Mode-Budget`);
  } else if (step === 'gear') {
    const m = shopSums();
    if (m.money + m.fashion > rule('extra')) out.push(`${euro(m.money + m.fashion - rule('extra'))} mehr als das Bargeld`);
  }
  return out;
}

/* ---------------- shared bits ---------------- */
const tileSet = (t, col, cur, attrs, extra = '') => `<div class="tiles">${t.rows.map((r, i) => `<button class="tile ${i === cur ? 'on' : ''}" ${attrs} data-i="${i}">
  <span class="k">${esc(r.key)}</span>${col < 0
    ? `<span><b>${esc(r.cells[0] || '')}</b>${r.cells.slice(1).filter(Boolean).map((c) => `<small>${esc(c)}</small>`).join('')}</span>`
    : `<span>${esc(r.cells[col] || r.cells.find(Boolean) || '')}</span>`}</button>`).join('')}${extra}</div>`;
/** A rolled value as readable text; a click on it opens the list of all rows, the last of them "Eigene Antwort".
    key: lp:<table> / rl:<table> (one answer), col:<table>:<column>, ent:<table>:<entry>:<column|rev>. */
function pickView(key, t, col, cur, attrs) {
  const txt = (r) => r.cells[col] || r.cells.find(Boolean) || '';
  const id = ownIdOf(key);
  const own = ownOn(id);
  if (UI.editing.has(key)) {
    return `<select class="field" data-key="${key}" ${attrs}>${t.rows.map((r, i) => `<option value="${i}" ${i === cur && !own ? 'selected' : ''}>${esc(r.key)}: ${esc(txt(r))}</option>`).join('')}
      <option value="own" ${own ? 'selected' : ''}>✎ Eigene Antwort …</option></select>`;
  }
  if (own) return `<button class="pick own" data-act="edit" data-key="${key}" data-ownpick="${id}" title="Anderen Eintrag wählen">${ownPickHTML(id)}<i>✎</i></button>${ownField(id)}`;
  const r = t.rows[cur];
  return `<button class="pick" data-act="edit" data-key="${key}" title="Anderen Eintrag wählen">${r ? `<span class="rk">${esc(r.key)}</span>${esc(txt(r))}` : '–'}<i>✎</i></button>`;
}
const dieBtn = (act, id, title = 'Neu würfeln') => `<button class="mini die" data-act="${act}" data-id="${id}" title="${title}">↻</button>`;
const entryName = (t) => t.title.replace(/^Deine?\s+/i, '').replace(/\(.*?\)/g, '').replace(/e$/, '');

/* ---------------- lifepath ---------------- */
/* Own answers: every question that can be rolled also takes an own text instead of the book's answer.
   S.own is keyed like the question: "<table>" for one answer, "<table>:<column>" for a column of a
   per-column table, "<table>:<entry>:<column|rev>" for an entry of Freunde/Feinde/Liebschaften.
   S.ownLife holds free entries (topic + text) of the "Eigenes" tab. */
const ownIdOf = (key) => key.split(':').slice(1).join(':');
const ownTxt = (id) => (S.own?.[id] || '').trim();
const ownText = (t) => ownTxt(t.id);
const ownOn = (id) => !!ownTxt(id) || UI.ownOpen.has(id);
/** Drop an own answer, and with a table id also those of its columns and entries. */
function ownClear(id) {
  for (const k of Object.keys(S.own || {})) if (k === id || k.startsWith(id + ':')) delete S.own[k];
  for (const k of [...UI.ownOpen]) if (k === id || k.startsWith(id + ':')) UI.ownOpen.delete(k);
}
const ownPickHTML = (id) => `<span class="rk">eigen</span>${ownTxt(id) ? esc(ownTxt(id)) : '<em class="muted">Eigene Antwort …</em>'}`;
const ownField = (id) => `<div class="own-field"><input class="field sm" data-own="${id}" value="${esc(S.own?.[id] || '')}" placeholder="Deine eigene Antwort" aria-label="Eigene Antwort"></div>`;
const ownTile = (id) => `<button class="tile tile-own ${ownOn(id) ? 'on' : ''}" data-act="own-pick" data-id="${id}"><span class="k">✎</span>
  <span><b>Eigene Antwort</b><small>${ownTxt(id) ? esc(ownTxt(id)) : 'selbst ausdenken statt würfeln'}</small></span></button>`;
/** Tiles of a question (assistant) with the own-answer tile and, when chosen, its text field. */
const ownTiles = (t, col, cur, attrs, id) => tileSet(t, col, ownOn(id) ? -1 : cur, attrs, ownTile(id)) + (ownOn(id) ? ownField(id) : '');
function ownLifeHTML() {
  const list = S.ownLife || [];
  return `<article class="lp own-life"><header><h4>Eigene Einträge</h4><small>frei, z. B. Geheimnisse, Kontakte, Narben</small></header>
    ${list.map((x, i) => `<div class="own-row"><input class="field sm" data-ownlife="${i}:k" value="${esc(x.k || '')}" placeholder="Thema" aria-label="Thema">
      <input class="field sm" data-ownlife="${i}:v" value="${esc(x.v || '')}" placeholder="Text" aria-label="Text">
      <button class="mini" data-act="ol-del" data-i="${i}" title="Eintrag entfernen">×</button></div>`).join('')}
    <button class="btn" data-act="ol-add">+ Eigener Eintrag</button></article>`;
}
const lifeTable = (t, tiles) => lifeTableBase(t, tiles);
const roleTable = (rl, t, tiles) => roleTableBase(rl, t, tiles);
function lifeTableBase(t, tiles) {
  const v = S.lp[t.id] || {};
  const head = `<header><h4>${esc(label(t))}</h4><small>${t.dice.n}W${t.dice.s}${t.minus ? ' − ' + t.minus : ''} · S. ${printed(t.page)}</small>${dieBtn('lp-roll', t.id)}</header>`;
  const intro = tiles && t.intro ? `<p class="desc">${esc(t.intro)}</p>` : '';
  if (isCount(t)) {
    const rev = revengeT();
    const items = v.items || [];
    return `<article class="lp" data-info="table:${t.id}">${head}${intro}
      <div class="count">Wurf <b>${v.roll ?? '–'}</b> − ${t.minus} → <b>${items.length}</b>
        <button class="mini" data-act="lp-add" data-id="${t.id}" title="Eintrag hinzufügen">+</button>
        ${items.length ? `<button class="mini" data-act="lp-del" data-id="${t.id}" title="Letzten Eintrag entfernen">−</button>` : ''}</div>
      ${items.map((e, n) => `<div class="sub"><div class="ent-head"><b>${esc(entryName(t))} ${n + 1}</b>
        <input class="field sm ent-name" data-entname="${t.id}:${n}" value="${esc(e.name || '')}" placeholder="Name" aria-label="Name: ${esc(entryName(t))} ${n + 1}"></div>
        ${t.columns.map((c, ci) => `<div class="val">${t.columns.length > 1 ? `<span class="k">${esc(c)}</span>` : ''}${pickView(`ent:${t.id}:${n}:${ci}`, t, ci, e.idxs[ci], `data-entry="${t.id}:${n}:${ci}"`)}</div>`).join('')}
        ${rev && e.rev != null ? `<div class="val"><span class="k">${esc(rev.title)}: ${esc(rev.columns[0] || '')}</span>${pickView(`ent:${t.id}:${n}:rev`, rev, 0, e.rev, `data-entry="${t.id}:${n}:rev"`)}</div>` : ''}
        <textarea class="field sm ent-note" data-entnote="${t.id}:${n}" rows="2" placeholder="Notizen" aria-label="Notizen: ${esc(entryName(t))} ${n + 1}">${esc(e.note || '')}</textarea>
      </div>`).join('')}
    </article>`;
  }
  if (t.perColumn) {
    return `<article class="lp" data-info="table:${t.id}">${head}${intro}${t.columns.map((c, ci) => `<div class="val"><span class="k">${esc(c)}</span>${tiles
      ? ownTiles(t, ci, v.idxs?.[ci], `data-act="lp-col" data-id="${t.id}" data-c="${ci}"`, `${t.id}:${ci}`)
      : pickView(`col:${t.id}:${ci}`, t, ci, v.idxs?.[ci], `data-col="${t.id}:${ci}"`)}</div>`).join('')}</article>`;
  }
  const i = v.idx ?? 0;
  let more = '';
  if (isCulture(t)) {
    more = `<div class="val"><span class="k">Muttersprache (Sprache 4)</span><div class="seg">${langsOf(t, i).map((l) => `<button data-act="lp-lang" data-id="${t.id}" data-l="${esc(l)}" class="${l === v.lang ? 'on' : ''}">${esc(l)}</button>`).join('')}</div></div>`;
  } else if (!tiles && !ownOn(t.id)) {
    more = t.columns.slice(1).map((c, ci) => cell(t, i, ci + 1)).filter(Boolean).map((x) => `<p class="desc">${esc(x)}</p>`).join('');
  }
  const main = tiles ? ownTiles(t, isCulture(t) ? 0 : -1, i, `data-act="lp-set" data-id="${t.id}"`, t.id) : pickView(`lp:${t.id}`, t, 0, i, `data-idx="lp:${t.id}"`);
  return `<article class="lp" data-info="table:${t.id}">${head}${intro}<div class="val">${!tiles && t.columns.length > 1 ? `<span class="k">${esc(t.columns[0])}</span>` : ''}${main}</div>${more}</article>`;
}
function roleTableBase(rl, t, tiles) {
  const v = S.rlp[t.id] || {};
  if (t.choice) {
    const own = ownOn(t.id);
    return `<article class="lp" data-info="table:${t.id}"><header><h4>${esc(t.title)}</h4><small>Wahl · S. ${printed(t.page)}</small>${dieBtn('rl-roll', t.id, 'Zufällig wählen')}</header>
      ${tiles && t.intro ? `<p class="desc">${esc(t.intro)}</p>` : ''}
      <div class="seg">${t.choice.map((o, k) => `<button data-act="rl-opt" data-id="${t.id}" data-k="${k}" class="${(v.opt ?? 0) === k && !own ? 'on' : ''}">${esc(o)}</button>`).join('')}<button data-act="own-pick" data-id="${t.id}" class="seg-own ${own ? 'on' : ''}">✎ Eigene</button></div>
      ${own ? ownField(t.id) : ''}</article>`;
  }
  const cond = conditionOf(rl, t);
  return `<article class="lp ${activeRL(rl, t) ? '' : 'off'}" data-info="table:${t.id}"><header><h4>${esc(t.title)}</h4><small>${cond ? `nur bei „${esc(cond.choice.choice[cond.opt])}“ · ` : ''}${t.dice.n}W${t.dice.s} · S. ${printed(t.page)}</small>${dieBtn('rl-roll', t.id)}</header>
    <div class="val">${tiles ? ownTiles(t, -1, v.idx ?? 0, `data-act="rl-set" data-id="${t.id}"`, t.id) : pickView(`rl:${t.id}`, t, 0, v.idx ?? 0, `data-idx="rl:${t.id}"`)}</div></article>`;
}
const tabBar = (names, cur, act) => `<div class="tabs" role="tablist">${names.map((n, i) => `<button role="tab" aria-selected="${i === cur}" class="${i === cur ? 'on' : ''}" data-act="${act}" data-i="${i}">${esc(n)}</button>`).join('')}</div>`;
function renderLife() {
  const r = role();
  const rl = r.lifepath || [];
  const tabs = lifeTabs().map((x) => ({ name: x.name, html: x.tables.map((t) => lifeTable(t, false)).join('') }))
    .concat([{ name: r.name, html: rl.map((t) => roleTable(rl, t, false)).join('') || '<p class="muted">Keine Tabellen gefunden.</p>' },
      { name: `Eigenes${(S.ownLife || []).length ? ` (${S.ownLife.length})` : ''}`, html: ownLifeHTML() }]);
  UI.lifeTab = Math.min(UI.lifeTab, tabs.length - 1);
  $('#life').innerHTML = tabBar(tabs.map((x) => x.name), UI.lifeTab, 'life-tab')
    + tabs.map((x, i) => `<div class="lp-group ${i === UI.lifeTab ? '' : 'off'}"><h3>${esc(x.name)}</h3>${x.html}</div>`).join('');
  $('#lifeMeta').textContent = `${life().length + rl.length} Tabellen`;
  if (S.locked) { $$('#life input, #life textarea').forEach((x) => { x.readOnly = true; }); $$('#life select').forEach((x) => { x.disabled = true; }); }
}

/* ---------------- sheet ---------------- */
function gearHTML(edit) {
  if (S.method === 'paket') {
    const m = shopSums();
    const rows = (S.shop || []).filter((x) => x.name || x.price);
    return `<p class="cgn">Budget ${euro(m.money)} / ${euro(rule('money'))} · Mode ${euro(m.fashion)} / ${euro(rule('fashion'))}</p>
      <div class="gearcols">${SHOP_KINDS.map(([k, n]) => `<div><h4>${n}</h4><ul class="gear">${rows.filter((x) => x.kind === k).map((x) => `<li ${itemAttr(k, x.name)}>${esc(x.name || '–')} <small class="muted">${euro(x.price)}${k === 'cyber' && x.loss ? ` · −${x.loss} MEN` : ''}</small></li>`).join('') || '<li class="muted">–</li>'}</ul></div>`).join('')}</div>`;
  }
  const extra = (S.shop || []).filter((x) => x.name);
  return `<div class="gearcols">${gearGroups().map((g) => `<div><h4>${g.name}${g.note ? ` · ${g.note}` : ''}</h4><ul class="gear">${g.items.map((x) => {
    const o = optionsOf(x.it);
    const it = itemAttr(g.name, o.length < 2 ? x.it : gearPick(x));
    if (o.length < 2 || !edit) return `<li ${it}>${esc(o.length < 2 ? x.it : gearPick(x))}</li>`;
    const sel = S.gear[x.key] ?? 0;
    return `<li ${it}><select class="field sm" data-gear="${x.key}">${o.map((y, k) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(y)}</option>`).join('')}</select></li>`;
  }).join('') || '<li class="muted">–</li>'}</ul></div>`).join('')}</div>
  ${extra.length ? `<h4 class="gear-extra">Zusätzlich gekauft <small class="muted">${euro(shopSums().money + shopSums().fashion)} von ${euro(rule('extra'))}</small></h4>
    <ul class="gear">${extra.map((x) => `<li ${itemAttr(x.kind, x.name)}>${esc(x.name)} <small class="muted">${euro(x.price)}${x.kind === 'cyber' && x.loss ? ` · −${x.loss} MEN` : ''}</small></li>`).join('')}</ul>` : ''}`;
}
/** Double click on a gear entry opens the book's description (see openItem in cg-play.js). */
function itemAttr(group, name) {
  const cats = /mode/i.test(group) ? 'mode' : /cyber/i.test(group) ? 'cyber' : 'weapon,armor,ammo,gear';
  return `data-item="name:${cats}:${esc(String(name).replace(/\s+x\d+$/, ''))}" title="Doppelklick: Beschreibung aus dem Buch"`;
}
function sheetSkills() {
  const lang = cultureLang();
  return S.skills.map((s, i) => ({ ...s, i, att: attOf(s.name)?.att || '' }))
    .filter((s) => S.method !== 'paket' || s.lvl > 0)
    .concat(lang ? [{ name: `Sprache (${lang})`, lvl: 4, att: 'INT', lang: true }] : [])
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
function renderSheet() {
  const r = role(), d = derived(), m = method();
  const st = statTotal(), sk = skillTotal();
  const lang = cultureLang();
  const skills = sheetSkills();
  const sRow = (s) => `<tr class="${s.lang ? 'lang' : ''}" data-q="${esc(letters(s.name + s.att))}" data-check="skill:${esc(s.name)}" title="${esc(skillDesc(s.name))}${skillDesc(s.name) ? '\n' : ''}Doppelklick: Probe würfeln"><td>${esc(s.name)}</td><td>${esc(s.att)}</td>
    <td class="n">${S.method === 'kind' || s.lang ? s.lvl : `<input type="number" min="0" max="${rule('skillMax')}" value="${s.lvl}" data-skill="${s.i}" aria-label="Stufe ${esc(s.name)}">`}</td>
    <td class="n"><b>${s.att ? (+S.stats[s.att] || 0) + s.lvl : '–'}</b></td></tr>`;
  const half = Math.ceil(skills.length / 2);
  const tbl = (rows) => `<table class="skills"><thead><tr><th>Fertigkeit</th><th>ATT</th><th class="n">Stufe</th><th class="n">Basis</th></tr></thead><tbody>${rows.map(sRow).join('')}</tbody></table>`;

  $('#sheet').innerHTML = `
  <section class="cgc">
    <div class="idgrid">
      <label>Name<input class="field" data-bind="name" value="${esc(S.name)}" placeholder="Name"></label>
      <label>Handle<input class="field" data-bind="handle" value="${esc(S.handle)}" placeholder="Handle"></label>
      <div class="lf">Rolle<div class="frow"><select class="field" data-change="role">${DB.roles.map((x) => `<option value="${x.key}" ${x.key === r.key ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <button class="mini die" data-act="roll-role" title="Rolle auswürfeln (1W10)">W10</button></div></div>
      <div class="lf">Methode<div class="seg">${METHOD_KEYS.map((k) => `<button data-act="method" data-m="${k}" class="${S.method === k ? 'on' : ''}" title="${esc(method(k).desc)}">${esc(method(k).name)}</button>`).join('')}</div></div>
    </div>
    ${r.tagline ? `<p class="cgn">${esc(r.tagline)}</p>` : ''}
    <p class="ability" title="${esc(r.abilityDesc || '')}">Rollenfähigkeit: <b>${esc(r.ability || '–')}</b> Rang 4</p>
  </section>

  ${imagesHTML()}

  <section class="cgc">
    <h3>Attribute <small>${S.method === 'kind' ? `Schablone Zeile ${S.statRoll ?? '–'}` : S.method === 'edge' ? 'je Attribut 1W10' : `Summe ${st}/${rule('statPoints')}`}</small>
      <button class="mini" data-act="roll-stats" title="Attribute neu würfeln">↻</button></h3>
    <div class="cgstats">${STATS.map((s) => `<label class="stat ${+S.stats[s] < 2 ? 'low' : ''}" data-check="stat:${s}" title="${esc(statName(s))}${info().stats?.[s]?.desc ? ': ' + esc(info().stats[s].desc) : ''}\nDoppelklick: Probe würfeln"><span>${s}</span>
      <input type="number" min="1" max="10" value="${esc(S.stats[s])}" data-stat="${s}">
      <small>${S.statRolls ? 'W' + S.statRolls[s] : '&nbsp;'}</small></label>`).join('')}</div>
    ${S.method === 'paket' && (st !== rule('statPoints') || STATS.some((s) => S.stats[s] < rule('statMin') || S.stats[s] > rule('statMax'))) ? `<p class="cgn warn">${esc(m.name)}: ${rule('statPoints')} Punkte, jedes Attribut ${rule('statMin')}–${rule('statMax')} (aktuell ${st}).</p>` : ''}
    <div class="derived">
      <span>TP<b>${d.hp}</b></span><span>Schwer verwundet<b>${d.wound}</b></span><span>Traumaprobe<b>${d.death}</b></span>
      <span class="${d.hum < 0 ? 'bad' : ''}">MEN<b>${d.hum}</b>${d.loss ? ` <small>(${d.humMax} − ${d.loss} Cyberware)</small>` : ''}</span>
      <span>EMP aktuell<b>${d.empNow}</b></span>
    </div>
  </section>

  ${humHTML(false)}

  <section class="cgc">
    <h3>Fertigkeiten <small>${S.method === 'kind' ? 'Schablone der Rolle' : `${sk}/${rule('skillPoints')} Punkte · max. Stufe ${rule('skillMax')}`}</small>
      ${S.method === 'kind' ? '' : `<button class="mini" data-act="roll-skills" title="${rule('skillPoints')} Punkte zufällig verteilen">↻</button>`}</h3>
    ${S.method !== 'kind' && sk !== rule('skillPoints') ? `<p class="cgn warn">${sk > rule('skillPoints') ? 'Zu viele' : 'Noch nicht alle'} Punkte verteilt (${sk}/${rule('skillPoints')}). Fertigkeiten mit (x2) kosten doppelt.</p>` : ''}
    <input class="field sm qsearch" type="search" id="skillQ" placeholder="Fertigkeit suchen …" value="${esc(UI.skillQ)}" aria-label="Fertigkeiten durchsuchen">
    <div class="skillcols">${tbl(skills.slice(0, half))}${tbl(skills.slice(half))}</div>
    <p class="cgn">Basis = Attribut + Stufe. Doppelklick auf eine Fertigkeit oder ein Attribut würfelt eine Probe. ${lang ? `Sprache (${esc(lang)}) 4 aus der Kulturellen Herkunft.` : ''}</p>
  </section>

  <section class="cgc">
    <h3>Ausrüstung <small>${S.method === 'paket' ? 'selbst gekauft' : `+ ${euro(rule('extra'))}`}</small>
      ${S.method === 'paket' ? '<button class="mini" data-act="wz-open" data-step="5" title="Einkaufsliste bearbeiten">✎</button>' : '<button class="mini" data-act="roll-gear" title="Wahlmöglichkeiten neu würfeln">↻</button>'}</h3>
    ${gearHTML(true)}
  </section>

  <section class="cgc">
    <h3>Notizen</h3>
    <textarea class="field" rows="4" data-bind="notes" placeholder="Hintergrund, Aussehen, Kontakte …">${esc(S.notes)}</textarea>
  </section>`;
  $('#sheetMeta').textContent = `${r.name}${S.name ? ' · ' + S.name : ''}`;
  filterSkills();
}
function filterSkills() {
  const q = letters(UI.skillQ);
  $$('#sheet table.skills tbody tr').forEach((tr) => { tr.hidden = !!q && !tr.dataset.q.includes(q); });
}

/* ---------------- lock ---------------- */
/** Actions that change the character build; refused while it is locked. */
const LOCKED_ACTS = new Set(['pic', 'logo', 'roll-all', 'roll-role', 'method', 'roll-stats', 'roll-skills', 'roll-gear', 'roll-life', 'edit', 'lp-roll', 'lp-set',
  'lp-col', 'lp-lang', 'lp-add', 'lp-del', 'rl-roll', 'rl-opt', 'rl-set', 'own-pick', 'ol-add', 'ol-del', 'wz-open', 'del-char', 'shop-add', 'shop-del', 'shop-tpl', 'shop-cat']);
/** Locked sheet: fields become read-only (they still take double clicks for checks). */
function lockControls() {
  if (!S.locked) return;
  $$('#sheet input:not(.qsearch), #sheet textarea, #life input, #life textarea').forEach((x) => { x.readOnly = true; });
  $$('#sheet select, #life select').forEach((x) => { x.disabled = true; });
}

/* ---------------- start screen ---------------- */
function renderStart() {
  const tile = (k, name, sub, desc, act) => `<button class="start-tile" data-act="${act}" data-m="${k}"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}<p>${esc(desc)}</p></button>`;
  $('#startTiles').innerHTML = tile('random', 'Komplett generieren', 'Sofort fertig',
    'Rolle, Lebensweg, Attribute, Fertigkeiten und Ausrüstung werden ausgewürfelt. Alles lässt sich danach auf dem Charakterbogen ändern.', 'start-pick')
    + METHOD_KEYS.map((k) => { const m = method(k); return tile(k, m.name, m.sub ? `${m.sub} · Assistent` : 'Assistent', m.desc, 'start-pick'); }).join('');
  $('#startCancel').hidden = !S;
}

/* ---------------- wizard ---------------- */
const stepKey = () => STEPS[S.wiz][0];
function infoHTML(key) {
  const i = key.indexOf(':');
  const kind = key.slice(0, i), id = key.slice(i + 1);
  if (kind === 'role') {
    const r = DB.roles.find((x) => x.key === id);
    if (!r) return '';
    return `<h3>${esc(r.name)}</h3>${r.tagline ? `<p class="tagline">${esc(r.tagline)}</p>` : ''}
      <h4>Rollenfähigkeit: ${esc(r.ability || '–')}</h4>${r.abilityDesc ? `<p>${esc(r.abilityDesc)}</p>` : ''}<p class="muted">Rollen-Schablonen S. ${printed(r.page)}</p>`;
  }
  if (kind === 'stat') {
    const d = info().stats?.[id];
    return `<h3>${esc(statName(id))} <small>${id}</small></h3>${d?.desc ? `<p>${esc(d.desc)}</p>` : ''}`;
  }
  if (kind === 'skill') {
    const a = attOf(id);
    return `<h3>${esc(id)}</h3><p class="muted">${a ? `${esc(statName(a.att))} (${a.att})` : ''}${isX2(id) ? ' · kostet doppelt (x2)' : ''}${isBasic(id) ? ` · Grundfertigkeit, mindestens Stufe ${rule('basicMin')}` : ''}</p>
      ${skillDesc(id) ? `<p>${esc(skillDesc(id))}</p>` : ''}`;
  }
  if (kind === 'method') {
    const m = method(id);
    return `<h3>${esc(m.name)}${m.sub ? ` <small>${esc(m.sub)}</small>` : ''}</h3><p>${esc(m.desc)}</p>`;
  }
  if (kind === 'table') {
    const t = findTable(id);
    return t ? `<h3>${esc(label(t))}</h3>${t.intro ? `<p>${esc(t.intro)}</p>` : ''}<p class="muted">S. ${printed(t.page)}${t.dice ? ` · ${t.dice.n}W${t.dice.s}` : ''}</p>` : '';
  }
  return '';
}
function defaultInfo() {
  const k = stepKey();
  if (k === 'role') return infoHTML('role:' + S.role);
  if (k === 'life' || k === 'rlife') {
    return `<h3>${k === 'life' ? 'Lebensweg' : 'Rollen-Lebensweg'}</h3><p>Klicke auf einen Eintrag oder würfle mit ↻. Fahre über eine Tabelle, um die Anleitung aus dem Buch zu sehen.</p>`;
  }
  if (k === 'id') return infoHTML('role:' + S.role);
  return infoHTML('method:' + S.method);
}
function summary() {
  const r = role(), d = derived();
  const m = shopSums();
  return `<h4>${esc(S.name || 'Ohne Namen')}${S.handle ? ` „${esc(S.handle)}“` : ''}</h4>
    <p class="muted">${esc(r.name)} · ${esc(method().name)}</p>
    <div class="ministats">${STATS.map((s) => `<span data-info="stat:${s}" data-check="stat:${s}" title="Doppelklick: Probe würfeln">${s}<b>${S.stats[s] ?? '–'}</b></span>`).join('')}</div>
    <div class="derived"><span>TP<b>${d.hp}</b></span><span>MEN<b>${d.hum}</b></span><span>EMP<b>${d.empNow}</b></span></div>
    ${S.method === 'paket' ? `<p class="muted">Attributspunkte ${statTotal()}/${rule('statPoints')}</p>` : ''}
    ${S.method !== 'kind' ? `<p class="muted">Fertigkeitspunkte ${skillTotal()}/${rule('skillPoints')}</p>` : ''}
    ${S.method === 'paket' ? `<p class="muted">Geld ${euro(m.money)}/${euro(rule('money'))} · Mode ${euro(m.fashion)}/${euro(rule('fashion'))}</p>` : ''}`;
}
function viewRole() {
  return `<div class="role-tiles">${DB.roles.map((r) => `<button class="role-tile ${r.key === S.role ? 'on' : ''}" data-act="wz-role" data-k="${r.key}" data-info="role:${r.key}">
    <b>${esc(r.name)}</b><small>${esc(r.ability || '')}</small>${r.tagline ? `<p>${esc(r.tagline)}</p>` : ''}</button>`).join('')}</div>`;
}
function viewLife() {
  const tabs = lifeTabs().map((x) => ({ name: x.name, html: x.tables.map((t) => lifeTable(t, true)).join('') }))
    .concat([{ name: 'Eigenes', html: '<p class="wz-note">Alles, was die Tabellen nicht abdecken. Mit ✎ an einer Tabelle ersetzt du den Wurf durch eigenen Text.</p>' + ownLifeHTML() }]);
  UI.wzTab = Math.min(UI.wzTab, tabs.length - 1);
  return tabBar(tabs.map((x) => x.name), UI.wzTab, 'wz-tab') + `<div class="lp-group">${tabs[UI.wzTab].html}</div>`;
}
function viewRoleLife() {
  const rl = role().lifepath || [];
  return `<div class="lp-group">${rl.map((t) => roleTable(rl, t, true)).join('') || '<p class="muted">Keine Tabellen gefunden.</p>'}</div>`;
}
function viewStats() {
  const r = role();
  if (S.method === 'paket') {
    const left = rule('statPoints') - statTotal();
    return `<p class="wz-note">Verteile <b>${rule('statPoints')}</b> Punkte, jedes Attribut ${rule('statMin')}–${rule('statMax')}. Noch offen: <b class="${left < 0 ? 'bad' : ''}">${left}</b></p>
      <div class="pb">${STATS.map((s) => `<div class="pbs" data-info="stat:${s}" data-check="stat:${s}"><span>${esc(statName(s))} <small>${s}</small></span>
        <button class="mini" data-act="st-dec" data-s="${s}" ${S.stats[s] <= rule('statMin') ? 'disabled' : ''}>−</button><b>${S.stats[s]}</b>
        <button class="mini" data-act="st-inc" data-s="${s}" ${S.stats[s] >= rule('statMax') || left <= 0 ? 'disabled' : ''}>+</button></div>`).join('')}</div>`;
  }
  const kind = S.method === 'kind';
  return `<p class="wz-note">${kind ? 'Wähle eine Zeile der Schablone oder würfle 1W10. Die Werte werden genau so übernommen.' : 'Für jedes Attribut wird einzeln 1W10 gewürfelt. Klicke einen Wert an, um ihn zu nehmen.'}</p>
    <table class="tpl ${kind ? 'rows' : 'cells'}"><thead><tr><th>W10</th>${STATS.map((s) => `<th data-info="stat:${s}" title="${esc(statName(s))}">${s}</th>`).join('')}</tr></thead>
    <tbody>${r.stats.map((row, ri) => `<tr class="${kind && S.statRoll === ri + 1 ? 'on' : ''}" ${kind ? `data-act="st-row" data-n="${ri + 1}"` : ''}><td>${ri + 1}</td>${row.map((v, si) => (kind
      ? `<td>${v}</td>`
      : `<td><button class="${S.statRolls?.[STATS[si]] === ri + 1 ? 'on' : ''}" data-act="st-cell" data-s="${STATS[si]}" data-n="${ri + 1}">${v}</button></td>`)).join('')}</tr>`).join('')}</tbody></table>`;
}
function viewSkills() {
  const lang = cultureLang();
  const list = S.skills.map((s, i) => ({ ...s, i, att: attOf(s.name)?.att || '' })).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const kind = S.method === 'kind';
  const left = rule('skillPoints') - skillTotal();
  const row = (s) => `<div class="sk ${s.lvl > 0 ? 'has' : ''}" data-info="skill:${esc(s.name)}" data-check="skill:${esc(s.name)}"><span class="nm">${esc(s.name)}${s.x2 && !/\(x2\)/.test(s.name) ? ' <em>x2</em>' : ''}${S.method === 'paket' && isBasic(s.name) ? ' <em>Grund</em>' : ''}</span>
    <span class="att">${esc(s.att)}</span>
    ${kind ? '' : `<button class="mini" data-act="sk-dec" data-i="${s.i}" ${s.lvl <= skillMin(s) ? 'disabled' : ''}>−</button>`}<b>${s.lvl}</b>
    ${kind ? '' : `<button class="mini" data-act="sk-inc" data-i="${s.i}" ${s.lvl >= rule('skillMax') || left < (s.x2 ? 2 : 1) ? 'disabled' : ''}>+</button>`}
    <span class="base" title="Basis = Attribut + Stufe">${s.att ? (+S.stats[s.att] || 0) + s.lvl : '–'}</span></div>`;
  const note = kind ? 'Die Fertigkeiten kommen fest aus der Schablone deiner Rolle.'
    : `Verteile <b>${rule('skillPoints')}</b> Punkte${S.method === 'edge' ? ` auf die Fertigkeiten deiner Rolle, jede ${rule('skillMin')}–${rule('skillMax')}` : ` auf beliebige Fertigkeiten, höchstens ${rule('skillMax')}; Grundfertigkeiten mindestens ${rule('basicMin')}`}. (x2) kostet doppelt. Noch offen: <b class="${left < 0 ? 'bad' : ''}">${left}</b>`;
  return `<p class="wz-note">${note}</p><div class="sklist">${list.map(row).join('')}</div>
    ${lang ? `<p class="wz-note">Dazu Sprache (${esc(lang)}) 4 aus der Kulturellen Herkunft.</p>` : ''}`;
}
const SHOP_OF = (cat) => (cat === 'cyber' ? 'cyber' : cat === 'mode' ? 'mode' : 'gear');
const PICK_CATS = [['all', 'Alles'], ['weapon', 'Waffen'], ['armor', 'Panzerung'], ['ammo', 'Munition'], ['gear', 'Ausrüstung'], ['cyber', 'Cyberware'], ['mode', 'Mode']];
/** Items from the book's price lists, filtered by the search field and the category. */
function pickListHTML() {
  const q = letters(UI.pickQ);
  const all = catalog().map((c, i) => ({ c, i })).filter(({ c }) => (UI.pickCat === 'all' || c.cat === UI.pickCat) && (!q || letters(c.name + (c.group || '')).includes(q)));
  const rows = all.slice(0, 120).map(({ c, i }) => `<div class="pk" data-item="cat:${i}" title="Doppelklick: Beschreibung aus dem Buch">
      <span class="pk-n">${esc(c.name)}<small>${esc([KIND_NAMES[c.kind] || catName(c.cat), c.group].filter(Boolean).join(' · '))}</small></span>
      <span class="pk-v">${c.cat === 'weapon' && c.dmg ? esc(c.dmg) : c.cat === 'armor' && c.sp ? 'SW ' + c.sp : c.cat === 'cyber' ? `−${c.hl ?? '?'} MEN` : ''}</span>
      <span class="pk-p">${c.price != null ? euro(c.price) : '–'}</span>
      <button class="mini" data-act="shop-cat" data-i="${i}" title="Zur Einkaufsliste">+</button></div>`).join('');
  return rows ? rows + (all.length > 120 ? `<p class="muted">… ${all.length - 120} weitere, Suche verfeinern.</p>` : '') : '<p class="muted">Nichts gefunden. Du kannst oben trotzdem einen eigenen Gegenstand eintragen.</p>';
}
function shopAdd(c) {
  S.shop = S.shop || [];
  S.shop.push({ name: c.name, kind: SHOP_OF(c.cat), price: c.price ?? '', loss: c.cat === 'cyber' ? (c.hl ?? '') : '' });
  keep(`Auf der Liste: ${c.name}`);
}
function viewGear() {
  const paket = S.method === 'paket';
  const m = shopSums();
  const bar = (v, max, name) => `<div class="budget ${v > max ? 'bad' : ''}"><span>${name}</span><i style="width:${Math.min(100, max ? v / max * 100 : 0)}%"></i><b>${euro(v)} / ${euro(max)}</b></div>`;
  const lists = (info().lists || []).map((l) => `${esc(l.name)} S. ${l.page}`).join(' · ');
  const head = paket
    ? `<p class="wz-note">Kaufe Waffen, Panzerung, Ausrüstung und Cyberware für ${euro(rule('money'))}, dazu Mode für ${euro(rule('fashion'))}. Nimm die Gegenstände aus den Listen des Buchs (unten) oder trage eigene ein${lists ? `; im Buch: ${lists}` : ''}.</p>
      ${bar(m.money, rule('money'), 'Budget')}${bar(m.fashion, rule('fashion'), 'Mode')}`
    : `<p class="wz-note">Die Ausrüstung kommt aus der Schablone deiner Rolle. Wähle bei Alternativen. Dazu ${euro(rule('extra'))} Bargeld, von dem du unten zusätzlich einkaufen kannst.</p>
      <div class="gearcols">${gearGroups().map((g) => `<div><h4>${g.name}${g.note ? ` · ${g.note}` : ''}</h4><ul class="gear">${g.items.map((x) => {
        const o = optionsOf(x.it);
        return o.length < 2 ? `<li ${itemAttr(g.name, x.it)}>${esc(x.it)}</li>` : `<li><div class="seg">${o.map((y, k) => `<button data-act="gear-opt" data-key="${x.key}" data-k="${k}" class="${(S.gear[x.key] ?? 0) === k ? 'on' : ''}" ${itemAttr(g.name, y)}>${esc(y)}</button>`).join('')}</div></li>`;
      }).join('') || '<li class="muted">–</li>'}</ul></div>`).join('')}</div>
      <h3 class="wz-sub">Zusätzlich kaufen</h3>${bar(m.money + m.fashion, rule('extra'), 'Bargeld')}`;
  return `${head}
    <div class="shop">${(S.shop || []).map((x, i) => `<div class="shoprow">
      <input class="field" placeholder="Gegenstand" value="${esc(x.name)}" data-shop="${i}:name" list="shopList">
      <select class="field" data-shop="${i}:kind">${SHOP_KINDS.map(([k, n]) => `<option value="${k}" ${x.kind === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <input class="field" type="number" min="0" step="10" placeholder="€" value="${esc(x.price)}" data-shop="${i}:price" aria-label="Preis">
      ${x.kind === 'cyber' ? `<input class="field" type="number" min="0" placeholder="MEN" value="${esc(x.loss)}" data-shop="${i}:loss" title="Menschlichkeitsverlust" aria-label="MEN-Verlust">` : '<span></span>'}
      <button class="mini" data-act="shop-info" data-i="${i}" title="Beschreibung aus dem Buch">ⓘ</button>
      <button class="mini" data-act="shop-del" data-i="${i}" title="Entfernen">×</button></div>`).join('')}</div>
    <button class="btn" data-act="shop-add" title="Eigenen Gegenstand eintragen">+ Eigener Gegenstand</button>
    ${catDatalist('shopList')}
    <div class="picker">
      <div class="frow"><input class="field qsearch" type="search" id="pickQ" placeholder="In den Listen des Buchs suchen …" value="${esc(UI.pickQ)}" aria-label="Katalog durchsuchen">
        <div class="seg">${PICK_CATS.map(([k, n]) => `<button data-act="pick-cat" data-c="${k}" class="${UI.pickCat === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="picklist" id="pickList">${pickListHTML()}</div>
      <p class="cgn">+ übernimmt Name, Preis und Menschlichkeitsverlust aus dem Buch. Doppelklick zeigt die Beschreibung.</p>
    </div>
    ${paket ? `<details class="tplref"><summary>Schablone der Rolle als Anregung</summary>
      ${gearGroups().map((g) => `<h4>${g.name}</h4><div class="chips">${g.items.flatMap((x) => optionsOf(x.it)).map((y) => `<button data-act="shop-tpl" data-name="${esc(y)}" data-kind="${g.name === 'Mode' ? 'mode' : g.name === 'Cyberware' ? 'cyber' : 'gear'}" title="Zur Liste hinzufügen">+ ${esc(y)}</button>`).join('') || '<span class="muted">–</span>'}</div>`).join('')}
    </details>` : ''}`;
}
function viewId() {
  return `<div class="idgrid">
      <label>Name<input class="field" data-bind="name" value="${esc(S.name)}" placeholder="Name"></label>
      <label>Handle<input class="field" data-bind="handle" value="${esc(S.handle)}" placeholder="Handle"></label>
      <label class="full">Notizen<textarea class="field" rows="6" data-bind="notes" placeholder="Hintergrund, Aussehen, Kontakte …">${esc(S.notes)}</textarea></label>
    </div>`;
}
const STEP_VIEW = { role: viewRole, life: viewLife, rlife: viewRoleLife, stats: viewStats, skills: viewSkills, gear: viewGear, id: viewId };
const STEP_TOOLS = {
  role: () => '<button class="btn" data-act="wz-role-roll">Zufällig (1W10)</button>',
  life: () => (UI.wzTab < lifeTabs().length ? '<button class="btn" data-act="wz-life-roll">Diesen Tab würfeln</button>' : ''),
  rlife: () => '<button class="btn" data-act="wz-rlife-roll">Alles würfeln</button>',
  stats: () => (S.method === 'paket' ? '<button class="btn" data-act="st-reset">Zurücksetzen</button><button class="btn" data-act="st-roll">Zufällig verteilen</button>'
    : `<button class="btn" data-act="st-roll">${S.method === 'kind' ? '1W10 würfeln' : 'Alle würfeln'}</button>`),
  skills: () => (S.method === 'kind' ? '' : '<button class="btn" data-act="sk-reset">Zurücksetzen</button><button class="btn" data-act="sk-roll">Zufällig verteilen</button>'),
  gear: () => (S.method === 'paket' ? '' : '<button class="btn" data-act="roll-gear">Alternativen würfeln</button>'),
  id: () => '',
};
function renderWizard() {
  const step = S.wiz, k = stepKey();
  $('#wzSteps').innerHTML = `<div class="wz-method" data-info="method:${S.method}"><small>Methode</small><b>${esc(method().name)}</b></div>`
    + STEPS.map(([, n], i) => `<button class="wz-step ${i === step ? 'on' : ''} ${i < step ? 'done' : ''}" data-act="wz-go" data-i="${i}"><span>${i + 1}</span>${n}</button>`).join('')
    + '<button class="link" data-act="wz-close">Zum Charakterbogen</button>';
  const warn = problems(k);
  const main = $('#wzMain');
  const keep = main.querySelector('.wz-body')?.scrollTop || 0;
  main.innerHTML = `<header class="wz-head"><h2><span>${step + 1}/${STEPS.length}</span> ${STEPS[step][1]}</h2><div class="wz-tools">${STEP_TOOLS[k]()}</div></header>
    <div class="wz-body">${STEP_VIEW[k]()}</div>
    <footer class="wz-foot">${step > 0 ? '<button class="btn" data-act="wz-prev">← Zurück</button>' : '<span></span>'}
      <span class="wz-warn">${warn.map(esc).join(' · ')}</span>
      <button class="btn btn-hot" data-act="wz-next">${step === STEPS.length - 1 ? 'Fertig: Charakterbogen' : 'Weiter →'}</button></footer>`;
  if (UI.keepScroll) main.querySelector('.wz-body').scrollTop = keep;
  UI.keepScroll = false;
  $('#wzInfo').innerHTML = defaultInfo();
  $('#wzSum').innerHTML = summary();
}

/* ---------------- render ---------------- */
function renderRoster() {
  const list = roster();
  $('#charMenu').innerHTML = list.length
    ? list.map((c) => `<button data-act="load-char" data-id="${c.id}">${esc(c.name || c.handle || 'Ohne Namen')} <small class="muted">· ${esc(DB.roles.find((r) => r.key === c.role)?.name || '')}</small></button>`).join('')
      + '<hr><button data-act="del-char" class="danger">Aktuellen Charakter löschen</button>'
    : '<button disabled>Noch keine gespeichert</button>';
}
function renderAll() {
  const mode = UI.start || !S ? 'start' : S.wiz != null ? 'wiz' : S.view === 'play' ? 'play' : 'sheet';
  $('#startView').hidden = mode !== 'start';
  $('#wizard').hidden = mode !== 'wiz';
  $('#sheetView').hidden = mode !== 'sheet';
  $('#playView').hidden = mode !== 'play';
  $('#app').dataset.mode = mode;
  $('#app').dataset.locked = S?.locked ? '1' : '';
  $$('[data-act="view"]').forEach((b) => b.classList.toggle('on', b.dataset.v === (mode === 'play' ? 'play' : 'sheet')));
  const lb = $('#lockBtn');
  lb.classList.toggle('on', !!S?.locked);
  lb.title = S?.locked ? 'Charakter entsperren' : 'Charakter sperren: Bogen, Lebensweg und Inventar lassen sich dann nicht mehr ändern';
  lb.querySelector('span').textContent = S?.locked ? 'Gesperrt' : 'Sperren';
  if (mode === 'start') renderStart();
  else if (mode === 'wiz') renderWizard();
  else if (mode === 'play') renderPlay();
  else { renderSheet(); renderLife(); lockControls(); }
  renderRoster();
  $('#srcTag').textContent = `${DB.roles.length} ROLLEN · ${DB.lifepath.length + DB.roles.reduce((a, r) => a + (r.lifepath || []).length, 0)} TABELLEN`;
}
function save() { try { if (S) localStorage.setItem(CUR, JSON.stringify(S)); } catch { /* quota */ } }

/* ---------------- roster ---------------- */
function roster() { try { return JSON.parse(localStorage.getItem(ROSTER) || '[]'); } catch { return []; } }
function setRoster(list) { localStorage.setItem(ROSTER, JSON.stringify(list)); }

/* ---------------- text export ---------------- */
function sheetText() {
  const r = role(), d = derived(), lang = cultureLang();
  const L = [];
  L.push(`${S.name || 'Ohne Namen'}${S.handle ? ` „${S.handle}“` : ''} – ${r.name} (${method().name})`);
  L.push(`Rollenfähigkeit: ${r.ability || '–'} 4`, '');
  L.push(STATS.map((s) => `${s} ${S.stats[s]}`).join('  '));
  L.push(`TP ${d.hp} · Schwer verwundet ${d.wound} · Traumaprobe ${d.death} · MEN ${d.hum} · EMP aktuell ${d.empNow}`, '');
  L.push('FERTIGKEITEN');
  for (const s of sheetSkills()) { const a = s.att || attOf(s.name)?.att; L.push(`  ${s.name}: ${s.lvl}${a ? ` (${a} → ${(+S.stats[a] || 0) + s.lvl})` : ''}`); }
  L.push('');
  if (S.method === 'paket') {
    for (const [k, n] of SHOP_KINDS) {
      L.push(n.toUpperCase(), ...(S.shop || []).filter((x) => x.kind === k && x.name).map((x) => `  ${x.name} (${euro(x.price)}${x.loss ? `, −${x.loss} MEN` : ''})`), '');
    }
  } else {
    for (const g of gearGroups()) L.push(g.name.toUpperCase(), ...g.items.map((x) => '  ' + gearPick(x)), '');
    L.push(`Bargeld: ${euro(rule('extra'))}`, '');
  }
  L.push('LEBENSWEG');
  for (const t of life().filter((x) => !isRevenge(x))) {
    const v = S.lp[t.id] || {};
    if (isCount(t)) {
      L.push(`  ${t.title}: ${(v.items || []).length}`);
      (v.items || []).forEach((e, n) => {
        L.push(`    ${n + 1}. ${e.name ? e.name + ': ' : ''}${t.columns.map((c, ci) => ownTxt(`${t.id}:${n}:${ci}`) || cell(t, e.idxs[ci], ci)).join(' / ')}${e.rev != null && revengeT() ? ' / ' + (ownTxt(`${t.id}:${n}:rev`) || cell(revengeT(), e.rev)) : ''}`);
        if (e.note) L.push(`       Notizen: ${e.note.replace(/\n/g, ' / ')}`);
      });
    } else if (t.perColumn) t.columns.forEach((c, ci) => L.push(`  ${c} ${ownTxt(`${t.id}:${ci}`) || cell(t, v.idxs?.[ci], ci)}`));
    else if (ownText(t)) L.push(`  ${label(t)}: ${ownText(t)}`);
    else L.push(`  ${label(t)}: ${cell(t, v.idx ?? 0, 0)}${isCulture(t) && v.lang ? ` (Sprache: ${v.lang})` : t.columns.length > 1 ? ' – ' + cell(t, v.idx ?? 0, 1) : ''}`);
  }
  const rl = r.lifepath || [];
  for (const t of rl) {
    if (t.choice) L.push(`  ${t.title} ${ownText(t) || t.choice[S.rlp[t.id]?.opt ?? 0]}`);
    else if (activeRL(rl, t)) L.push(`  ${t.title} ${ownText(t) || cell(t, S.rlp[t.id]?.idx ?? 0)}`);
  }
  const own = (S.ownLife || []).filter((x) => x.k || x.v);
  if (own.length) L.push('', 'EIGENES', ...own.map((x) => `  ${x.k || '–'}: ${x.v || ''}`));
  if (S.notes) L.push('', 'NOTIZEN', S.notes);
  return L.join('\n');
}
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const fileName = (ext) => `${(S.name || S.handle || 'charakter').replace(/[^\p{L}\p{N}_-]+/gu, '_')}-${role().name}.${ext}`;

/* ---------------- actions ---------------- */
const lpT = (el) => life().find((t) => t.id === el.dataset.id);
const rlT = (el) => (role().lifepath || []).find((t) => t.id === el.dataset.id);
const A = {
  burger: () => setBurger(!$('.topbar').classList.contains('open')),
  'toggle-menu': (el) => {
    const m = $('#' + el.dataset.menu);
    const open = m.hidden;
    $$('.menu-pop').forEach((x) => { x.hidden = true; });
    m.hidden = !open;
  },
  'roll-all': () => { rollAll(); done('Alles neu gewürfelt.'); },
  'new-char': () => { save(); UI.start = true; renderAll(); },
  'start-cancel': () => { UI.start = false; renderAll(); },
  pic: () => openPicker('pic'),
  logo: () => openPicker('logo'),
  'start-pick': (el) => {
    const m = el.dataset.m;
    S = blankChar();
    S.role = DB.roles[rnd(DB.roles.length) - 1].key;
    UI.start = false; UI.wzTab = 0; UI.lifeTab = 0; UI.editing.clear();
    if (m === 'random') { S.method = 'kind'; rollAll(); return done(`Neuer Charakter: ${role().name}`); }
    S.method = m;
    rollLife();
    setupMethod();
    S.wiz = 0;
    done();
  },
  'roll-role': () => { S.role = DB.roles[rnd(DB.roles.length) - 1].key; rollAll(); done(`Rolle: ${role().name}`); },
  method: (el) => { S.method = el.dataset.m; rollStats(); rollSkills(); rollGear(); done(); },
  'roll-stats': () => { rollStats(); done(); },
  'roll-skills': () => { rollSkills(); done(); },
  'roll-gear': () => { rollGear(); keep(); },
  'roll-life': () => { rollLife(); done('Lebensweg neu gewürfelt.'); },
  'life-tab': (el) => { UI.lifeTab = +el.dataset.i; renderLife(); },
  'ol-add': () => {
    (S.ownLife ||= []).push({ k: '', v: '' });
    keep();
    setTimeout(() => [...document.querySelectorAll('[data-ownlife$=":k"]')].pop()?.focus(), 0);
  },
  'ol-del': (el) => { S.ownLife.splice(+el.dataset.i, 1); keep(); },
  edit: (el) => { UI.editing.add(el.dataset.key); keep(); setTimeout(() => { const sel = $(`select[data-key="${el.dataset.key}"]`); sel?.focus(); try { sel?.showPicker?.(); } catch { /* not supported */ } }, 0); },
  'lp-roll': (el) => { ownClear(el.dataset.id); rollLifeTable(lpT(el)); keep(); },
  'lp-set': (el) => { const t = lpT(el); ownClear(t.id); S.lp[t.id] = { ...S.lp[t.id], idx: +el.dataset.i }; if (isCulture(t)) S.lp[t.id].lang = langsOf(t, +el.dataset.i)[0]; keep(); },
  'lp-col': (el) => { ownClear(`${el.dataset.id}:${el.dataset.c}`); const v = S.lp[el.dataset.id]; v.idxs[+el.dataset.c] = +el.dataset.i; keep(); },
  'lp-lang': (el) => { S.lp[el.dataset.id].lang = el.dataset.l; keep(); },
  'lp-add': (el) => { const t = lpT(el); S.lp[t.id].items.push(newEntry(t)); keep(); },
  'lp-del': (el) => { const it = S.lp[el.dataset.id].items; it.pop(); ownClear(`${el.dataset.id}:${it.length}`); keep(); },
  'rl-roll': (el) => { ownClear(el.dataset.id); rollRL(rlT(el)); keep(); },
  'rl-opt': (el) => { ownClear(el.dataset.id); S.rlp[el.dataset.id] = { opt: +el.dataset.k }; keep(); },
  'rl-set': (el) => { ownClear(el.dataset.id); S.rlp[el.dataset.id] = { idx: +el.dataset.i }; keep(); },
  'own-pick': (el) => {
    UI.ownOpen.add(el.dataset.id);
    keep();
    setTimeout(() => document.querySelector(`[data-own="${el.dataset.id}"]`)?.focus(), 0);
  },
  // wizard
  'wz-open': (el) => { S.wiz = +(el.dataset.step || 0); done(); },
  'wz-close': () => { S.wiz = null; done(); },
  'wz-go': (el) => { S.wiz = +el.dataset.i; done(); },
  'wz-prev': () => { S.wiz = Math.max(0, S.wiz - 1); done(); },
  'wz-next': () => {
    if (S.wiz >= STEPS.length - 1) { S.wiz = null; return done('Charakter fertig. Speichern nicht vergessen.'); }
    S.wiz++;
    done();
  },
  'wz-tab': (el) => { UI.wzTab = +el.dataset.i; done(); },
  'wz-role': (el) => { if (S.role === el.dataset.k) return; S.role = el.dataset.k; setupMethod(); rollRoleLife(); keep(); },
  'wz-role-roll': () => { S.role = DB.roles[rnd(DB.roles.length) - 1].key; setupMethod(); rollRoleLife(); done(`Rolle: ${role().name}`); },
  'wz-life-roll': () => { (lifeTabs()[UI.wzTab]?.tables || []).forEach(rollLifeTable); keep(); },
  'wz-rlife-roll': () => { rollRoleLife(); keep(); },
  'st-row': (el) => { setRow(+el.dataset.n); keep(); },
  'st-cell': (el) => { setStatRow(el.dataset.s, +el.dataset.n); keep(); },
  'st-roll': () => { rollStats(true); keep(); },
  'st-reset': () => { rollStats(false); keep(); },
  'st-inc': (el) => { S.stats[el.dataset.s]++; keep(); },
  'st-dec': (el) => { S.stats[el.dataset.s]--; keep(); },
  'sk-inc': (el) => { S.skills[+el.dataset.i].lvl++; keep(); },
  'sk-dec': (el) => { S.skills[+el.dataset.i].lvl--; keep(); },
  'sk-roll': () => { rollSkills(true); keep(); },
  'sk-reset': () => { rollSkills(false); keep(); },
  'gear-opt': (el) => { S.gear[el.dataset.key] = +el.dataset.k; keep(); },
  'shop-add': () => { S.shop.push({ name: '', kind: 'gear', price: '', loss: '' }); keep(); setTimeout(() => $$('.shoprow input')[$$('.shoprow input').length - 1]?.closest('.shoprow')?.querySelector('input')?.focus(), 0); },
  'shop-del': (el) => { S.shop.splice(+el.dataset.i, 1); keep(); },
  'shop-tpl': (el) => {
    const c = catFind(el.dataset.name.replace(/\s+x\d+$/, ''), el.dataset.kind === 'gear' ? ['weapon', 'armor', 'ammo', 'gear'] : [el.dataset.kind]);
    S.shop.push({ name: el.dataset.name, kind: el.dataset.kind, price: c?.price ?? '', loss: el.dataset.kind === 'cyber' ? (c?.hl ?? '') : '' });
    keep();
  },
  'shop-cat': (el) => shopAdd(catalog()[+el.dataset.i]),
  'shop-info': (el) => { const x = S.shop[+el.dataset.i]; if (x?.name) openItem(`name:${x.kind === 'gear' ? 'weapon,armor,ammo,gear' : x.kind}:${x.name}`); },
  'pick-cat': (el) => { UI.pickCat = el.dataset.c; keep(); },
  lock: () => {
    S.locked = !S.locked;
    if (S.locked) { S.wiz = null; UI.editing.clear(); }
    done();
    toast(!S.locked ? 'Charakter entsperrt.'
      : S.view === 'play' ? 'Gesperrt: Inventar, Einträge und Werte der Gegenstände sind schreibgeschützt. TP, Glück, Geld, Munition, Ausrüsten und Proben funktionieren weiter.'
        : 'Gesperrt: Bogen und Lebensweg sind schreibgeschützt. Proben (Doppelklick) und das Spielen (TP, Geld, Munition) funktionieren weiter.', false, S.locked ? 6000 : 2600);
  },
  view: (el) => { S.view = el.dataset.v; S.wiz = null; done(); },
  // roster & system
  'save-char': () => {
    const list = roster().filter((c) => c.id !== S.id);
    list.unshift(JSON.parse(JSON.stringify(S)));
    setRoster(list);
    renderRoster();
    toast(`Gespeichert: ${S.name || S.handle || 'Ohne Namen'}`);
  },
  'load-char': (el) => {
    const c = roster().find((x) => x.id === el.dataset.id);
    if (!c) return;
    S = fix(c);
    UI.start = false;
    done(`Geladen: ${S.name || S.handle || 'Ohne Namen'}`);
  },
  'to-solo': () => {
    if (!S) return;
    const snap = soloSnapshot();
    let all = {};
    try { all = JSON.parse(localStorage.getItem(SOLO_SNAPS) || '{}') || {}; } catch { all = {}; }
    all[snap.id] = snap;
    try { localStorage.setItem(SOLO_SNAPS, JSON.stringify(all)); } catch { return toast('Speicher voll: Übergabe an SOLO nicht möglich.', true); }
    save();
    location.href = 'solo.html#pc=' + encodeURIComponent(snap.id);
  },
  'del-char': () => {
    if (!confirm('Diesen Charakter aus der Liste löschen?')) return;
    setRoster(roster().filter((c) => c.id !== S.id));
    renderRoster();
    toast('Gelöscht.');
  },
  print: () => { if (S.wiz != null) { S.wiz = null; done(); } cgPrint(); },
  'export-txt': () => download(fileName('txt'), sheetText(), 'text/plain'),
  'export-json': () => download(fileName('json'), JSON.stringify(S, null, 1), 'application/json'),
  'import-json': () => $('#importInput').click(),
  eject: async () => {
    if (!confirm('Grundregelwerk auswerfen? Die gelesenen Tabellen, Gesichter und Logos werden aus diesem Browser gelöscht. Gespeicherte Charaktere bleiben.')) return;
    await idbDel('data').catch(() => {});
    await idbDel('faces').catch(() => {});
    await idbDel('logos').catch(() => {});
    await idbDel('ads').catch(() => {});
    localStorage.removeItem(CACHED);
    location.reload();
  },
};
function done(msg) { save(); renderAll(); if (msg) toast(msg); }

/** Everything SOLO//MODE needs to play the character, with the values already worked out:
    skill base = stat + level, attack base = stat + weapon skill, armor SP and armor penalties per stat. */
function soloSnapshot() {
  PS();
  const d = derived();
  const pen = {};
  for (const a of S.inv.filter((x) => x.cat === 'armor' && x.eq)) {
    for (const [k, v] of Object.entries(parseMalus(a.pen).stats)) if (v < (pen[k] || 0)) pen[k] = v;
  }
  const armor = (slot) => { const a = armorAt(slot); return a ? { name: a.name, sp: a.spNow ?? a.sp ?? 0 } : null; };
  return {
    id: S.id, at: Date.now(), name: S.name || '', handle: S.handle || '',
    role: role().name, ability: role().ability || '',
    stats: Object.fromEntries(STATS.map((k) => [k, +S.stats[k] || 0])), pen,
    hp: d.hp, hpNow: hpNow(), wound: d.wound, death: d.death, hum: d.hum, luck: luckNow(), trauma: JSON.parse(JSON.stringify(CgTrauma.state(PS()))),
    armor: { head: armor('Kopf'), body: armor('Körper') },
    skills: sheetSkills().filter((s) => s.att).map((s) => ({ name: baseName(s.name), lvl: +s.lvl || 0, att: s.att })),
    weapons: S.inv.filter((x) => x.cat === 'weapon').map((it) => ({
      name: it.name, skill: it.skill || '', att: weaponAtt(it), lvl: skillLvl(it.skill), dmg: it.dmg || '', rof: it.rof || 1, eq: !!it.eq,
    })),
  };
}
/** Re-render without jumping back to the top of the scrolled view. */
function keep(msg) {
  const sc = $$('.cg-scroll').map((el) => el.scrollTop);
  UI.keepScroll = true;
  done(msg);
  $$('.cg-scroll').forEach((el, i) => { el.scrollTop = sc[i] || 0; });
}
/** Fill gaps of an imported or older character. */
function fix(c) {
  const b = blankChar();
  const o = { ...b, ...c, stats: { ...c.stats }, lp: c.lp || {}, rlp: c.rlp || {}, own: c.own && typeof c.own === 'object' ? c.own : {}, ownLife: Array.isArray(c.ownLife) ? c.ownLife : [], gear: c.gear || {}, shop: Array.isArray(c.shop) ? c.shop : [] };
  if (!DB.roles.some((r) => r.key === o.role)) o.role = b.role;
  if (!METHOD_KEYS.includes(o.method)) o.method = 'kind';
  if (o.wiz != null && !(o.wiz >= 0 && o.wiz < STEPS.length)) o.wiz = null;
  if (o.locked) o.wiz = null;
  if (!['sheet', 'play'].includes(o.view)) o.view = 'sheet';
  if (!Array.isArray(o.skills) || !o.skills.length) { const k = S; S = o; rollSkills(); S = k; }
  return o;
}

/* ---------------- checks: ATT (+ Fertigkeit) + 1W10 ---------------- */
function check(key) {
  const i = key.indexOf(':');
  const kind = key.slice(0, i), id = key.slice(i + 1);
  const stat = (a) => ({ label: `${statName(a)} (${a})`, short: a, value: +S.stats[a] || 0 });
  let title, parts;
  if (kind === 'stat') {
    title = `${statName(id)}-Probe`;
    parts = [stat(id)];
  } else {
    // a skill of the book the character never learned: level 0
    const sk = S.skills.find((s) => s.name === id) || sheetSkills().find((s) => s.name === id) || (attOf(id) ? { name: id, lvl: 0 } : null);
    const att = sk?.att || attOf(id)?.att;
    if (!sk || !att) return;
    title = `${baseName(id)}-Probe`;
    parts = [stat(att), { label: sk.lvl ? baseName(id) : `${baseName(id)} (nicht gelernt)`, short: 'Stufe', value: sk.lvl }];
  }
  const att = kind === 'stat' ? id : parts[0].short;
  parts.push(...mods(att));
  CgCheck.run({ title, parts, dv: info().dv || [], crit: info().crit, page: info().dvPage ? printed(info().dvPage) : undefined });
}

/* ---------------- events ---------------- */
document.addEventListener('dblclick', (e) => {
  const el = e.target.closest('[data-check]');
  if (!el || !S || e.target.closest('button')) return;
  e.preventDefault();
  window.getSelection()?.removeAllRanges();
  check(el.dataset.check);
});
/** Burger menu: the toolbar slides in from the right; an action in it, a click outside or Escape closes it again. */
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('.topbar')?.classList.contains('open')) setBurger(false); });
function setBurger(open) {
  $('.topbar').classList.toggle('open', open);
  $('#burger').setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.dataset.act !== 'toggle-menu') $$('.menu-pop').forEach((m) => { m.hidden = true; });
  if ($('.topbar')?.classList.contains('open')) {
    const inBar = e.target.closest('#cgToolbar');
    const keep = el && (el.dataset.act === 'burger' || el.dataset.act === 'toggle-menu');
    if (!keep && (!inBar || el)) setBurger(false);
  }
  if (!el || el.disabled) return;
  if (S?.locked && LOCKED_ACTS.has(el.dataset.act)) return toast('Der Charakter ist gesperrt. Zum Ändern erst entsperren.', true);
  const fn = A[el.dataset.act];
  if (fn) fn(el, e);
});
document.addEventListener('mouseover', (e) => {
  if (!S || S.wiz == null) return;
  const el = e.target.closest('[data-info]');
  if (el && el.closest('#wizard')) $('#wzInfo').innerHTML = infoHTML(el.dataset.info) || defaultInfo();
});
document.addEventListener('mouseout', (e) => {
  if (!S || S.wiz == null) return;
  if (e.target.closest('#wizard') && !e.relatedTarget?.closest?.('[data-info]')) $('#wzInfo').innerHTML = defaultInfo();
});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'skillQ') { UI.skillQ = el.value; return filterSkills(); }
  if (el.id === 'pickQ') { UI.pickQ = el.value; $('#pickList').innerHTML = pickListHTML(); return; }
  if (S?.locked && el.closest('#sheet, #life')) return;
  if (el.dataset.own) {
    (S.own ||= {})[el.dataset.own] = el.value;
    const id = el.dataset.own;
    const pick = document.querySelector(`[data-ownpick="${id}"]`);
    if (pick) pick.innerHTML = ownPickHTML(id) + '<i>✎</i>';
    const tile = document.querySelector(`.tile-own[data-id="${id}"] small`);
    if (tile) tile.textContent = el.value.trim() || 'selbst ausdenken statt würfeln';
    save();
    if (S.wiz != null && $('#wzSum')) $('#wzSum').innerHTML = summary();
    return;
  }
  if (el.dataset.entname || el.dataset.entnote) {
    const [id, n] = (el.dataset.entname || el.dataset.entnote).split(':');
    const e2 = S.lp[id]?.items?.[+n];
    if (e2) { e2[el.dataset.entname ? 'name' : 'note'] = el.value; save(); }
    return;
  }
  if (el.dataset.ownlife) { const [i, f] = el.dataset.ownlife.split(':'); S.ownLife[+i][f] = el.value; save(); return; }
  if (el.dataset.bind) {
    S[el.dataset.bind] = el.value;
    save();
    if ($('#sheetMeta') && el.dataset.bind !== 'notes') $('#sheetMeta').textContent = `${role().name}${S.name ? ' · ' + S.name : ''}`;
    if (S.wiz != null) $('#wzSum').innerHTML = summary();
  }
  if (el.dataset.shop) {
    const [i, f] = el.dataset.shop.split(':');
    S.shop[+i][f] = f === 'name' || f === 'kind' ? el.value : (el.value === '' ? '' : Math.max(0, +el.value));
    save();
    if (f === 'kind') return keep();
    if (f === 'name') return;
    // update budget bars and summary without losing focus
    const m = shopSums();
    $$('.budget').forEach((b, k) => {
      const [v, max] = S.method !== 'paket' ? [m.money + m.fashion, rule('extra')] : k === 0 ? [m.money, rule('money')] : [m.fashion, rule('fashion')];
      b.classList.toggle('bad', v > max);
      b.querySelector('i').style.width = Math.min(100, v / max * 100) + '%';
      b.querySelector('b').textContent = `${euro(v)} / ${euro(max)}`;
    });
    $('#wzSum').innerHTML = summary();
    $('.wz-warn').textContent = problems('gear').join(' · ');
  }
});
document.addEventListener('change', (e) => {
  const el = e.target;
  const d = el.dataset;
  if (S?.locked && el.closest('#sheet, #life')) return renderAll();
  if (d.key) UI.editing.delete(d.key);
  if (d.change === 'role') { S.role = el.value; rollStats(); rollSkills(); rollGear(); rollRoleLife(); return done(); }
  if (d.stat) { S.stats[d.stat] = el.value === '' ? '' : Math.max(1, Math.min(10, +el.value)); return keep(); }
  if (d.skill) { S.skills[+d.skill].lvl = Math.max(0, Math.min(rule('skillMax'), +el.value || 0)); return keep(); }
  if (d.gear) { S.gear[d.gear] = +el.value; return save(); }
  if (d.shop && d.shop.endsWith(':name')) {
    // a name from the book's lists brings its price, kind and humanity loss along
    const x = S.shop[+d.shop.split(':')[0]];
    const c = catalog().find((k) => letters(k.name) === letters(el.value));
    if (c) Object.assign(x, { name: c.name, kind: SHOP_OF(c.cat), price: x.price === '' || x.price == null ? c.price ?? '' : x.price, loss: c.cat === 'cyber' && (x.loss === '' || x.loss == null) ? c.hl ?? '' : x.loss });
    return keep();
  }
  const ownKey = d.idx || d.col || d.entry;
  if (ownKey && d.key && el.value === 'own') {
    const id = ownIdOf(d.key);
    UI.ownOpen.add(id);
    keep();
    return setTimeout(() => document.querySelector(`[data-own="${id}"]`)?.focus(), 0);
  }
  if (ownKey && d.key) ownClear(ownIdOf(d.key));
  if (d.idx) {
    const [kind, id] = d.idx.split(':');
    if (kind === 'lp') {
      const t = life().find((x) => x.id === id);
      S.lp[id] = { ...S.lp[id], idx: +el.value };
      if (isCulture(t)) S.lp[id].lang = langsOf(t, +el.value)[0];
    } else S.rlp[id] = { idx: +el.value };
    return keep();
  }
  if (d.col) { const [id, ci] = d.col.split(':'); S.lp[id].idxs[+ci] = +el.value; return keep(); }
  if (d.entry) {
    const [id, n, ci] = d.entry.split(':');
    const e2 = S.lp[id].items[+n];
    if (ci === 'rev') e2.rev = +el.value; else e2.idxs[+ci] = +el.value;
    return keep();
  }
});
document.addEventListener('focusout', (e) => {
  const k = e.target.tagName === 'SELECT' && e.target.dataset.key;
  if (k && UI.editing.has(k)) setTimeout(() => { if (document.activeElement !== e.target && UI.editing.delete(k)) keep(); }, 150);
});
$('#importInput').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const c = JSON.parse(await f.text());
    if (!c || typeof c !== 'object' || !c.stats) throw new Error('format');
    S = fix({ ...c, id: c.id || uid() });
    UI.start = false;
    done('Importiert.');
  } catch { toast('Diese Datei ist kein Charakter aus CHAR//GEN.', true); }
});

let toastT = 0;
function toast(msg, err, ms = 2600) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.toggle('err', !!err);
  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), ms);
}

/* ---------------- storage (parsed tables only, never the PDF) ---------------- */
function idb() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('netrun-cg', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function idbGet(k) { const db = await idb(); return new Promise((ok, no) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); }
async function idbSet(k, v) { const db = await idb(); return new Promise((ok, no) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); }); }
async function idbDel(k) { const db = await idb(); return new Promise((ok, no) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(k); tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); }); }

/* ---------------- pictures: profile picture and logo (cut out of the rulebook) ---------------- */
const FACES_VERSION = 1;
const LOGOS_VERSION = 1;
let FACES = null; // [{ id, label, page, kind, src }] once loaded
let LOGOS = null; // [{ id, label, page, src }] once loaded
/** Faces and corporate logos of the open PDF; never fails the load. */
async function imagesFrom(doc, lib, onPage) {
  let faces = [], logos = [];
  try { faces = await CgFaces.extract(doc, lib.OPS, (p, n) => onPage?.(p, n + 12)); } catch (e) { console.warn('faces', e); }
  try { logos = await CgFaces.logos(doc, lib.OPS, (p, n) => onPage?.(p + 100, 112)); } catch (e) { console.warn('logos', e); }
  // the adverts are for the NETRUN easter egg (net-ads.js), stored in the same browser database
  try { const ads = await CgFaces.ads(doc); if (ads.length) await idbSet('ads', { v: 1, list: ads }); } catch (e) { console.warn('ads', e); }
  return { faces, logos };
}
async function imagesSave() {
  await idbSet('faces', { v: FACES_VERSION, list: FACES || [] }).catch(() => {});
  await idbSet('logos', { v: LOGOS_VERSION, list: LOGOS || [] }).catch(() => {});
}
async function imagesLoad() {
  if (!FACES) { try { const r = await idbGet('faces'); FACES = r && r.v === FACES_VERSION ? r.list : []; } catch { FACES = []; } }
  if (!LOGOS) { try { const r = await idbGet('logos'); LOGOS = r && r.v === LOGOS_VERSION ? r.list : []; } catch { LOGOS = []; } }
}
/** The portrait box (sheet section "Bilder" and play view). */
function picHTML(cls = '') {
  const t = S.pic ? 'Profilbild ändern' : 'Profilbild wählen (optional)';
  return `<button class="cgpic ${cls} ${S.pic ? 'has' : ''}" data-act="pic" title="${t}" aria-label="${t}">${S.pic ? `<img src="${S.pic}" alt="">` : '<span>+<br>Profilbild</span>'}</button>`;
}
function logoHTML(cls = '') {
  const t = S.logo ? 'Logo ändern' : 'Corp- oder Gang-Logo wählen (optional)';
  return `<button class="cglogo ${cls} ${S.logo ? 'has' : ''}" data-act="logo" title="${t}" aria-label="${t}">${S.logo ? `<img src="${S.logo}" alt="">` : '<span>+<br>Logo</span>'}</button>`;
}
/** Section above the stats: profile picture and logo, foldable. */
function imagesHTML() {
  const open = localStorage.getItem('netrun-cg:imgOpen') !== '0';
  const prev = [S.pic && `<img src="${S.pic}" alt="">`, S.logo && `<img class="lg" src="${S.logo}" alt="">`].filter(Boolean).join('');
  return `<details class="cgc cgimg" data-det="img" ${open ? 'open' : ''}>
    <summary><h3>Bilder <small>${prev ? '' : 'optional'}</small><span class="cgimg-prev">${prev}</span></h3></summary>
    <div class="cgimg-body">
      <div class="cgimg-slot">${picHTML()}<span>Profilbild</span></div>
      <div class="cgimg-slot">${logoHTML()}<span>Corp / Gang</span></div>
      <p class="cgn">Gesichter und Konzern-Logos werden beim Einlesen aus deinem Grundregelwerk ausgeschnitten. Eigene Bilder gehen auch: Bei Logos wird ein einfarbiger Hintergrund entfernt.</p>
    </div></details>`;
}
/** Read the PDF again for the pictures only (rulebook loaded before this feature). */
async function imagesReload(file, kind) {
  const box = $('#pkLoad'); box.hidden = false;
  const bar = box.querySelector('i'), txt = box.querySelector('span');
  try {
    const lib = await loadPdfJs();
    const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const got = await imagesFrom(doc, lib, (p, n) => { bar.style.width = (p / n * 100) + '%'; txt.textContent = 'Schneide Bilder aus …'; });
    doc.destroy();
    FACES = got.faces; LOGOS = got.logos;
    await imagesSave();
    openPicker(kind, `${got.faces.length} Gesichter und ${got.logos.length} Logos gefunden.`);
  } catch (e) { console.warn(e); box.hidden = true; toast('Die PDF konnte nicht gelesen werden.', true); }
}
/** Picker for the profile picture (kind "pic") or the logo (kind "logo"): book pictures, own file, none. */
async function openPicker(kind = 'pic', msg = '') {
  await imagesLoad();
  const isLogo = kind === 'logo';
  const list = isLogo ? LOGOS : FACES;
  const cur = isLogo ? S.logo : S.pic;
  const pg = (p) => (printed(p) > 0 ? `S. ${printed(p)}` : 'Vorspann');
  const tile = (f, i) => `<button class="pk-face ${isLogo ? 'pk-logo' : ''} ${cur === f.src ? 'on' : ''}" data-m="pick" data-i="${i}" title="${esc(f.label || '')}${f.label ? ' · ' : ''}${pg(f.page)}">
    <img src="${f.src}" alt="" loading="lazy"><small>${esc(f.label || pg(f.page))}</small></button>`;
  const group = (title, items) => (items.length ? `<h4 class="pk-h">${title} <small>${items.length}</small></h4><div class="pk-grid ${isLogo ? 'logos' : ''}">${items.map(([f, i]) => tile(f, i)).join('')}</div>` : '');
  const all = list.map((f, i) => [f, i]);
  const groups = isLogo ? group('Konzern-Logos aus dem Buch', all)
    : group('Porträts aus dem Buch', all.filter(([f]) => f.kind !== 'art')) + group('Gesichter aus Illustrationen', all.filter(([f]) => f.kind === 'art'));
  const none = `<p class="muted">Noch keine ${isLogo ? 'Logos' : 'Gesichter'} geladen. Sie werden beim Einlesen des Grundregelwerks ausgeschnitten. Lade die PDF hier noch einmal, um sie zu holen (nur die Bilder, deine Daten bleiben).</p>`;
  const body = `${msg ? `<p class="cgn">${esc(msg)}</p>` : ''}${list.length ? groups : none}
    ${isLogo ? '<p class="cgn">Das Buch enthält keine Gang-Logos. Dein eigenes Logo lädst du mit „Eigenes Logo …“, ein einfarbiger Hintergrund wird dabei entfernt und das Logo bekommt eine weiße Kontur.</p>' : ''}
    <div class="pk-load" id="pkLoad" hidden><div class="progress"><i></i></div><span></span></div>
    <input type="file" id="pkFile" accept="image/*" hidden><input type="file" id="pkPdf" accept=".pdf,application/pdf" hidden>`;
  const foot = `<button class="btn" data-m="own">${isLogo ? 'Eigenes Logo …' : 'Eigenes Bild …'}</button>
    <button class="btn" data-m="book">${list.length ? 'Bilder neu einlesen …' : 'Bilder aus Grundregelwerk laden …'}</button>
    ${cur ? `<button class="btn danger" data-m="none">${isLogo ? 'Kein Logo' : 'Kein Profilbild'}</button>` : ''}`;
  const set = (src) => {
    if (isLogo) S.logo = src; else S.pic = src;
    closeModal();
    done(src ? `${isLogo ? 'Logo' : 'Profilbild'} gesetzt.` : `${isLogo ? 'Logo' : 'Profilbild'} entfernt.`);
  };
  modal(isLogo ? 'Corp- / Gang-Logo' : 'Profilbild', body, foot, {
    pick: (b) => set(list[+b.dataset.i].src),
    none: () => set(null),
    own: () => $('#pkFile').click(),
    book: () => $('#pkPdf').click(),
    change: async (el) => {
      const f = el.files?.[0];
      if (!f) return;
      if (el.id === 'pkFile') {
        try { set(isLogo ? await CgFaces.logoFromFile(f) : await CgFaces.fromFile(f)); } catch { toast('Das Bild konnte nicht gelesen werden.', true); }
      } else if (el.id === 'pkPdf') imagesReload(f, kind);
    },
  });
}

/* ---------------- gate ---------------- */
let pdfjsLib = null;
async function loadPdfJs() {
  if (pdfjsLib) return pdfjsLib;
  pdfjsLib = await import(new URL('lib/pdf.min.mjs', location.href).href);
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', location.href).toString();
  return pdfjsLib;
}
function bootLine(txt, cls) { const el = $('#bootLog'); el.innerHTML += `<span class="${cls || ''}">${esc(txt)}</span>\n`; }
function gateStatus(msg, err) { const el = $('#gateStatus'); el.textContent = msg; el.classList.toggle('err', !!err); }
function showGate() {
  $('#gate').hidden = false;
  $('#app').hidden = true;
  $('#bootLog').textContent = '';
  bootLine('> CHAR//GEN v2 — body shop online');
  bootLine('> warte auf Grundregelwerk (deutsch) …', 'muted');
}
async function handlePdf(file) {
  if (!file) return;
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') return gateStatus('Das ist keine PDF-Datei.', true);
  const bar = $('#gateProgress');
  bar.hidden = false;
  gateStatus('Lese Grundregelwerk …');
  try {
    const lib = await loadPdfJs();
    const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const data = await CgParser.parse(doc, (p, n) => { bar.firstElementChild.style.width = (p / n * 60) + '%'; }, lib.OPS);
    DB = data;
    bootLine(`> ${data.roles.length} Rollen, ${data.lifepath.length} Lebensweg-Tabellen, ${(data.info.catalog || []).length} Gegenstände gelesen`, 'ok');
    gateStatus('Schneide Gesichter und Logos aus …');
    const img = await imagesFrom(doc, lib, (p, n) => { bar.firstElementChild.style.width = (60 + p / n * 40) + '%'; });
    FACES = img.faces; LOGOS = img.logos;
    doc.destroy();
    if (FACES.length || LOGOS.length) bootLine(`> ${FACES.length} Gesichter und ${LOGOS.length} Logos ausgeschnitten`, 'ok');
    if ($('#rememberPdf').checked) {
      await idbSet('data', { v: DATA_VERSION, data }).catch(() => {});
      await imagesSave();
      localStorage.setItem(CACHED, '1');
    }
    start();
  } catch (e) {
    console.warn(e);
    bar.hidden = true;
    gateStatus(/templates|lifepath/.test(e.message)
      ? 'Charaktererschaffung nicht gefunden. Unterstützt wird nur das deutsche Cyberpunk-RED-Grundregelwerk.'
      : 'Die PDF konnte nicht gelesen werden.', true);
  }
}
function start() {
  let cur = null;
  try { cur = JSON.parse(localStorage.getItem(CUR) || 'null'); } catch { cur = null; }
  S = cur && cur.stats ? fix(cur) : null;
  UI.start = !S;
  $('#gate').hidden = true;
  $('#app').hidden = false;
  renderAll();
}
// the pictures section remembers whether it is open
document.addEventListener('toggle', (e) => {
  if (e.target.matches?.('details[data-det="img"]')) localStorage.setItem('netrun-cg:imgOpen', e.target.open ? '1' : '0');
}, true);
(function initGate() {
  const dz = $('#dropZone');
  $('#pdfInput').addEventListener('change', (e) => handlePdf(e.target.files[0]));
  dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#pdfInput').click(); } });
  ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', (e) => handlePdf(e.dataTransfer.files[0]));
})();
async function init() {
  if (localStorage.getItem(CACHED)) {
    try {
      const rec = await idbGet('data');
      if (rec && rec.v === DATA_VERSION && rec.data?.roles?.length) { DB = rec.data; return start(); }
    } catch (e) { console.warn('cache', e); }
  }
  showGate();
}
init();
