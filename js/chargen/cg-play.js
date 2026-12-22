/* =========================================================
   CHAR//GEN — play view: hit points, luck, money, humanity,
   inventory, equipped weapons (attack and damage rolls) and armour.
   Item values and descriptions come from the price lists of the
   rulebook PDF (info().catalog, see cg-parser.js).
   Loaded after chargen.js and uses its helpers and state.
   ========================================================= */
'use strict';

const INV_CATS = [['weapon', 'Waffen'], ['armor', 'Panzerung'], ['ammo', 'Munition'], ['gear', 'Ausrüstung'], ['cyber', 'Cyberware'], ['mode', 'Mode']];
/** Inventory tabs: the real categories plus "Programme" (programs, Black ICE and Cyberdeck hardware,
    which stay cat 'gear' underneath, see progOfItem in cg-deck.js). */
const INV_TABS = [['weapon', 'Waffen'], ['armor', 'Panzerung'], ['ammo', 'Munition'], ['gear', 'Ausrüstung'], ['prog', 'Programme'], ['cyber', 'Cyberware'], ['mode', 'Mode']];
const invTab = (it) => (typeof progOfItem === 'function' && progOfItem(it) ? 'prog' : it.cat);
/** The book's role templates list programs as "Programm: Schwert": the inventory only keeps the name. */
const PROG_PREFIX = /^Programm:\s*/i;
const KIND_NAMES = { program: 'Programm', drug: 'Droge', vehicle: 'Fahrzeug', hardware: 'Cyberdeck-Hardware' };
/** A Cyberdeck in the inventory (not the Cyberarm option, which only adds a slot). */
const isDeck = (it) => it?.cat === 'gear' && /cyberdeck/i.test(it.name) && !/cyberarm|hardware/i.test(it.name);
const SLOTS = ['Körper', 'Kopf', 'Schild'];
const STAT_RE = /INT|REF|GES|TCH|COO|WIL|GLK|BEW|KRA|EMP/g;
const PUI = { filter: 'all', open: new Set(), q: '', reload: null, pane: 'inv', pool: 'Verstärker' };
const catalog = () => info().catalog || [];
const catName = (k) => (INV_CATS.find((c) => c[0] === k) || [k, k])[1];
/** Printed page number of a PDF page. */
const printed = (p) => p - (info().pageOffset || 0);

/* ---------------- catalog lookups ---------------- */
function editDist(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
/** Best catalog entry for an item name: exact, an example name ("Kampfmesser"), the longest catalog name
    it starts or ends with, or a near miss of a long name (typos in the book such as "Wekrzeughand"). */
const nameKey = (s) => letters(String(s).replace(/&/g, ' und ').replace(/\(.*?\)/g, ''));
function catFind(name, cats) {
  const n = letters(String(name).replace(/&/g, ' und '));
  if (!n) return null;
  const list = catalog().filter((c) => !cats || cats.includes(c.cat));
  let best = null;
  for (const c of list) {
    const k = letters(c.name);
    if (!k) continue;
    if (n === k) return c;
    if (nameKey(name) === nameKey(c.name) && nameKey(c.name).length >= 3) best = c;
    if (!best && (c.alias || []).some((a) => letters(a) === n)) best = c;
    if (k.length >= 4 && (n.endsWith(k) || n.startsWith(k)) && (!best || k.length > letters(best.name).length)) best = c;
  }
  return best || (n.length >= 8 ? list.find((c) => { const k = letters(c.name); return k.length >= 8 && editDist(n, k) <= 2; }) : null) || null;
}
const catOf = (it) => (it?.ref ? catalog().find((c) => c.name === it.ref && (c.cat === it.cat || !it.cat)) || catalog().find((c) => c.name === it.ref) : null);
function applyCat(it, c) {
  it.cat = c.cat;
  if (c.name) it.ref = c.name;
  if (c.price != null) it.price = c.price;
  if (c.page) it.page = c.page;
  if (c.cat === 'weapon') Object.assign(it, { skill: c.skill || '', dmg: c.dmg || '', rof: c.rof || 1, mag: c.mag || 0, ammo: c.ammo || '', loaded: c.mag || 0, extra: c.extra || '' });
  if (c.cat === 'armor') {
    const sw = +(it.name.match(/SW\s*(\d+)/) || [])[1] || c.sp || 0;
    Object.assign(it, { sp: sw, spNow: sw, pen: c.pen || '', slot: c.slot || (/kopf/i.test(it.name) ? 'Kopf' : /schild/i.test(c.name || it.name) ? 'Schild' : 'Körper') });
  }
  if (c.cat === 'cyber') { it.hl = c.hl ?? ''; it.hlRoll = c.hlRoll || ''; }
}
function itemFrom(raw, kind, qty = 1) {
  let name = String(raw).trim();
  const q = name.match(/\s+x(\d+)$/);
  if (q) { qty = +q[1]; name = name.slice(0, q.index); }
  const prog = PROG_PREFIX.test(name);
  if (prog) name = name.replace(PROG_PREFIX, '');
  const it = { id: uid(), name, qty, cat: kind || 'gear', note: '', eq: false };
  if (prog) { const c = catalog().find((x) => x.kind === 'program' && letters(x.name) === letters(name)); if (c) applyCat(it, c); it.cat = 'gear'; return it; }
  if (/munition|patronen?\b/i.test(name) && !/^Cyber/.test(name)) { it.cat = 'ammo'; const t = ammoType(name); if (t) it.ref = t.name; return it; }
  const cats = kind === 'mode' ? ['mode'] : kind === 'cyber' ? ['cyber'] : kind === 'gear' ? ['gear', 'weapon', 'armor', 'ammo'] : ['weapon', 'armor', 'gear', 'ammo'];
  const c = catFind(name, cats);
  const sw = name.match(/\(SW\s*(\d+)\)/);
  if (c) applyCat(it, c);
  else if (sw) applyCat(it, { cat: 'armor', sp: +sw[1] });
  return it;
}
/** Book ammunition type of an ammo name: "Brandschrotpatronen" → Brandmunition. */
function ammoType(name) {
  const n = letters(name);
  return catalog().filter((c) => c.cat === 'ammo').map((c) => ({ c, stem: letters(c.name).replace(/munition$/, '') }))
    .filter((x) => x.stem.length >= 3 && n.startsWith(x.stem)).sort((a, b) => b.stem.length - a.stem.length)[0]?.c || null;
}

/** Inventory from the starting gear: the role template (with the picked alternatives) and the shopping list. */
function buildInventory() {
  const out = [];
  if (S.method !== 'paket') {
    for (const g of gearGroups()) {
      const kind = g.name === 'Mode' ? 'mode' : g.name === 'Cyberware' ? 'cyber' : g.name === 'Ausrüstung' ? 'gear' : null;
      for (const x of g.items) {
        const v = gearPick(x);
        const m = kind === 'mode' && v.match(/^([^:]+):\s*(.+)$/);
        if (m) { m[2].split(/,\s*/).forEach((part) => { const pq = part.match(/^(.*?)\s+x(\d+)$/); out.push(itemFrom(`${pq ? pq[1] : part} (${m[1]})`, 'mode', pq ? +pq[2] : 1)); }); continue; }
        out.push(itemFrom(v, kind));
      }
    }
  }
  for (const x of (S.shop || []).filter((y) => y.name)) {
    const it = itemFrom(x.name, x.kind === 'gear' ? null : x.kind);
    if (x.price !== '' && x.price != null) it.price = +x.price;
    if (x.kind === 'cyber' && x.loss !== '' && x.loss != null) it.hl = +x.loss;
    out.push(it);
  }
  out.forEach((it) => { it.src = 'start'; it.startQty = it.qty; if (it.cat === 'weapon' || it.cat === 'armor') it.eq = true; });
  return out;
}
const invSig = (list) => list.map((x) => `${x.cat}:${x.name}:${x.qty}:${x.hl ?? ''}:${x.price ?? ''}`).join('|');
/** Keep the inventory in step with the starting gear chosen in the creator. Items added by hand stay,
    starting items that are still chosen keep their state (ammo, SW, notes). */
let invKey = null;
function syncInventory() {
  if (!Array.isArray(S.inv)) { S.inv = buildInventory(); S.invSig = invSig(S.inv); invKey = null; return; }
  // older inventories still carry the template's "Programm: " prefix
  for (const it of S.inv) if (PROG_PREFIX.test(it.name)) { it.name = it.name.replace(PROG_PREFIX, ''); if (S.invSig) S.invSig = S.invSig.replace(/:Programm:\s*/gi, ':'); }
  if (S.locked) return;
  const key = JSON.stringify([S.id, S.method, S.role, S.gear, S.shop, S.invSig == null]);
  if (key === invKey) return;
  invKey = key;
  const fresh = buildInventory();
  const sig = invSig(fresh);
  if (S.invSig == null) { // characters from before the sync: mark what came from the starting gear
    for (const it of S.inv) if (!it.src) it.src = fresh.some((f) => f.name === it.name && f.cat === it.cat) ? 'start' : 'own';
  } else if (S.invSig === sig) return;
  const pool = S.inv.filter((x) => x.src === 'start');
  const own = S.inv.filter((x) => x.src !== 'start');
  S.inv = fresh.map((f) => {
    const i = pool.findIndex((o) => o.name === f.name && o.cat === f.cat);
    if (i < 0) return f;
    const o = pool.splice(i, 1)[0];
    if ((o.startQty ?? o.qty) !== f.qty) { o.qty = f.qty; o.startQty = f.qty; } // the creator changed the amount; otherwise keep what was used up
    if (!o.hlRolled) o.hl = f.hl;
    if (f.price != null) o.price = f.price;
    return o;
  }).concat(own);
  S.invSig = sig;
}
function startMoney() {
  const m = shopSums();
  return S.method === 'paket' ? Math.max(0, rule('money') - m.money) : Math.max(0, rule('extra') - m.money - m.fashion);
}

/* ---------------- Lebensweg tab: what the creator chose, read-only ---------------- */
/** Everything from the creation that is not a number on the sheet: role, method, the lifepath
    tables (with the book's own titles and the extra columns) and the notes. Text comes from the parsed tables. */
function storyHTML() {
  const r = role();
  const pg = (t) => `<small class="lp-pg">S. ${printed(t.page)}</small>`;
  const row = (k, v, extra, t) => `<div class="st-row" ${t ? `data-info="table:${t.id}"` : ''}><dt>${esc(k)}${t ? pg(t) : ''}</dt><dd>${esc(v || '–')}${extra ? `<p>${esc(extra)}</p>` : ''}</dd></div>`;
  /* Freunde, Feinde, Liebschaften: a sub-heading per table and one card per person */
  const relTitle = (t) => {
    const x = t.title.replace(/^Deine?\s+/i, '').replace(/\(([a-zäöüß]+)\)/gi, '$1').replace(/^([a-zäöüß]+)en\s/, '$1e ');
    return x.charAt(0).toUpperCase() + x.slice(1);
  };
  const qName = (c) => c.replace(/\s*\(ausw[äa]hlen\)\s*$/i, '');
  const field = (k, v, own) => `<div class="st-f">${k ? `<span>${esc(qName(k))}</span>` : ''}<b>${esc(v || '–')}</b>${own ? '<em>eigen</em>' : ''}</div>`;
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const rel = (t) => {
    const items = (S.lp[t.id] || {}).items || [];
    const rev = revengeT();
    const kind = /feind/i.test(t.title) ? 'foe' : /liebschaft/i.test(t.title) ? 'love' : 'friend';
    const card = (e, n) => {
      const cols = t.columns.map((c, ci) => { const o = ownTxt(`${t.id}:${n}:${ci}`); return field(t.columns.length > 1 ? c : '', o || cell(t, e.idxs[ci], ci), !!o); }).join('');
      const ro = ownTxt(`${t.id}:${n}:rev`);
      const r2 = e.rev != null && rev ? field(`${rev.title}: ${rev.columns[0] || ''}`, ro || cell(rev, e.rev), !!ro) : '';
      return `<article class="st-person ${kind}"><header><b>${esc(e.name || `${cap(entryName(t))} ${n + 1}`)}</b>${e.name ? `<small>${esc(entryName(t))} ${n + 1}</small>` : ''}</header>
        ${cols}${r2}${e.note ? `<p class="st-pnote">${esc(e.note)}</p>` : ''}</article>`;
    };
    return `<div class="st-rel" data-info="table:${t.id}"><h5>${esc(relTitle(t))}<small>${items.length || 'keine'} · S. ${printed(t.page)}</small></h5>
      ${items.length ? `<div class="st-people">${items.map(card).join('')}</div>` : ''}</div>`;
  };
  const one = (t) => {
    const v = S.lp[t.id] || {};
    if (t.perColumn) return t.columns.map((c, ci) => row(c, ownTxt(`${t.id}:${ci}`) || cell(t, v.idxs?.[ci], ci), ownTxt(`${t.id}:${ci}`) ? 'eigener Text' : '', ci ? null : t)).join('');
    if (ownText(t)) return row(label(t), ownText(t), 'eigener Text', t);
    const i = v.idx ?? 0;
    const extra = t.columns.slice(1).map((c, ci) => cell(t, i, ci + 1)).filter(Boolean).join(' ');
    return row(label(t), cell(t, i, 0), isCulture(t) && v.lang ? `Muttersprache: ${v.lang}` : extra, t);
  };
  // count tables (people) break the row list into their own blocks
  const groupHTML = (tables) => {
    let out = '', rows = '';
    const flush = () => { if (rows) out += `<dl class="story">${rows}</dl>`; rows = ''; };
    for (const t of tables) { if (isCount(t)) { flush(); out += rel(t); } else rows += one(t); }
    flush();
    return out;
  };
  const groups = lifeTabs().map((g) => `<h4>${esc(g.name)}</h4>${groupHTML(g.tables)}`).join('');
  const rl = r.lifepath || [];
  const roleRows = rl.filter((t) => t.choice || activeRL(rl, t)).map((t) => (t.choice
    ? row(t.title, ownText(t) || t.choice[S.rlp[t.id]?.opt ?? 0], ownText(t) ? 'eigener Text' : '', t)
    : ownText(t) ? row(t.title, ownText(t), 'eigener Text', t)
    : row(t.title, cell(t, S.rlp[t.id]?.idx ?? 0), t.columns.slice(1).map((c, ci) => cell(t, S.rlp[t.id]?.idx ?? 0, ci + 1)).filter(Boolean).join(' '), t))).join('');
  return `<section class="cgc pl-story"><h3>Lebensweg<small>${esc(r.name)}</small><button class="link" data-act="view" data-v="sheet" title="Im Bogen bearbeiten">Bearbeiten</button></h3>
    <dl class="story">
      ${row('Name', [S.name, S.handle && `„${S.handle}“`].filter(Boolean).join(' '))}
      ${row('Rolle', r.name, r.ability ? `Rollenfähigkeit: ${r.ability}` : '')}
      ${row('Erschaffung', method().name)}
    </dl>
    ${groups}
    ${roleRows ? `<h4>${esc(r.name)}</h4><dl class="story">${roleRows}</dl>` : ''}
    ${(S.ownLife || []).some((x) => x.k || x.v) ? `<h4>Eigenes</h4><dl class="story">${S.ownLife.filter((x) => x.k || x.v).map((x) => row(x.k || '–', x.v)).join('')}</dl>` : ''}
    ${S.notes ? `<h4>Notizen</h4><p class="st-notes">${esc(S.notes)}</p>` : ''}
    <p class="cgn">Nur zum Lesen. Ändern im Bogen oder im Assistenten.</p>
  </section>`;
}

/* ---------------- play state ---------------- */
function PS() {
  if (!S.play) S.play = { hp: null, luck: null, money: null, log: [] };
  if (S.play.money == null) S.play.money = startMoney();
  if (!Array.isArray(S.play.log)) S.play.log = [];
  if (!Array.isArray(S.play.hum)) S.play.hum = [];
  syncInventory();
  return S.play;
}
const hpMax = () => derived().hp;
const hpNow = () => Math.min(hpMax(), PS().hp ?? hpMax());
const luckMax = () => +S.stats.GLK || 0;
const luckNow = () => PS().luck ?? luckMax();
const inv = (id) => S.inv.find((x) => x.id === id);
const skillLvl = (name) => {
  const n = letters(baseName(name || ''));
  if (!n) return 0;
  const s = (S.skills || []).find((x) => letters(baseName(x.name)) === n) || (S.skills || []).find((x) => letters(baseName(x.name)).startsWith(n));
  return s ? s.lvl : 0;
};
const armorAt = (slot) => S.inv.filter((x) => x.cat === 'armor' && x.eq && x.slot === slot).sort((a, b) => (b.spNow ?? 0) - (a.spNow ?? 0))[0] || null;
function tx(amount, note) {
  const p = PS();
  p.money = Math.round((+p.money || 0) + amount);
  p.log.unshift({ t: Date.now(), d: amount, note: note || '' });
  p.log = p.log.slice(0, 30);
}

/* ---------------- humanity ---------------- */
const cyberItems = () => (PS(), S.inv.filter((x) => x.cat === 'cyber'));
/** Humanity loss of the installed cyberware, from the values in the book's cyberware tables. */
function cyberLoss() {
  return cyberItems().reduce((a, x) => a + (+x.hl || 0) * Math.max(1, +x.qty || 1), 0);
}
const humAdj = () => (PS().hum || []).reduce((a, x) => a + (+x.d || 0), 0);
/** "2W6", "1W6/2, aufrunden" → dice to roll for a humanity loss. */
function lossDice(s) {
  const m = String(s || '').match(/(\d+)\s*W\s*(\d+)(?:\s*\/\s*(\d+))?/i);
  return m ? { n: +m[1], s: +m[2], div: +m[3] || 0, up: !/abrund/i.test(s) } : null;
}

/* ---------------- penalties ---------------- */
/** Penalties in book wording: "–2 REF, GES und BEW", "–4 auf alle Aktionen BEW –6 (Minimum 1)", "Keiner". */
function parseMalus(text) {
  const out = { all: 0, stats: {} };
  const t = String(text || '').replace(/[−—]/g, '–');
  if (!t.trim() || /^kein/i.test(t.trim())) return out;
  let m = t.match(/[–-]\s?(\d+)\s+auf alle Aktionen/i);
  if (m) out.all = -m[1];
  for (const x of t.matchAll(/\b(INT|REF|GES|TCH|COO|WIL|GLK|BEW|KRA|EMP)\s*[–-]\s?(\d+)/g)) out.stats[x[1]] = -x[2];
  for (const x of t.matchAll(/[–-]\s?(\d+)\s+((?:(?:INT|REF|GES|TCH|COO|WIL|GLK|BEW|KRA|EMP)\b(?:\s*,\s*|\s+und\s+|\s*))+)/g)) {
    for (const s of x[2].match(STAT_RE)) out.stats[s] = -x[1];
  }
  return out;
}
const WOUND_FALLBACK = { leicht: '', schwer: '–2 auf alle Aktionen', toedlich: '–4 auf alle Aktionen BEW –6' };
/** Wound state after the book's table: below full HP, below half (rounded up), below 1. */
function woundState() {
  const hp = hpNow(), max = hpMax();
  const key = hp < 1 ? 'toedlich' : hp < Math.ceil(max / 2) ? 'schwer' : hp < max ? 'leicht' : null;
  if (!key) return null;
  const w = (info().wounds || []).find((x) => letters(x.name).startsWith(key.replace('oe', 'o')));
  const name = w?.name || { leicht: 'Leicht Verwundet', schwer: 'Schwer Verwundet', toedlich: 'Tödlich Verwundet' }[key];
  return { key, name, effect: w?.effect ?? WOUND_FALLBACK[key], page: w?.page, malus: parseMalus(w?.effect ?? WOUND_FALLBACK[key]) };
}
/** Every penalty that applies to a check with this stat, as check parts. */
function mods(att) {
  if (!S || !Array.isArray(S.inv)) return [];
  const out = [];
  let worst = null;
  for (const a of S.inv.filter((x) => x.cat === 'armor' && x.eq)) {
    const v = parseMalus(a.pen).stats[att] || 0;
    if (v < (worst?.v || 0)) worst = { v, a };
  }
  if (worst) out.push({ label: `Panzerungsmalus (${worst.a.name})`, short: 'Panzerung', value: worst.v });
  const w = woundState();
  if (w?.malus.all) out.push({ label: w.name, short: 'Wunde', value: w.malus.all });
  if (w?.malus.stats[att]) out.push({ label: `${w.name} (${att})`, short: 'Wunde', value: w.malus.stats[att] });
  for (const c of CgTrauma.mods(PS(), info()).list) {
    if (c.all) out.push({ label: c.name, short: 'Krit.', value: c.all });
    if (c.stats[att]) out.push({ label: `${c.name} (${att})`, short: 'Krit.', value: c.stats[att] });
  }
  const sit = +(S.play?.mod || 0);
  if (sit) out.push({ label: 'Situationsmodifikator', short: 'Mod', value: sit });
  return out;
}
const modSum = (att) => mods(att).reduce((a, m) => a + m.value, 0);

/* ---------------- weapons ---------------- */
function rangeRow(it, auto) {
  const n = letters(it.ref || it.name);
  for (const t of (info().ranges || []).filter((x) => !!x.auto === !!auto)) {
    const r = t.rows.find((row) => {
      const k = letters(row.name.replace(/\(.*?\)/g, ''));
      return k && (n === k || n.endsWith(k) || k.endsWith(n) || (k.length >= 5 && n.startsWith(k.slice(0, 5))));
    });
    if (r) return { t, r };
  }
  return null;
}
function ammoFits(a, w) {
  const an = letters(a.name);
  const names = [...new Set(catalog().filter((c) => c.cat === 'weapon').map((c) => c.name).concat(S.inv.filter((x) => x.cat === 'weapon').map((x) => x.ref || x.name)))];
  const best = names.filter((nm) => letters(nm).length >= 2 && an.includes(letters(nm))).sort((x, y) => y.length - x.length)[0];
  if (best) return letters(best) === letters(w.ref || w.name);
  const cls = letters(w.ammo || '').replace(/^(m|s|ss)(?=pistole)/, '');
  if (!cls) return false;
  const stem = cls.slice(0, 5);
  return an.includes(cls) || an.includes(stem) || (/patrone/.test(cls) && /schrot|patrone/.test(an));
}
const weaponAtt = (it) => attOf(it.skill || '')?.att || 'REF';
function weaponBase(it) {
  const att = weaponAtt(it);
  return { att, lvl: skillLvl(it.skill), mods: mods(att), base: (+S.stats[att] || 0) + skillLvl(it.skill) + modSum(att) };
}
function attack(it) {
  if (it.mag > 0) {
    if ((it.loaded ?? 0) <= 0) return toast('Magazin leer. Erst nachladen.', true);
    it.loaded--;
  }
  const b = weaponBase(it);
  const rr = rangeRow(it);
  save();
  renderPlay();
  const parts = [{ label: `${statName(b.att)} (${b.att})`, short: b.att, value: +S.stats[b.att] || 0 },
    { label: it.skill ? `${it.skill}${b.lvl ? '' : ' (nicht gelernt)'}` : 'Waffenfertigkeit', short: 'Stufe', value: b.lvl }, ...b.mods];
  CgCheck.run({
    title: `Angriff: ${it.name}`, parts, crit: info().crit, dvHit: 'TREFFER',
    dv: rr ? rr.t.dists.map((d, i) => ({ name: d, dv: rr.r.dvs[i], desc: `${rr.r.name}, ${d}` })).filter((x) => x.dv != null) : [],
    note: [it.mag > 0 ? `Magazin ${it.loaded}/${it.mag}${it.loadedType ? ` (${it.loadedType})` : ''}` : '', rr ? '' : 'Ziel würfelt dagegen (Verteidiger gewinnt bei Gleichstand)'].filter(Boolean).join(' · '),
    page: rr ? printed(rr.t.page) : undefined,
    next: /\d+\s*W\s*\d+/i.test(it.dmg || '') ? { label: 'Schaden würfeln', key: 'd', run: () => damageRoll(it) } : null,
  });
}
function damageRoll(it) {
  const m = String(it.dmg || '').match(/(\d+)\s*W\s*(\d+)/i);
  if (!m) return toast('Für diese Waffe ist kein Schaden eingetragen.', true);
  const ci = info().critInjury;
  CgCheck.run({ title: `Schaden: ${it.name}`, dice: { n: +m[1], s: +m[2] }, critInjury: ci,
    note: [it.loadedType && !/^basis/i.test(it.loadedType) ? `Munition: ${it.loadedType}` : '', ci?.page ? `Regeln S. ${printed(ci.page)}` : ''].filter(Boolean).join(' · ') });
}

/* ---------------- render ---------------- */
const lockedPlay = () => !!S?.locked;
function statChip(s) {
  const v = +S.stats[s] || 0, d = modSum(s);
  return `<span data-check="stat:${s}" title="${esc(statName(s))}${d ? `: ${v} ${d < 0 ? '−' : '+'} ${Math.abs(d)} durch Mali` : ''}\nDoppelklick: Probe" class="${d < 0 ? 'mal' : ''}">${s}<b>${d ? `<s>${v}</s>${v + d}` : S.stats[s] ?? '–'}</b></span>`;
}
function humHTML(full) {
  const d = derived();
  const r = role();
  const items = cyberItems();
  const pct = d.humMax ? Math.max(0, Math.min(100, d.hum / d.humMax * 100)) : 0;
  const tpl = S.method !== 'paket' && r.cyber?.loss && !(S.shop || []).some((x) => x.kind === 'cyber') && r.cyber.loss !== d.loss ? r.cyber.loss : null;
  const state = d.hum <= 0 ? ['dead', 'Cyberpsychose'] : d.empNow < (+S.stats.EMP || 0) ? ['hurt', `EMP ${+S.stats.EMP || 0} → ${d.empNow}`] : ['ok', 'stabil'];
  return `<section class="cgc pl-hum" data-info="hum"><h3>Menschlichkeit &amp; Empathie<small class="st-${state[0]}">${state[1]}</small></h3>
    <div class="humbar st-${state[0]}"><i style="width:${pct}%"></i><b>MEN ${d.hum} / ${d.humMax}</b></div>
    <div class="derived humnums"><span>EMP (Basis)<b>${+S.stats.EMP || 0}</b></span><span>EMP aktuell<b>${d.empNow}</b></span>
      <span>Cyberware<b>${d.loss ? '−' + d.loss : 0}</b></span>${d.adj ? `<span>Sonstiges<b>${d.adj > 0 ? '+' : '−'}${Math.abs(d.adj)}</b></span>` : ''}</div>
    <p class="cgn">MEN = EMP × 10 − Menschlichkeitsverlust; EMP aktuell = MEN ÷ 10, abgerundet. Die Verluste stehen in den Cyberware-Tabellen des Buchs (Spalte MV).${tpl != null ? ` Die Schablone im Buch nennt ${tpl}.` : ''}</p>
    <ul class="hl-list">${items.map((x) => `<li data-item="inv:${x.id}" title="Doppelklick: Beschreibung aus dem Buch"><span>${esc(x.name)}${x.qty > 1 ? ` ×${x.qty}` : ''}</span>
      <small>${x.hlRoll ? esc(x.hlRoll) : ''}</small><b>${x.hl === '' || x.hl == null ? '?' : '−' + (+x.hl * Math.max(1, +x.qty || 1))}</b>
      ${x.hlRoll && full && !lockedPlay() ? `<button class="mini" data-act="hl-roll" data-id="${x.id}" title="Menschlichkeitsverlust auswürfeln (${esc(x.hlRoll)}) statt des festen Werts">W</button>` : ''}</li>`).join('') || '<li class="muted">Keine Cyberware.</li>'}</ul>
    ${full ? `<div class="frow wrap"><input class="field sm" type="number" min="0" id="humAmt" placeholder="Wert" aria-label="Wert">
      <input class="field sm" id="humNote" placeholder="Grund (Therapie, Ereignis …)" aria-label="Grund">
      <button class="btn" data-act="hum" data-s="-1" title="Menschlichkeit verlieren">− Verlust</button><button class="btn" data-act="hum" data-s="1" title="Menschlichkeit zurückgewinnen, z. B. durch Therapie">+ Therapie</button></div>
      ${(S.play.hum || []).length ? `<ul class="ledger">${S.play.hum.slice(0, 6).map((l, i) => `<li><b class="${l.d < 0 ? 'neg' : 'pos'}">${l.d > 0 ? '+' : ''}${l.d}</b> ${esc(l.note)}<small>${new Date(l.t).toLocaleDateString('de-DE')}</small><button class="mini" data-act="hum-del" data-i="${i}" title="Eintrag entfernen">×</button></li>`).join('')}</ul>` : ''}` : ''}
  </section>`;
}
function modsHTML() {
  const w = woundState();
  const rows = [];
  for (const s of STATS) { const m = mods(s).filter((x) => x.short === 'Panzerung'); if (m.length) rows.push(`${s} ${m[0].value}`); }
  const armor = rows.length ? `<li><b>Panzerung</b> ${esc(rows.join(', '))}</li>` : '';
  const wound = w && (w.malus.all || Object.keys(w.malus.stats).length) ? `<li><b>${esc(w.name)}</b> ${esc(w.effect)}${w.page ? ` <small>S. ${printed(w.page)}</small>` : ''}</li>` : '';
  const cm = CgTrauma.mods(PS(), info()).list.map((c) => `<li><b>${esc(c.name)}</b> ${[c.all ? `${c.all} auf alle Aktionen` : '', ...Object.entries(c.stats).map(([k, v]) => `${k} ${v}`)].filter(Boolean).join(', ')}</li>`).join('');
  const sit = +(S.play.mod || 0);
  return fold('mods', `Mali &amp; Modifikatoren<small>${armor || wound || cm || sit ? 'fließen in alle Proben ein' : 'keine aktiv'}</small>`, `<div class="pl-mods">
    <ul class="modlist">${armor}${wound}${cm}${!armor && !wound && !cm ? '<li class="muted">Keine Mali durch Panzerung oder Wunden.</li>' : ''}</ul>
    <div class="frow"><span class="lbl">Situation</span><button class="mini" data-act="sit" data-d="-1">−</button><b class="big ${sit < 0 ? 'neg' : sit > 0 ? 'pos' : ''}">${sit > 0 ? '+' : ''}${sit}</b><button class="mini" data-act="sit" data-d="1">+</button>
      ${sit ? '<button class="link" data-act="sit-reset">zurücksetzen</button>' : ''}</div></div>`);
}
/* ---------------- checks: every skill of the book, in the book's skill groups (both read from the PDF) ---------------- */
/** The character's skills plus every other skill of the book at level 0 (play view and print). */
function allSkillRows() {
  const own = sheetSkills();
  const have = new Set(own.map((s) => attOf(s.name)).filter(Boolean));
  return own.map((s) => ({ name: s.name, att: s.att, lvl: s.lvl, a: attOf(s.name) }))
    .concat(Object.entries(DB.skillAtt || {}).filter(([, a]) => !have.has(a)).map(([name, a]) => ({ name, att: a.att, lvl: 0, a })));
}
function probesHTML() {
  const rows = allSkillRows();
  const groups = new Map();
  for (const r of rows) {
    const g = r.a?.group || 'Weitere Fertigkeiten';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(r);
  }
  const ordOf = (list) => Math.min(...list.map((r) => r.a?.ord ?? 999));
  const cols = '<colgroup><col><col class="c-att"><col class="c-v"><col class="c-l"><col class="c-m"><col class="c-t"></colgroup>';
  const row = (s) => { const m = modSum(s.att); const v = +S.stats[s.att] || 0; return `<tr class="${s.lvl ? '' : 'untrained'}" data-act="quick-check" data-k="skill:${esc(s.name)}" data-q="${esc(letters(s.name + s.att))}" tabindex="0" title="Klick: ${esc(s.name)} würfeln (${esc(s.att)} + Stufe + 1W10${m ? ', Mali eingerechnet' : ''})${s.lvl ? '' : ' · nicht gelernt'}">
    <td>${esc(s.name)}</td><td class="att">${esc(s.att)}</td><td class="n">${v}</td><td class="n">${s.lvl}</td><td class="n ${m < 0 ? 'bad' : m > 0 ? 'good' : 'zero'}">${m ? (m < 0 ? '−' : '+') + Math.abs(m) : '·'}</td><td class="n tot"><b>${v + s.lvl + m}</b></td></tr>`; };
  const body = [...groups.entries()].sort((x, y) => ordOf(x[1]) - ordOf(y[1])).map(([g, list]) => {
    list.sort((x, y) => (x.a?.ord ?? 999) - (y.a?.ord ?? 999) || x.name.localeCompare(y.name, 'de'));
    const learned = list.filter((r) => r.lvl > 0).length;
    return fold(`pg-${letters(g)}`, `${esc(g)}<small>${learned ? `${learned} gelernt · ` : ''}${list.length}</small>`,
      `<table class="probes">${cols}<tbody>${list.map(row).join('')}</tbody></table>`, false, learned > 0, 'pr-grp');
  }).join('');
  return `<section class="cgc pl-probes"><h3>Proben<label class="toggle pr-learned" title="Nur gelernte Fertigkeiten zeigen"><input type="checkbox" id="probeLearned" ${learnedOnly() ? 'checked' : ''}><span>gelernt</span></label><small>Klick würfelt</small></h3>
      <input class="field sm qsearch" type="search" id="probeQ" placeholder="Probe suchen …" value="${esc(PUI.q)}" aria-label="Proben durchsuchen">
      <table class="probes probes-head">${cols}<thead><tr><th>Probe</th><th>ATT</th><th class="n">Wert</th><th class="n">Stufe</th><th class="n">Mod</th><th class="n">Gesamt</th></tr></thead></table>
      <div id="probeList">${body}</div>
      <p class="muted none" hidden>Keine Probe gefunden.</p></section>`;
}
/* ---------------- death saves & critical injuries (cg-trauma.js) ---------------- */
function traumaHTML() {
  const I = info(), R = CgTrauma.rules(I), T = CgTrauma.state(PS());
  const pen = CgTrauma.penalty(PS(), I), base = CgTrauma.base(PS(), I);
  const mortal = hpNow() < 1;
  const head = R ? `<div class="frow wrap tr-save ${mortal ? 'hot' : ''}">
      <span class="lbl">Traumaprobe</span><b class="big">${derived().death}</b>
      <span class="muted">${R.n}W${R.die}${pen ? ` + ${pen}` : ''} unter ${R.stat}${base ? ` · Grundmalus ${base}` : ''}${T.pen ? ` · laufend +${T.pen}` : ''}</span>
      <button class="btn ${mortal ? 'btn-hot' : ''}" data-act="tr-save" title="${esc(R.text)}">Würfeln</button>
      ${T.pen || T.dead ? '<button class="link" data-act="tr-reset" title="Laufenden Malus und „tot“ zurücksetzen">zurücksetzen</button>' : ''}</div>
    ${T.dead ? '<p class="tr-dead">Traumaprobe gescheitert: tot.</p>' : mortal ? `<p class="cgn">Tödlich verwundet: zu Beginn jedes Zuges eine Traumaprobe. Jeder Treffer bringt eine Kritische Verletzung und +${R.hitStep} Malus.</p>` : ''}` : '';
  const hurt = (T.crits || []).length;
  return fold('trauma', `Traumaprobe &amp; Kritische Verletzungen<small>${hurt ? `${hurt} Verletzung${hurt > 1 ? 'en' : ''}` : R ? `Regeln S. ${printed(R.page)}` : ''}</small>`,
    `<div class="pl-trauma">${head}${CgTrauma.html(PS(), I, { printed })}</div>`, mortal || T.dead);
}
/* ---------------- folding parts of a block (open state kept in this browser) ---------------- */
const LS_FOLD = 'netrun-cg:folds';
const folds = (() => { try { return JSON.parse(localStorage.getItem(LS_FOLD)) || {}; } catch { return {}; } })();
/** force: open regardless, e.g. the death save while mortally wounded. */
/** force: open regardless; dflt: open until the user decides otherwise. */
const fold = (key, head, body, force, dflt, cls = '') => `<details class="pl-fold ${cls}" data-fold="${key}" ${force || (key in folds ? folds[key] : dflt) ? 'open' : ''}><summary>${head}</summary><div class="pl-fold-b">${body}</div></details>`;
// only a click on the heading counts (an automatic open, e.g. while mortally wounded, is not remembered)
document.addEventListener('click', (e) => {
  const d = e.target.closest?.('.pl-fold > summary')?.parentElement;
  if (!d) return;
  folds[d.dataset.fold] = !d.open; // read before the browser toggles it
  try { localStorage.setItem(LS_FOLD, JSON.stringify(folds)); } catch { /* private mode */ }
});
function deathRoll() {
  const R = CgTrauma.rules(info());
  CgTrauma.roll(PS(), { info: info(), value: derived().death, title: `${S.handle || S.name || 'Charakter'}: Traumaprobe`, page: R && printed(R.page),
    onDone: (ok) => pdone(ok ? 'Traumaprobe geschafft.' : 'Traumaprobe gescheitert.') });
}
function critRoll(loc) {
  const I = info(), T = CgTrauma.tables(I)[loc];
  const ok = CgTrauma.rollCrit(PS(), { info: I, loc, title: `${S.handle || S.name || 'Charakter'}: ${T?.title || 'Kritische Verletzung'}`, page: T && printed(T.page),
    onDone: (row, bonus) => {
      if (!row) return;
      if (bonus) hpSet(hpNow() - bonus);
      pdone(`${row.name}${bonus ? `: ${bonus} Bonusschaden direkt auf die TP` : ''}.`);
    } });
  if (!ok && T) toast('Alle Verletzungen dieser Tabelle sind schon eingetragen.', true);
}
function renderPlay() {
  const p = PS();
  const d = derived();
  const hp = hpNow(), max = hpMax();
  const w = woundState();
  const state = !w ? ['ok', 'Unverletzt'] : w.key === 'toedlich' ? ['dead', w.name] : w.key === 'schwer' ? ['hurt', w.name] : ['ok', w.name];
  const r = role();
  const weapons = S.inv.filter((x) => x.cat === 'weapon' && x.eq);
  const armor = S.inv.filter((x) => x.cat === 'armor' && x.eq);

  // left column: hit points first, then name and stats, the checks right below them
  const status = `
    <section class="cgc pl-hp">
      <div class="pl-head">${S.pic ? picHTML('sm') : ''}
        <div class="pl-name">${S.logo ? logoHTML('sm') : ''}<b>${esc(S.handle || S.name || 'Ohne Namen')}</b>${S.handle && S.name ? `<span>${esc(S.name)}</span>` : ''}<small>${esc(r.name)} · ${esc(r.ability || '')} ${roleRank()}</small></div>
        <small class="pl-wound st-${state[0]}">${state[1]}</small></div>
      <div class="hp-line"><button class="mini" data-act="hp" data-d="-1" title="1 TP Schaden" aria-label="1 TP Schaden">−</button>
        <div class="hpbar st-${state[0]}" title="Trefferpunkte"><i style="width:${Math.max(0, Math.min(100, hp / max * 100))}%"></i><b>${hp} / ${max} TP</b></div>
        <button class="mini" data-act="hp" data-d="1" title="1 TP heilen" aria-label="1 TP heilen">+</button></div>
      <p class="cgn">Schwer verwundet unter ${Math.ceil(max / 2)} TP · Traumaprobe ${d.death}</p>
      ${fold('hp', 'Schaden, Heilen &amp; Treffer', `
        <div class="frow"><input class="field sm" type="number" min="0" id="hpAmt" placeholder="Wert" aria-label="Wert">
          <button class="btn" data-act="hp-dmg">Schaden</button><button class="btn" data-act="hp-heal">Heilen</button></div>
        <div class="frow hit"><span>Treffer auf</span><select class="field sm" id="hitZone"><option>Körper</option><option>Kopf</option></select>
          <button class="btn" data-act="hp-hit" title="Schaden minus SW der Panzerung an dieser Stelle; durchgehender Schaden am Kopf zählt doppelt; die Panzerung verliert 1 SW">Treffer einstecken</button></div>`)}
      ${traumaHTML()}</section>
    <section class="cgc pl-id">
      <div class="ministats">${STATS.map(statChip).join('')}</div>
      <div class="frow pl-luck"><span class="lbl">Glück</span><button class="mini" data-act="luck" data-d="-1" aria-label="1 Glück ausgeben">−</button><b class="big">${luckNow()}</b><small>/ ${luckMax()}</small><button class="mini" data-act="luck" data-d="1" aria-label="1 Glück zurück">+</button>
        <button class="link" data-act="luck-reset">Auffüllen (neue Sitzung)</button></div>
      ${modsHTML()}</section>
    ${probesHTML()}`;

  const wcard = (it) => {
    const b = weaponBase(it);
    const rr = rangeRow(it);
    const pen = b.mods.reduce((a, m) => a + m.value, 0);
    return `<article class="wcard">
      <header data-item="inv:${it.id}" title="Doppelklick: Beschreibung aus dem Buch"><h4>${esc(it.name)}</h4><small>${esc(it.skill || '–')} · ${b.att}${pen ? ` ${pen}` : ''}</small></header>
      <div class="wstats"><span>Basis<b>${b.base}</b></span><span>Schaden<b>${esc(it.dmg || '–')}</b></span><span>AF<b>${it.rof || 1}</b></span>
        ${it.mag > 0 ? `<span class="${it.loaded <= 0 ? 'bad' : ''}">Magazin<b>${it.loaded ?? 0}/${it.mag}</b></span>` : ''}
        ${it.mag > 0 && it.loadedType ? `<span class="ammo-t">Munition<b>${esc(it.loadedType)}</b></span>` : ''}</div>
      ${it.extra && !/^keine$/i.test(it.extra) ? `<p class="cgn">${esc(it.extra)}</p>` : ''}
      ${rr ? `<p class="cgn">Reichweite: ${rr.t.dists.map((dd, i) => (rr.r.dvs[i] != null ? `${dd} SG ${rr.r.dvs[i]}` : '')).filter(Boolean).join(' · ')}</p>` : ''}
      <div class="frow"><button class="btn btn-hot" data-act="w-attack" data-id="${it.id}">Angriff</button><button class="btn" data-act="w-dmg" data-id="${it.id}">Schaden</button>
        ${it.mag > 0 ? `<button class="btn" data-act="w-reload" data-id="${it.id}">Nachladen</button>` : ''}</div></article>`;
  };
  const acard = (slot) => {
    const a = armorAt(slot);
    if (!a && slot === 'Schild') return '';
    return `<div class="acard ${a ? '' : 'none'}" ${a ? `data-item="inv:${a.id}" title="Doppelklick: Beschreibung aus dem Buch"` : ''}><span class="slot">${slot}</span>${a ? `<b>${esc(a.name)}</b>
      <div class="spbar"><i style="width:${a.sp ? (a.spNow / a.sp * 100) : 0}%"></i><span>SW ${a.spNow ?? 0} / ${a.sp ?? 0}</span></div>
      ${parseMalus(a.pen).stats.REF ? `<small class="bad">${esc(a.pen)}</small>` : ''}
      <div class="frow"><button class="mini" data-act="a-abl" data-id="${a.id}" title="Panzerung abtragen (−1 SW)">−1</button><button class="link" data-act="a-fix" data-id="${a.id}">Reparieren</button></div>` : '<span class="muted">keine Panzerung</span>'}</div>`;
  };
  const equipped = `
    <section class="cgc"><h3>Ausgerüstete Waffen<small>${weapons.length}</small></h3>
      ${weapons.map(wcard).join('') || '<p class="muted">Keine Waffe ausgerüstet. Im Inventar mit ⏻ ausrüsten.</p>'}</section>
    <section class="cgc"><h3>Panzerung</h3>
      <div class="acards">${SLOTS.map(acard).join('')}</div>
      ${armor.length > 3 ? '<p class="cgn">Pro Trefferzone zählt nur die Panzerung mit dem höchsten SW.</p>' : ''}</section>
    ${diceToolHTML()}
    ${humHTML(true)}`;

  const shown = S.inv.filter((x) => PUI.filter === 'all' || invTab(x) === PUI.filter);
  const L = lockedPlay();
  const row = (it) => {
    const open = PUI.open.has(it.id) && !L;
    const canEq = it.cat === 'weapon' || it.cat === 'armor' || isDeck(it);
    const c = catOf(it);
    return `<div class="inv-row ${it.eq ? 'eq' : ''} ${it.qty <= 0 ? 'empty' : ''}" data-item="inv:${it.id}">
      ${canEq ? `<button class="eqbtn ${it.eq ? 'on' : ''}" data-act="inv-eq" data-id="${it.id}" title="${it.eq ? 'Ablegen' : 'Ausrüsten'}" aria-pressed="${!!it.eq}">⏻</button>` : '<span class="eqbtn ghost"></span>'}
      <span class="inv-name" title="Doppelklick: Beschreibung aus dem Buch">${esc(it.name)}${c ? '' : ' <i class="own" title="Eigener Gegenstand, nicht im Buch gefunden">eigen</i>'}${it.cat === 'cyber' && it.hl !== '' && it.hl != null ? ` <small>−${it.hl} MEN</small>` : ''}${it.cat === 'ammo' && it.ref ? ` <small>${esc(it.ref)}</small>` : ''}</span>
      <div class="qty"><button class="mini" data-act="inv-qty" data-id="${it.id}" data-d="-1">−</button><input class="field sm" type="number" min="0" value="${it.qty}" data-inv="${it.id}:qty" aria-label="Anzahl"><button class="mini" data-act="inv-qty" data-id="${it.id}" data-d="1">+</button></div>
      <span class="price">${it.price != null && it.price !== '' ? euro(it.price) : ''}</span>
      <button class="mini" data-act="item" data-id="${it.id}" title="Beschreibung und Werte aus dem Buch">ⓘ</button>
      ${L ? '' : `<button class="mini" data-act="inv-open" data-id="${it.id}" title="Bearbeiten" aria-expanded="${open}">✎</button>
      <button class="mini" data-act="inv-del" data-id="${it.id}" title="Entfernen">×</button>`}</div>
      ${open ? `<div class="inv-detail">
        <label class="full">Name<input class="field sm" value="${esc(it.name)}" data-inv="${it.id}:name"></label>
        <label>Kategorie<select class="field sm" data-inv="${it.id}:cat">${INV_CATS.map(([k, n]) => `<option value="${k}" ${it.cat === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        ${it.cat === 'weapon' ? `<label>Fertigkeit<select class="field sm" data-inv="${it.id}:skill"><option value="">–</option>${Object.keys(DB.skillAtt).sort((a, b) => a.localeCompare(b, 'de')).map((k) => `<option ${k === it.skill ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
          <label>Schaden<input class="field sm" value="${esc(it.dmg || '')}" data-inv="${it.id}:dmg" placeholder="z. B. 3W6"></label>
          <label>AF<input class="field sm" type="number" min="1" value="${it.rof || 1}" data-inv="${it.id}:rof"></label>
          <label>Magazin<input class="field sm" type="number" min="0" value="${it.mag || 0}" data-inv="${it.id}:mag"></label>
          <label>Geladen<input class="field sm" type="number" min="0" value="${it.loaded || 0}" data-inv="${it.id}:loaded"></label>
          <label>Munition<input class="field sm" value="${esc(it.ammo || '')}" data-inv="${it.id}:ammo"></label>` : ''}
        ${it.cat === 'armor' ? `<label>Stelle<select class="field sm" data-inv="${it.id}:slot">${SLOTS.map((s) => `<option ${s === it.slot ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
          <label>SW<input class="field sm" type="number" min="0" value="${it.sp || 0}" data-inv="${it.id}:sp"></label>
          <label>SW jetzt<input class="field sm" type="number" min="0" value="${it.spNow ?? it.sp ?? 0}" data-inv="${it.id}:spNow"></label>
          <label>Malus<input class="field sm" value="${esc(it.pen || '')}" data-inv="${it.id}:pen" placeholder="z. B. –2 REF, GES und BEW"></label>` : ''}
        ${it.cat === 'cyber' ? `<label>MEN-Verlust<input class="field sm" type="number" min="0" value="${esc(it.hl ?? '')}" data-inv="${it.id}:hl"></label>
          <label>Würfel<input class="field sm" value="${esc(it.hlRoll || '')}" data-inv="${it.id}:hlRoll" placeholder="z. B. 2W6"></label>` : ''}
        <label>Preis<input class="field sm" type="number" min="0" value="${esc(it.price ?? '')}" data-inv="${it.id}:price"></label>
        <label class="full">Notiz<input class="field sm" value="${esc(it.note || '')}" data-inv="${it.id}:note"></label>
        ${it.ref ? `<p class="cgn full">Werte aus dem Buch: ${esc(it.ref)}${it.page ? `, S. ${printed(it.page)}` : ''}</p>` : ''}
      </div>` : ''}`;
  };
  const counts = Object.fromEntries(INV_TABS.map(([k]) => [k, S.inv.filter((x) => invTab(x) === k).length]));
  const inventory = `
    <section class="cgc pl-inv"><h3>Inventar<small>${S.inv.length} Einträge</small>${L ? '' : '<button class="link" data-act="inv-reset" title="Inventar aus der Startausrüstung neu aufbauen">Startausrüstung</button>'}</h3>
      <button class="wallet" data-act="money-open" title="Einnahme oder Ausgabe buchen, Buchungen ansehen">
        <span class="wl">Eurobucks</span><b class="eddies">${euro(p.money)}</b>${p.log[0] ? `<small class="${p.log[0].d < 0 ? 'neg' : 'pos'}">${p.log[0].d > 0 ? '+' : ''}${euro(p.log[0].d)} ${esc(p.log[0].note)}</small>` : '<small>Klicken zum Buchen</small>'}</button>
      <div class="tabs inv-tabs">${[['all', 'Alle']].concat(INV_TABS).filter(([k]) => k === 'all' || counts[k]).map(([k, n]) => `<button class="${PUI.filter === k ? 'on' : ''}" data-act="inv-filter" data-f="${k}">${n}${k !== 'all' ? ` <small>${counts[k]}</small>` : ''}</button>`).join('')}</div>
      ${L ? '' : `<div class="inv-add">
        <input class="field" id="addName" list="catList" placeholder="Gegenstand aus dem Buch oder eigener Name" aria-label="Neuer Gegenstand">
        <input class="field sm" type="number" min="1" value="1" id="addQty" aria-label="Anzahl">
        <button class="btn" data-act="inv-add">Hinzufügen</button><button class="btn" data-act="inv-buy" title="Preis aus dem Buch vom Geld abziehen">Kaufen</button>
        ${catDatalist('catList')}
      </div>`}
      <p class="cgn">Doppelklick auf einen Gegenstand zeigt Beschreibung, Werte und Seite aus dem Buch.</p>
      <div class="inv-list">${INV_TABS.filter(([k]) => shown.some((x) => invTab(x) === k)).map(([k, n]) => `<h4>${n}</h4>${shown.filter((x) => invTab(x) === k).map(row).join('')}`).join('') || '<p class="muted">Leer.</p>'}</div>
    </section>`;

  const deckIt = S.inv.find((x) => isDeck(x) && x.eq);
  const roleTab = typeof hasRoleTab === 'function' && hasRoleTab();
  const pane = PUI.pane === 'life' ? 'life' : deckIt && PUI.pane === 'deck' ? 'deck' : roleTab && PUI.pane === 'role' ? 'role' : 'inv';
  const tab = (p, name, n) => `<button role="tab" class="${pane === p ? 'on' : ''}" aria-selected="${pane === p}" data-act="pane" data-p="${p}">${name}${n != null ? ` <small>${n}</small>` : ''}</button>`;
  const tabs = `<div class="pane-tabs" role="tablist">${tab('inv', 'Inventar', S.inv.length)}${deckIt ? tab('deck', 'Cyberdeck', `${deckUsed(deckIt)}/${deckSlots(deckIt).total}`) : ''}${roleTab ? tab('role', esc(abilityOf().name)) : ''}${tab('life', 'Lebensweg')}</div>`;
  const mn = (i, t) => { const e = $('#mnav' + i); if (e) e.textContent = t; };
  mn(0, `TP ${hp}/${max}`); mn(1, `${weapons.length} Waffe${weapons.length === 1 ? '' : 'n'}`); mn(2, `${euro(p.money)}${deckIt ? ' · Deck' : ''}`);
  $('#playView').innerHTML = `<div class="pl-col">${status}</div><div class="pl-col">${equipped}</div><div class="pl-col">${tabs}${pane === 'deck' ? deckHTML(deckIt) : pane === 'role' ? roleHTML() : pane === 'life' ? storyHTML() : inventory}</div>`;
  filterProbes();
}
const catDatalist = (id) => `<datalist id="${id}">${catalog().map((c) => `<option value="${esc(c.name)}">${esc(KIND_NAMES[c.kind] || catName(c.cat))}${c.price != null ? ' · ' + euro(c.price) : ''}${c.cat === 'cyber' && c.hl ? ` · −${c.hl} MEN` : ''}</option>`).join('')}</datalist>`;
/** Switch "gelernt" beside the title: only learned skills (kept in this browser). */
const LS_LEARNED = 'netrun-cg:probes-learned';
const learnedOnly = () => { try { return localStorage.getItem(LS_LEARNED) !== '0'; } catch { return true; } }; // on by default
function filterProbes() {
  const q = letters(PUI.q), lo = learnedOnly();
  let n = 0;
  $$('#probeList .pr-grp').forEach((d) => {
    if (d.dataset.was == null) d.dataset.was = d.open ? '1' : '';
    let k = 0;
    d.querySelectorAll('tbody tr').forEach((b) => { const hit = (!q || b.dataset.q.includes(q)) && !(lo && b.classList.contains('untrained')); b.hidden = !hit; k += hit; });
    n += k;
    d.hidden = (!!q || lo) && !k;
    d.open = q ? k > 0 : !!d.dataset.was; // searching opens the groups with hits; clearing restores them
    if (!q) delete d.dataset.was;
  });
  const none = $('#probeList + .none');
  if (none) none.hidden = n > 0;
}

/* ---------------- modal (item details, reload) ---------------- */
let modalEl = null, modalActs = {};
function modal(title, body, foot, acts = {}) {
  if (!modalEl) {
    modalEl = document.createElement('div');
    modalEl.className = 'cgm';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    document.body.appendChild(modalEl);
    modalEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-m]');
      if (b) { const fn = modalActs[b.dataset.m]; if (b.dataset.m === 'close') closeModal(); else if (fn) fn(b, e); return; }
      if (e.target === modalEl) closeModal();
    });
    modalEl.addEventListener('input', (e) => modalActs.input?.(e.target, e));
    modalEl.addEventListener('change', (e) => modalActs.change?.(e.target, e));
    document.addEventListener('keydown', (e) => {
      if (!modalEl || modalEl.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
      if (e.key === 'Enter' && modalActs.enter && e.target.closest('.cgm')) { e.preventDefault(); modalActs.enter(); }
    });
  }
  modalActs = acts;
  modalEl.setAttribute('aria-label', title);
  modalEl.innerHTML = `<div class="cgm-box"><header><span>${esc(title)}</span><button class="ck-x" data-m="close" aria-label="Schließen">×</button></header>
    <div class="cgm-body">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</div>`;
  modalEl.hidden = false;
  (modalEl.querySelector('[autofocus]') || modalEl.querySelector('footer .btn-hot') || modalEl.querySelector('.ck-x')).focus({ preventScroll: true });
}
function closeModal() { if (modalEl) modalEl.hidden = true; }

/** Detail view: what the book says about an item, with its values and pages. */
function openItem(ref) {
  const i = ref.indexOf(':');
  const kind = ref.slice(0, i), id = ref.slice(i + 1);
  let it = null, c = null;
  if (kind === 'inv') { PS(); it = inv(id); if (!it) return; c = catOf(it) || catFind(it.name, [it.cat]); }
  else if (kind === 'cat') c = catalog()[+id];
  else if (kind === 'name') { const [k, ...rest] = id.split(':'); const n = rest.join(':'); c = catFind(n, k ? k.split(',') : null); it = { name: n, cat: c?.cat || k.split(',')[0] || 'gear' }; }
  if (!it && !c) return;
  const x = { ...(c || {}), ...(it || {}) };
  const cat = x.cat || c?.cat;
  const kv = [];
  const add = (k, v) => { if (v !== '' && v != null && v !== false) kv.push(`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`); };
  if (cat === 'weapon') {
    add('Fertigkeit', x.skill); add('Schaden', x.dmg); add('AF', x.rof); add('Hände', c?.hands);
    if (x.mag) add('Magazin', `${x.mag}${x.ammo ? ` (${x.ammo})` : ''}`);
    if (c) add('Verbergen', c.hide ? 'ja' : 'nein');
    add('Besonderheiten', x.extra && !/^keine$/i.test(x.extra) ? x.extra : '');
    const rr = rangeRow(x);
    if (rr) add('Reichweite (SG)', rr.t.dists.map((dd, k) => (rr.r.dvs[k] != null ? `${dd}: ${rr.r.dvs[k]}` : '')).filter(Boolean).join(' · '));
  }
  if (cat === 'armor') { add('Schutzwert', x.sp != null ? `SW ${x.sp}` : ''); add('Malus', x.pen); add('Stelle', x.slot); if (c?.shield) add('TP des Schilds', c.shield); }
  if (cat === 'cyber') { add('Menschlichkeitsverlust', x.hl !== '' && x.hl != null ? `${x.hl}${(x.hlRoll || c?.hlRoll) ? ` (${x.hlRoll || c.hlRoll})` : ''}` : '?'); add('Einbau', c?.inst); }
  if (c?.kind === 'program') {
    add('Klasse', c.cls || c.group);
    if (c.per != null) { add('Wahrnehmung (WAH)', c.per); add('Tempo (TEM)', c.spd); }
    add('Angriff (ANG)', c.atk); add('Verteidigung (VER)', c.def); add('Integrität (ITG)', c.rez);
    add('Slots', /schwarz/i.test(c.cls || c.group || '') ? 2 : 1);
  }
  if (c?.kind === 'hardware') add('Slots', c.size || 1);
  if (cat === 'ammo') { const t = c?.cat === 'ammo' ? c : ammoType(x.name); add('Munitionsart', t?.name); add('Verfügbar für', t?.fits); }
  add('Preis', x.price != null && x.price !== '' ? `${euro(x.price)}${c?.cost ? ` (${c.cost})` : ''}` : '');
  if (it?.qty != null) add('Anzahl', it.qty);
  add('Notiz', it?.note);
  const pages = c ? [...new Set([c.descPage, ...(c.pages || [c.page])].filter(Boolean))] : [];
  const desc = c?.desc || (cat === 'ammo' ? ammoType(x.name)?.desc : '') || '';
  const sub = [KIND_NAMES[c?.kind] || catName(cat), c?.group].filter(Boolean).join(' · ');
  const body = `<p class="cgm-sub">${esc(sub)}${c && c.name !== x.name ? ` · im Buch: <b>${esc(c.name)}</b>` : ''}</p>
    ${kv.length ? `<dl class="cgm-kv">${kv.join('')}</dl>` : ''}
    ${desc ? `<div class="cgm-desc">${esc(desc)}</div>` : `<p class="muted">${c ? 'Im Buch steht zu diesem Gegenstand keine Beschreibung.' : 'Eigener Gegenstand: nicht in den Listen des Buchs gefunden.'}</p>`}
    ${pages.length ? `<p class="cgm-pages">Buch ${pages.map((p) => `<b>S. ${printed(p)}</b>`).join(', ')}${c?.descPage ? ` · Beschreibung auf S. ${printed(c.descPage)}` : ''}</p>` : ''}`;
  const acts = {};
  let foot = '';
  if (kind === 'inv' && !lockedPlay()) {
    foot += `<button class="btn" data-m="edit">Bearbeiten</button>`;
    acts.edit = () => { closeModal(); S.view = 'play'; PUI.open.add(it.id); done(); };
  }
  if (kind !== 'inv' && c && S.wiz != null && S.wiz === STEPS.findIndex((s) => s[0] === 'gear') && !S.locked) {
    foot += `<button class="btn btn-hot" data-m="shop">Zur Einkaufsliste</button>`;
    acts.shop = () => { closeModal(); shopAdd(c); };
  }
  modal(it?.name || c.name, body, foot, acts);
}

/** Reload dialog: pick the ammunition from the inventory, its type from the book, or type your own. */
function openReload(it) {
  const types = catalog().filter((c) => c.cat === 'ammo');
  const ammo = S.inv.filter((a) => a.cat === 'ammo' && a.qty > 0);
  const fits = ammo.filter((a) => ammoFits(a, it));
  const pre = fits[0] || null;
  const typeOf = (a) => (a ? (ammoType(a.name)?.name || a.ref || '') : '');
  PUI.reload = { id: it.id, src: pre ? pre.id : '', type: typeOf(pre) || it.loadedType || types[0]?.name || '', own: '' };
  const R = PUI.reload;
  const draw = () => {
    const src = R.src ? inv(R.src) : null;
    const t = types.find((x) => x.name === R.type);
    const type = R.type === '*' ? R.own : R.type;
    const swap = (it.loaded || 0) > 0 && it.loadedType && type && type !== it.loadedType;
    const need = swap ? it.mag : it.mag - (it.loaded || 0);
    const got = src ? Math.min(src.qty, need) : need;
    const body = `<p class="cgm-sub">${esc(it.name)} · Magazin <b>${it.loaded || 0}/${it.mag}</b>${it.loadedType ? ` (${esc(it.loadedType)})` : ''}${it.ammo ? ` · Kaliber ${esc(it.ammo)}` : ''}</p>
      <label class="cgm-f">Aus dem Inventar<select class="field" data-r="src">
        ${ammo.map((a) => `<option value="${a.id}" ${a.id === R.src ? 'selected' : ''}>${esc(a.name)} (${a.qty})${ammoFits(a, it) ? '' : ' – passt evtl. nicht'}</option>`).join('')}
        <option value="" ${!R.src ? 'selected' : ''}>Nichts abziehen (Munition frei eintragen)</option></select></label>
      <label class="cgm-f">Munitionsart<select class="field" data-r="type">${types.map((x) => `<option ${x.name === R.type ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="*" ${R.type === '*' ? 'selected' : ''}>Eigene Munitionsart …</option></select></label>
      ${R.type === '*' ? `<label class="cgm-f">Eigene Munitionsart<input class="field" data-r="own" value="${esc(R.own)}" placeholder="z. B. Hohlspitz" autofocus></label>` : ''}
      ${t ? `<div class="cgm-desc">${t.fits ? `<b>Verfügbar für:</b> ${esc(t.fits)}. ` : ''}${esc((t.desc || '').replace(/^Preis:[^•]*•?\s*(Verfügbare Munitionsarten\s*:[^.]*\.)?\s*/, ''))}${t.descPage ? ` <small>S. ${printed(t.descPage)}</small>` : ''}</div>` : ''}
      <p class="cgn">${swap ? `Wechsel der Munitionsart: die ${it.loaded} Schuss ${esc(it.loadedType)} kommen zurück ins Inventar, dann wird ein volles Magazin geladen. ` : ''}${src ? `${got} Schuss aus „${esc(src.name)}“.` : `${need} Schuss ohne Abzug aus dem Inventar.`}</p>`;
    modal(`Nachladen: ${it.name}`, body, '<button class="btn" data-m="close">Abbrechen</button><button class="btn btn-hot" data-m="ok">Nachladen</button>', acts);
  };
  const acts = {
    change: (el) => {
      if (el.dataset.r === 'src') { R.src = el.value; const a = inv(R.src); if (a && ammoType(a.name)) R.type = ammoType(a.name).name; draw(); }
      if (el.dataset.r === 'type') { R.type = el.value; draw(); if (R.type === '*') modalEl.querySelector('[data-r="own"]')?.focus(); }
    },
    input: (el) => { if (el.dataset.r === 'own') R.own = el.value; },
    enter: () => acts.ok(),
    ok: () => {
      const type = (R.type === '*' ? R.own.trim() : R.type) || it.loadedType || '';
      const src = R.src ? inv(R.src) : null;
      if ((it.loaded || 0) > 0 && it.loadedType && type !== it.loadedType) {
        // unload the old rounds into their inventory entry (or a new one)
        const back = (it.loadedSrc && inv(it.loadedSrc)) || S.inv.find((a) => a.cat === 'ammo' && (ammoType(a.name)?.name || a.name) === it.loadedType && ammoFits(a, it));
        if (back) back.qty = (+back.qty || 0) + it.loaded;
        else S.inv.push({ id: uid(), name: `${it.loadedType} (${it.name})`, qty: it.loaded, cat: 'ammo', note: '', eq: false, src: 'own', ref: types.find((x) => x.name === it.loadedType)?.name });
        it.loaded = 0;
      }
      const need = it.mag - (it.loaded || 0);
      if (need <= 0) { closeModal(); return toast('Magazin ist voll.'); }
      const got = src ? Math.min(+src.qty || 0, need) : need;
      if (src) src.qty -= got;
      it.loaded = (it.loaded || 0) + got;
      it.loadedType = type;
      it.loadedSrc = src ? src.id : null;
      closeModal();
      pdone(`${got} Schuss ${type || ''} geladen.`);
    },
  };
  draw();
}

/** Eurobucks dialog: amount first, then what for; income or expense; the last bookings below. */
function openMoney() {
  const p = PS();
  const body = `<p class="cgm-sub">Kontostand <b class="eddies">${euro(p.money)}</b> · Startgeld ${euro(startMoney())}</p>
    <div class="cgm-money">
      <label class="cgm-f">Betrag<input class="field" type="number" min="0" step="1" inputmode="numeric" data-mo="amt" autofocus placeholder="0"></label>
      <label class="cgm-f">Wofür?<input class="field" data-mo="note" placeholder="z. B. Munition, Auftrag, Miete"></label>
    </div>
    <ul class="ledger">${p.log.map((l, i) => `<li><b class="${l.d < 0 ? 'neg' : 'pos'}">${l.d > 0 ? '+' : ''}${euro(l.d)}</b> ${esc(l.note)}<small>${new Date(l.t).toLocaleDateString('de-DE')}</small>
      <button class="mini" data-m="undo" data-i="${i}" title="Buchung rückgängig machen">×</button></li>`).join('') || '<li class="muted">Noch keine Buchungen.</li>'}</ul>`;
  const book = (sign) => {
    const v = Math.max(0, Math.round(+(modalEl.querySelector('[data-mo="amt"]').value || 0)));
    if (!v) { toast('Erst einen Betrag eintragen.', true); modalEl.querySelector('[data-mo="amt"]').focus(); return; }
    tx(v * sign, modalEl.querySelector('[data-mo="note"]').value.trim());
    closeModal();
    pdone(`${sign > 0 ? '+' : '−'}${euro(v)} gebucht.`);
  };
  modal('Eurobucks', body, `<button class="btn" data-m="in">+ Einnahme</button><button class="btn btn-hot" data-m="out">− Ausgabe</button>`, {
    in: () => book(1),
    out: () => book(-1),
    enter: () => {
      const a = document.activeElement;
      if (a?.dataset.mo === 'amt') modalEl.querySelector('[data-mo="note"]').focus();
      else book(-1);
    },
    undo: (b) => {
      const l = p.log[+b.dataset.i];
      if (!l || !confirm(`Buchung ${l.d > 0 ? '+' : ''}${euro(l.d)} ${l.note} rückgängig machen?`)) return;
      p.money = Math.round((+p.money || 0) - l.d);
      p.log.splice(+b.dataset.i, 1);
      save();
      openMoney();
      renderPlay();
    },
  });
}

/* ---------------- actions ---------------- */
const amt = (sel) => Math.max(0, Math.round(+($(sel)?.value || 0)));
function hpSet(v) {
  const was = hpNow();
  PS().hp = Math.max(-99, Math.min(hpMax(), v));
  if (was < 1 && hpNow() >= 1) CgTrauma.stabilise(PS()); // stabilised: the death save penalty starts over
}
const pdone = (msg) => {
  save();
  if (S.view !== 'play' || S.wiz != null) return renderAll(), msg && toast(msg);
  const sc = $$('#playView .pl-col').map((c) => c.scrollTop);
  renderPlay();
  $$('#playView .pl-col').forEach((c, i) => { c.scrollTop = sc[i] || 0; });
  if (msg) toast(msg);
};
/** Actions that change the inventory itself; refused while the character is locked. */
['inv-del', 'inv-reset', 'inv-add', 'inv-buy', 'inv-open', 'hl-roll', 'sh-inv-add', 'sh-inv-del'].forEach((a) => LOCKED_ACTS.add(a));
Object.assign(A, {
  hp: (el) => { hpSet(hpNow() + +el.dataset.d); pdone(); },
  'hp-dmg': () => { const v = amt('#hpAmt'); if (v) { hpSet(hpNow() - v); pdone(`${v} Schaden genommen.`); } },
  'hp-heal': () => { const v = amt('#hpAmt'); if (v) { hpSet(hpNow() + v); pdone(`${v} TP geheilt.`); } },
  'hp-hit': () => {
    const v = amt('#hpAmt');
    if (!v) return toast('Erst den Schaden eintragen.', true);
    const zone = $('#hitZone').value;
    const a = armorAt(zone) || (zone === 'Körper' ? armorAt('Schild') : null);
    const sw = a ? (+a.spNow || 0) : 0;
    let through = Math.max(0, v - sw);
    if (through > 0 && a) a.spNow = Math.max(0, (+a.spNow || 0) - 1);
    const mult = zone === 'Kopf' ? CgTrauma.headMult(PS(), info()) || 2 : 1;
    through *= mult;
    const mortal = hpNow() < 1;
    hpSet(hpNow() - through);
    pdone(through ? `${through} Schaden geht durch${mult > 2 ? ` (Kopf ×${mult})` : ''}${a ? ` (SW ${sw}, Panzerung −1)` : ''}.` : `Die Panzerung hält (SW ${sw}).`);
    if (mortal && CgTrauma.ready(info())) {
      // "Tödlich Verwundete Charaktere erleiden immer eine Kritische Verletzung … steigt ihr Traumaprobenmalus"
      CgTrauma.hit(PS(), info());
      save();
      critRoll(zone === 'Kopf' ? 'head' : 'body');
    }
  },
  'tr-save': () => deathRoll(),
  'tr-reset': () => { const T = CgTrauma.state(PS()); T.pen = 0; T.dead = false; pdone(); },
  'tr-crit': (el) => critRoll(el.dataset.loc),
  'tr-del': (el) => { CgTrauma.remove(PS(), +el.dataset.i); pdone(); },
  'tr-add': (el) => { const [loc, roll] = el.value.split(':'); if (!loc) return; CgTrauma.add(PS(), loc, +roll); pdone(); },
  luck: (el) => { PS().luck = Math.max(0, Math.min(luckMax(), luckNow() + +el.dataset.d)); pdone(); },
  'luck-reset': () => { PS().luck = null; pdone('Glück aufgefüllt.'); },
  sit: (el) => { PS().mod = (+PS().mod || 0) + +el.dataset.d; pdone(); },
  'sit-reset': () => { PS().mod = 0; pdone(); },
  'money-open': () => openMoney(),
  hum: (el) => {
    const v = amt('#humAmt');
    if (!v) return toast('Erst einen Wert eintragen.', true);
    PS().hum.unshift({ t: Date.now(), d: v * +el.dataset.s, note: $('#humNote').value.trim() || (+el.dataset.s > 0 ? 'Therapie' : 'Verlust') });
    pdone(`Menschlichkeit ${+el.dataset.s > 0 ? '+' : '−'}${v}.`);
  },
  'hum-del': (el) => { PS().hum.splice(+el.dataset.i, 1); pdone(); },
  'hl-roll': (el) => {
    const it = inv(el.dataset.id);
    const dice = lossDice(it?.hlRoll);
    if (!dice) return;
    CgCheck.run({ title: `Menschlichkeitsverlust: ${it.name}`, dice, label: 'VERLUST', unit: 'MV',
      note: 'Der gewürfelte Wert ersetzt den festen Wert aus der Tabelle.', onResult: (v) => { it.hl = v; it.hlRolled = true; pdone(); } });
  },
  'quick-check': (el) => check(el.dataset.k),
  'dice-set': (el) => { Object.assign(PS().diceTool, { n: +el.dataset.n, s: +el.dataset.s }); save(); syncDice(); },
  'prot-clear': () => { PS().prot = []; ROLL_NEXT.clear(); save(); renderProt(); },
  'roll-next': (el) => { const n = ROLL_NEXT.get(+el.dataset.t); if (n) { ROLL_NEXT.delete(+el.dataset.t); n.run(); renderProt(); } },
  'dice-roll': () => {
    const d = PS().diceTool;
    const n = Math.max(1, Math.min(20, Math.round(+d.n) || 1)), sd = Math.max(2, Math.min(100, Math.round(+d.s) || 10)), plus = Math.max(-50, Math.min(50, Math.round(+d.plus) || 0));
    Object.assign(d, { n, s: sd, plus });
    save();
    rollDice(n, sd, plus);
  },
  'w-attack': (el) => attack(inv(el.dataset.id)),
  'w-dmg': (el) => damageRoll(inv(el.dataset.id)),
  'w-reload': (el) => { const it = inv(el.dataset.id); if ((+it.loaded || 0) >= (+it.mag || 0) && !S.inv.some((a) => a.cat === 'ammo')) return toast('Magazin ist voll.'); openReload(it); },
  'a-abl': (el) => { const a = inv(el.dataset.id); a.spNow = Math.max(0, (+a.spNow || 0) - 1); pdone(); },
  'a-fix': (el) => { const a = inv(el.dataset.id); a.spNow = a.sp; pdone('Panzerung repariert.'); },
  'inv-eq': (el) => {
    const it = inv(el.dataset.id);
    it.eq = !it.eq;
    if (isDeck(it) && it.eq) { S.inv.forEach((x) => { if (x !== it && isDeck(x)) x.eq = false; }); deckSync(); }
    pdone(isDeck(it) ? (it.eq ? `${it.name} ausgerüstet: Reiter „Cyberdeck“ neben dem Inventar.` : `${it.name} abgelegt.`) : '');
  },
  pane: (el) => { PUI.pane = el.dataset.p; pdone(); },
  // mobile: one column of the play view at a time, picked in the bottom bar
  mcol: (el) => {
    const c = el.dataset.c;
    $('#playView').dataset.col = c;
    $$('#mnav button').forEach((b) => { b.classList.toggle('on', b.dataset.c === c); b.toggleAttribute('aria-current', b.dataset.c === c); });
    window.scrollTo({ top: 0 });
  },
  'inv-qty': (el) => { const it = inv(el.dataset.id); it.qty = Math.max(0, (+it.qty || 0) + +el.dataset.d); pdone(); },
  'inv-open': (el) => { const id = el.dataset.id; if (PUI.open.has(id)) PUI.open.delete(id); else PUI.open.add(id); pdone(); },
  'inv-del': (el) => { const it = inv(el.dataset.id); if (!confirm(`„${it.name}“ aus dem Inventar entfernen?`)) return; S.inv = S.inv.filter((x) => x !== it); pdone(); },
  'inv-filter': (el) => { PUI.filter = el.dataset.f; pdone(); },
  'inv-add': () => addItem(false),
  'sh-inv-add': () => addItem(false, 'sh'),
  'sh-inv-del': (el) => { S.inv = S.inv.filter((x) => x.id !== el.dataset.id); keep(); },
  'inv-buy': () => addItem(true),
  'inv-reset': () => {
    if (!confirm('Inventar aus der Startausrüstung neu aufbauen? Alle Änderungen am Inventar gehen verloren. Geld und TP bleiben.')) return;
    S.inv = buildInventory();
    S.invSig = invSig(S.inv);
    pdone('Inventar neu aufgebaut.');
  },
  item: (el) => openItem('inv:' + el.dataset.id),
});
function addItem(buy, pre = 'add') {
  const name = $(`#${pre}Name`).value.trim();
  const qty = Math.max(1, amt(`#${pre}Qty`) || 1);
  if (!name) return toast('Erst einen Namen eintragen.', true);
  const exact = catalog().find((c) => c.name.toLowerCase() === name.toLowerCase());
  const it = exact ? (() => { const x = { id: uid(), name: exact.name, qty, cat: exact.cat, note: '', eq: false }; applyCat(x, exact); return x; })() : itemFrom(name, null, qty);
  if (!exact && !it.ref) it.cat = /munition/i.test(name) ? 'ammo' : 'gear';
  it.src = 'own';
  if (buy) {
    if (it.price == null) return toast('Für diesen Gegenstand steht kein Preis im Buch. Mit „Hinzufügen“ eintragen und das Geld unter Eurobucks abziehen.', true);
    if (it.price * qty > PS().money && !confirm(`Das kostet ${euro(it.price * qty)}, du hast ${euro(PS().money)}. Trotzdem kaufen?`)) return;
    tx(-it.price * qty, `${qty > 1 ? qty + '× ' : ''}${it.name}`);
  }
  const same = S.inv.find((x) => x.name === it.name && x.cat === it.cat && (x.cat === 'ammo' || x.cat === 'gear' || x.cat === 'mode'));
  if (same) same.qty = (+same.qty || 0) + qty; else S.inv.push(it);
  if (it.cat === 'weapon' || it.cat === 'armor') it.eq = false;
  (pre === 'add' ? pdone : keep)(buy ? `Gekauft: ${it.name}` : `Hinzugefügt: ${it.name}`);
}

/* ---------------- sheet: the inventory, edited by hand (name, amount, add, remove) ---------------- */
function sheetInvHTML() {
  syncInventory();
  const L = S.locked;
  const row = (x) => `<li ${itemAttr(x.cat, x.name)}>
    <input class="field sm sh-n" data-shinv="${x.id}:name" value="${esc(x.name)}" aria-label="Name" ${L ? 'readonly' : ''}>
    <input class="field sm sh-q" type="number" min="0" data-shinv="${x.id}:qty" value="${+x.qty || 0}" aria-label="Anzahl" ${L ? 'readonly' : ''}>
    ${L ? '' : `<button class="mini" data-act="sh-inv-del" data-id="${x.id}" title="Entfernen" aria-label="Entfernen">×</button>`}</li>`;
  const groups = INV_TABS.map(([k, n]) => {
    const list = S.inv.filter((x) => invTab(x) === k);
    return list.length ? `<div><h4>${n}</h4><ul class="gear sh-inv">${list.map(row).join('')}</ul></div>` : '';
  }).join('');
  return `<div class="gearcols">${groups || '<p class="muted">Leer.</p>'}</div>
    ${L ? '' : `<div class="inv-add">
      <input class="field" id="shName" list="shCat" placeholder="Gegenstand aus dem Buch oder eigener Name" aria-label="Neuer Gegenstand">
      <input class="field sm" type="number" min="1" value="1" id="shQty" aria-label="Anzahl">
      <button class="btn" data-act="sh-inv-add">Hinzufügen</button>${catDatalist('shCat')}</div>`}
    <p class="cgn">Das ist das Inventar der Spielansicht: Namen und Anzahl lassen sich hier frei ändern. Ein Name aus dem Buch bringt dessen Werte mit.</p>`;
}
document.addEventListener('change', (e) => {
  const el = e.target;
  if (!el.dataset.shinv || !S || S.locked) return;
  const [id, f] = el.dataset.shinv.split(':');
  const it = inv(id);
  if (!it) return;
  if (f === 'qty') it.qty = Math.max(0, Math.round(+el.value || 0));
  else {
    const name = el.value.trim();
    if (!name) return keep();
    const c = catalog().find((k) => letters(k.name) === letters(name));
    it.name = c ? c.name : name;
    if (c) { it.cat = c.cat; applyCat(it, c); } else { delete it.ref; }
    if (it.src === 'start') it.src = 'own'; // changed by hand: the starting gear no longer replaces it
  }
  keep();
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.actChange && S) return A[el.dataset.actChange]?.(el, e);
  if (!el.dataset.inv) return;
  const [id, f] = el.dataset.inv.split(':');
  const it = inv(id);
  if (!it) return;
  if (S.locked && f !== 'qty') return renderPlay();
  const num = ['qty', 'rof', 'mag', 'loaded', 'sp', 'spNow', 'hl', 'price'];
  it[f] = num.includes(f) ? (el.value === '' ? (f === 'price' || f === 'hl' ? '' : 0) : Math.max(0, +el.value)) : el.value;
  if (f === 'cat' && (it.cat === 'armor') && !it.slot) Object.assign(it, { slot: 'Körper', sp: it.sp || 0, spNow: it.spNow ?? it.sp ?? 0 });
  if (f === 'sp' && (it.spNow == null || it.spNow > it.sp)) it.spNow = it.sp;
  if (f === 'name' && it.src === 'start') it.src = 'own';
  pdone();
});
document.addEventListener('input', (e) => {
  if (e.target.dataset?.dice && S?.play) { PS().diceTool[e.target.dataset.dice] = e.target.value; save(); document.querySelectorAll(`[data-dice="${e.target.dataset.dice}"]`).forEach((i) => { if (i !== e.target) i.value = e.target.value; }); }
  if (e.target.id === 'probeQ') { PUI.q = e.target.value; filterProbes(); }
  if (e.target.id === 'probeLearned') { try { localStorage.setItem(LS_LEARNED, e.target.checked ? '1' : '0'); } catch { /* private mode */ } filterProbes(); }
});
document.addEventListener('dblclick', (e) => {
  const el = e.target.closest('[data-item]');
  if (!el || !S || e.target.closest('button, input, select, textarea')) return;
  e.preventDefault();
  window.getSelection()?.removeAllRanges();
  openItem(el.dataset.item);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.target.matches?.('#probeList tr[data-act]')) { e.preventDefault(); return e.target.click(); }
  if (e.target.id === 'addName' || e.target.id === 'addQty') { e.preventDefault(); addItem(false); }
  if (e.target.id === 'humAmt' || e.target.id === 'humNote') e.preventDefault();
  if (e.target.dataset?.dice) { e.preventDefault(); A['dice-roll'](); }
});

/* ---------------- protocol (as in SOLO//MODE): rolls and NetMode actions; under the dice tool, also in NetMode ---------------- */
const ROLL_NEXT = new Map(); // follow-up rolls (e.g. damage after an attack), this session only
function protAdd(kind, title, text, next) {
  const p = PS();
  const at = Date.now() + Math.random(); // unique key for a follow-up
  p.prot = [{ at, kind, title, text }, ...(p.prot || [])].slice(0, 200);
  if (next) ROLL_NEXT.set(at, next);
  save();
  renderProt();
}
function protHTML() {
  const list = PS().prot || [];
  const fmt = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' });
  return `<div class="prot-head"><h4>Protokoll</h4>${list.length ? '<button class="link" data-act="prot-clear">Leeren</button>' : ''}</div>
    <ol class="slog prot">${list.map((e) => `<li class="lk-${esc(e.kind)}"><time>${fmt.format(e.at)}</time><b>${esc(e.title)}</b><span>${esc(e.text)}${ROLL_NEXT.has(e.at) ? ` <button class="mini" data-act="roll-next" data-t="${e.at}">${esc(ROLL_NEXT.get(e.at).label)}</button>` : ''}</span></li>`).join('') || '<li class="muted">Noch keine Einträge.</li>'}</ol>`;
}
function renderProt() { const h = protHTML(); document.querySelectorAll('.pl-prot').forEach((el) => { el.innerHTML = h; }); }
document.addEventListener('cg-roll', (e) => {
  const r = e.detail;
  if (!S) return;
  protAdd(r.cls === 'bad' ? 'combat' : 'dice', r.title, `${r.formula} → ${r.res}`, r.next);
});

/** The dice tool (XWX + bonus, quick buttons, protocol below): play view and NetMode show the same one. */
function diceToolHTML() {
  const dt = PS().diceTool || (PS().diceTool = { n: 1, s: 10, plus: 0 });
  return `    <section class="cgc pl-dice"><h3>Würfel<small>XWX + Bonus</small></h3>
      <div class="frow dice-tool">
        <input class="field sm" type="number" min="1" max="20" value="${dt.n}" data-dice="n" aria-label="Anzahl Würfel">
        <span class="dw">W</span>
        <input class="field sm" type="number" min="2" max="100" value="${dt.s}" data-dice="s" aria-label="Seiten">
        <span class="dw">+</span>
        <input class="field sm" type="number" min="-50" max="50" value="${dt.plus}" data-dice="plus" aria-label="Bonus" title="Bonus (negativ: Malus)">
        <button class="btn btn-hot" data-act="dice-roll">Würfeln</button>
      </div>
      <div class="dice-quick">${[[1, 10], [1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 6]].map(([n, s]) => `<button class="mini" data-act="dice-set" data-n="${n}" data-s="${s}">${n}W${s}</button>`).join('')}</div>
      <div class="pl-prot">${protHTML()}</div></section>`;
}
/** Roll XWY+Z with the dice animation (or only into the roll log). onLog: also show it elsewhere, e.g. NetMode. */
function rollDice(n, s, plus, onLog) {
  n = Math.max(1, Math.min(50, Math.round(+n) || 1)); s = Math.max(2, Math.min(1000, Math.round(+s) || 10)); plus = Math.max(-999, Math.min(999, Math.round(+plus) || 0));
  CgCheck.run({ title: `${n}W${s}${plus ? (plus < 0 ? ` − ${-plus}` : ` + ${plus}`) : ''}`, dice: { n, s, plus }, label: 'ERGEBNIS', unit: '', onLog });
}
const syncDice = () => { const d = PS().diceTool; document.querySelectorAll('[data-dice]').forEach((i) => { if (i !== document.activeElement) i.value = d[i.dataset.dice]; }); };
