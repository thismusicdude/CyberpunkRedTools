/* CHAR//GEN play view: the Netrunner's Interface apps and the NET action counter.
   Everything shown comes from the scanned rulebook (info().iface); nothing is hard-coded but the rank. */
'use strict';

const IFACE_RANK = 4; // starting rank of every role ability, as elsewhere in CHAR//GEN
const ifaceData = () => info().iface || null;
const hasIface = () => /interface/i.test(role()?.ability || '');

/** NET actions per turn for a rank, read from the book's table. */
function netActionsFor(rank) {
  const rows = ifaceData()?.actions || [];
  const hit = rows.find((r) => rank >= r.from && rank <= (r.to ?? r.from));
  return hit ? hit.n : rows.length ? rows[rows.length - 1].n : null;
}

/** Counter state on the character's play data; kept apart from NETRUN//GM. */
function netAct() {
  const p = PS();
  const max = netActionsFor(IFACE_RANK);
  const na = (p.netAct ||= { n: max ?? 0, max: max ?? 0 }); // same object every time: callers change it in place
  if (max != null && na.max !== max) { na.n = Math.min(na.n, max) + Math.max(0, max - na.max); na.max = max; }
  na.n = Math.max(0, Math.min(na.max, +na.n || 0));
  return na;
}

function netActHTML(where) {
  const na = netAct();
  if (!na.max) return '';
  const pips = Array.from({ length: na.max }, (_, i) => `<i class="${i < na.n ? 'on' : ''}"></i>`).join('');
  const d = ifaceData();
  return `<div class="pl-netact frow" data-where="${where}">
    <span class="na-l">NET-Aktionen</span>
    <button class="mini" data-act="na" data-d="-1" title="Eine NET-Aktion verbrauchen" aria-label="Eine NET-Aktion verbrauchen">−</button>
    <span class="na-pips" aria-hidden="true">${pips}</span><b class="${na.n ? '' : 'bad'}" title="Interface ${IFACE_RANK}: ${na.max} NET-Aktionen pro Zug${d?.actionsPage ? ` (Regelbuch S. ${printed(d.actionsPage)})` : ''}">${na.n}/${na.max}</b>
    <button class="mini" data-act="na" data-d="1" title="Eine NET-Aktion zurückgeben" aria-label="Eine NET-Aktion zurückgeben">+</button>
    <button class="mini" data-act="na-reset" title="Zurücksetzen auf ${na.max} (neuer Zug)" aria-label="Zurücksetzen">↺</button></div>`;
}

/** The section in the play view's first column. */
function ifaceHTML() {
  if (!hasIface()) return '';
  const d = ifaceData();
  if (!d?.apps?.length) {
    return `<section class="cgc pl-iface"><h3>Interface<small>Rang ${IFACE_RANK}</small></h3>
      <p class="cgn warn">Die Interface-Apps fehlen in den gespeicherten Buchdaten. Bitte das Regelbuch neu scannen (Scan PDF).</p></section>`;
  }
  return `<section class="cgc pl-iface"><h3>Interface<small>Rang ${IFACE_RANK}</small></h3>
    ${netActHTML('iface')}
    ${appsHTML()}
    <p class="cgn">${esc(d.rule || 'Interface + 1W10 gegen SG')}${d.except ? ` (außer ${esc(d.except)})` : ''}. Klick auf eine App zeigt die Beschreibung aus dem Buch${d.rulePage ? `, S. ${printed(d.rulePage)}` : ''}.</p>
  </section>`;
}

/** Top of the Cyberdeck tab: NET actions and the Interface apps, where a Netrunner looks for them. */
function netActDeckHTML() {
  if (!hasIface()) return '<p class="cgn">Interface-Apps (Hintertür, Kundschafter …) nutzt nur die Rollenfähigkeit Interface (Netrunner).</p>';
  const d = ifaceData();
  if (!d?.apps?.length) return '<p class="cgn warn">Die Interface-Apps fehlen in den gespeicherten Buchdaten. Bitte das Regelbuch neu scannen (Scan PDF).</p>';
  return `<div class="dk-iface">${netActHTML('deck')}${appsHTML()}</div>`;
}

/** The apps as buttons; the full terminal (DECK//TERM) has them as commands too. */
function appsHTML() {
  const d = ifaceData();
  return `<h4 class="dpool-h">Interface-Apps<small>Interface ${IFACE_RANK} + 1W10</small></h4>
    <div class="iface-apps">${d.apps.map((a, i) => `<button class="iface-app" data-act="iface-app" data-i="${i}" title="${esc(a.short || '')}">${esc(a.name)}</button>`).join('')}</div>`;
}

/** Damage dice an app names in its book text ("1W6 Schaden"), e.g. Schocker. */
function appDmg(a) {
  const m = String(a?.desc || '').match(/(\d+)\s?W\s?(\d+)\s+Schaden/);
  return m ? { n: +m[1], s: +m[2] } : null;
}
function dmgApp(a, onLog) {
  const dm = appDmg(a);
  if (!dm) return;
  const why = (String(a.desc).match(/[^.]*\d+\s?W\s?\d+\s+Schaden[^.]*\./) || [''])[0].trim();
  CgCheck.run({ title: `Schaden: ${a.name}`, dice: dm, note: why, page: a.page ? printed(a.page) : undefined, onLog });
}

function openApp(i, showEx = false) {
  const d = ifaceData();
  const a = d?.apps?.[i];
  if (!a) return;
  const text = showEx ? a.example : a.desc;
  const body = `<p class="cgm-sub">${showEx ? '<b>Beispiel</b> aus dem Buch' : esc(a.short || '')}</p>
    <div class="cgm-desc">${esc(text || (showEx ? 'Kein Beispiel im Buch gefunden.' : 'Keine Beschreibung gefunden.'))}</div>
    ${a.page ? `<p class="cgm-pages">Regelbuch <b>S. ${printed(a.page)}</b></p>` : ''}`;
  const foot = `${a.example ? `<button class="btn" data-m="ex">${showEx ? 'Beschreibung' : 'Beispiel'}</button>` : ''}
    ${appDmg(a) ? `<button class="btn" data-m="dmg">Schaden (${appDmg(a).n}W${appDmg(a).s})</button>` : ''}
    <button class="btn btn-hot" data-m="roll">Würfeln (Interface + 1W10)</button>`;
  modal(`Interface-App: ${a.name}`, body, foot, {
    ex: () => openApp(i, !showEx),
    roll: () => { closeModal(); rollApp(a); },
    dmg: () => { closeModal(); dmgApp(a); },
  });
}

/** onLog: also show the roll elsewhere, e.g. the NetMode log. */
function rollApp(a, onLog) {
  const d = ifaceData();
  const dm = appDmg(a);
  CgCheck.run({
    onLog,
    next: dm ? { label: `Schaden würfeln (${dm.n}W${dm.s})`, key: 'd', run: () => dmgApp(a, onLog) } : null,
    title: `Interface: ${a.name}`,
    parts: [{ label: 'Interface (Rollenfähigkeit)', short: 'Rang', value: IFACE_RANK }],
    crit: info().crit,
    note: [d?.except && a.name === d.except ? '' : d?.rule || 'Interface + 1W10 gegen SG'].filter(Boolean).join(' · '),
    page: a.page ? printed(a.page) : undefined,
  });
}

Object.assign(A, {
  na: (el) => { const na = netAct(); na.n = Math.max(0, Math.min(na.max, na.n + +el.dataset.d)); pdone(); },
  'na-reset': () => { const na = netAct(); na.n = na.max; pdone(); },
  'iface-app': (el) => openApp(+el.dataset.i),
});

/* ---------- DECK//TERM: the Cyberdeck in a full-screen terminal ---------- */
/** Program status in CHAR//GEN, as at the NETRUN table: inaktiv, aktiviert, benutzt, desintegriert, verbraucht. */
const progSt = (p) => p.st || ((p.rez > 0 && (p.rezNow ?? p.rez) <= 0) ? 'derez' : 'row');
function cgTermAdapter() {
  const d = () => deckOf();
  const find = (id) => deckProgs(d()).find((q) => q.id === id);
  const locked = () => { if (lockedPlay()) { DeckTerm.print('Der Charakter ist gesperrt: Slots sind schreibgeschützt.', 'bad'); return true; } return false; };
  return {
    title: 'CHAR//GEN',
    who: () => S.handle || S.name || 'Netrunner',
    ready: () => !!d(),
    missing: 'Kein Cyberdeck ausgerüstet.',
    programs: () => (d() ? deckProgs(d()) : []).map((p) => ({
      id: p.id, name: p.name, kind: p.kind, cls: p.kind === 'hw' ? 'Hardware' : p.cls || (p.kind === 'ice' ? 'Schwarzes ICE' : p.ref ? 'Programm' : 'Eigenes Programm'),
      status: progSt(p), rez: p.rez > 0 ? p.rezNow ?? p.rez : null, rezMax: p.kind === 'hw' ? 0 : +p.rez || 0,
      stats: { atk: p.atk, def: p.def, per: p.per, spd: p.spd } })),
    setStatus: (id, s) => {
      const p = find(id); if (!p) return;
      if (progSt(p) === 'derez' && s !== 'derez' && p.rez > 0 && !p.rezNow) p.rezNow = p.rez; // back up: full ITG again
      if (s === 'derez' && p.rez > 0) p.rezNow = 0;
      p.st = s; pdone();
    },
    rez: (id, v, abs) => {
      const p = find(id); if (!p || !(p.rez > 0)) return;
      p.rezNow = Math.max(0, Math.min(p.rez, abs ? v : (p.rezNow ?? p.rez) + v));
      if (p.rezNow === 0) p.st = 'derez'; else if (p.st === 'derez') p.st = 'row';
      pdone();
    },
    // Interface apps roll with the CHAR//GEN dice animation (or only into the logs, when it is off)
    rollApp: (a, onLog) => rollApp(a, onLog),
    rollDmg: (a, onLog) => dmgApp(a, onLog),
    rollDice: (n, s, plus, onLog) => rollDice(n, s, plus, onLog),
    diceHTML: () => diceToolHTML(), // dice tool with the protocol below it
    protocol: (c, text) => protAdd(c === 'bad' ? 'combat' : 'net', 'NetMode', text),
    removeWord: 'ausbauen', removeHelp: 'ausbauen (zurück ins Inventar)', removeDone: 'ausgebaut, liegt im Inventar.',
    remove: (id) => { if (locked()) return false; A['dk-del']({ dataset: { id } }); },
    avail: () => (d() ? invProgs().map(({ x, c }) => ({ id: x.id, name: x.name, hint: `${progSize(c)} Slot${progSize(c) > 1 ? 's' : ''} · ${x.qty}× im Inventar` })) : []),
    install: (id) => {
      if (locked()) return false;
      const x = inv(id), c = x && progOfItem(x);
      if (!c || !deckFits(d(), progSize(c), c.kind === 'hardware')) { DeckTerm.print('Nicht genug freie Slots.', 'bad'); return false; }
      A['dk-inv']({ dataset: { id } });
    },
    heal: () => { deckProgs(d()).forEach((p) => { if (p.rez > 0) { p.rezNow = p.rez; if (p.st === 'derez') p.st = 'row'; } }); pdone(); },
    na: () => (hasIface() ? netAct() : { n: 0, max: 0 }),
    naSet: (n) => { netAct().n = n; pdone(); },
    floor: () => ({ name: PS().netFloor || '' }),
    floorSet: (name) => { PS().netFloor = name; pdone(); },
    turn: () => PS().netTurn || 1,
    nextTurn: () => {
      const p = PS();
      p.netTurn = (p.netTurn || 1) + 1;
      deckProgs(d()).forEach((q) => { if (q.st === 'used') q.st = 'rez'; });
      if (hasIface()) netAct().n = netAct().max;
      pdone();
    },
    netActs: () => ifaceData()?.netActs || [],
    jacked: () => !!PS().netJack,
    jack: (on) => { PS().netJack = on; pdone(); },
    apps: () => (hasIface() ? ifaceData()?.apps || [] : []),
    iface: () => ifaceData() || {},
    rank: () => IFACE_RANK,
    crit: () => info().crit,
    page: (n) => printed(n),
  };
}
/* ---------- NetMode: cards (when NETRUN's card deck is saved in this browser) or terminal ---------- */
const LS_NETMODE = 'netrun-cg:netmode'; // '' ask · 'cards' · 'terminal'
let CG_CARDS = null; // card name (normalised) → image URL, from NETRUN's saved ZIP
function gmDb() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('netrun-gm', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('deck');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function savedZip() {
  try {
    const db = await gmDb();
    return await new Promise((ok) => { const q = db.transaction('deck').objectStore('deck').get('zip'); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); });
  } catch { return null; }
}
async function cgCards() {
  if (CG_CARDS) return CG_CARDS;
  const buf = await savedZip();
  if (!buf || typeof JSZip === 'undefined') return null;
  try {
    const zip = await JSZip.loadAsync(buf);
    const map = new Map();
    for (const f of Object.values(zip.files)) {
      if (f.dir || f.name.includes('__MACOSX') || !/\.(png|jpe?g|webp)$/i.test(f.name)) continue;
      const base = f.name.split('/').pop().replace(/\.[^.]+$/, '');
      map.set(cardKey(base), URL.createObjectURL(await f.async('blob')));
    }
    CG_CARDS = map.size ? map : null;
  } catch { CG_CARDS = null; }
  return CG_CARDS;
}
function cardFor(id) {
  const p = deckProgs(deckOf()).find((q) => q.id === id);
  const en = p && NETRUN_CARDS[letters(p.ref || p.name)];
  return (en && CG_CARDS?.get(cardKey(en))) || null; // own programs: the red pixel "?"
}
async function openNetMode(force) {
  if (!deckOf()) return toast('Erst ein Cyberdeck ausrüsten.', true);
  const cards = await cgCards();
  const ad = { ...cgTermAdapter(), cardUrl: (p) => cardFor(p.id), hasCards: () => !!CG_CARDS };
  if (!cards) return DeckTerm.open(ad);
  const pref = force || localStorage.getItem(LS_NETMODE);
  if (pref === 'cards') return DeckTerm.open(ad, { mode: 'cards' });
  if (pref === 'terminal') return DeckTerm.open(ad);
  const go = (m) => { if ($('#nmRemember')?.checked) { localStorage.setItem(LS_NETMODE, m); netModeLabel(); } closeModal(); openNetMode(m); };
  modal('NetMode', `<p class="cgm-sub">Die Karten aus NETRUN//GM liegen in diesem Browser.</p>
    <div class="cgm-desc">Karten oder Terminal?</div>
    <label class="chk"><input type="checkbox" id="nmRemember"> merken (im Menü „System“ wieder änderbar)</label>`,
  '<button class="btn" data-m="term">⌨ Terminal</button><button class="btn btn-hot" data-m="cards">▦ Karten</button>',
  { cards: () => go('cards'), term: () => go('terminal') });
}
/** System menu: NetMode style, cycling ask → cards → terminal. */
function netModeLabel() {
  const b = $('#netmodeStyle');
  if (b) b.textContent = `NetMode: ${{ cards: 'Karten', terminal: 'Terminal' }[localStorage.getItem(LS_NETMODE)] || 'jedes Mal fragen'}`;
}
netModeLabel();
Object.assign(A, {
  netmode: () => openNetMode(),
  'netmode-style': () => {
    const cur = localStorage.getItem(LS_NETMODE) || '';
    const next = { '': 'cards', cards: 'terminal', terminal: '' }[cur] ?? '';
    if (next) localStorage.setItem(LS_NETMODE, next); else localStorage.removeItem(LS_NETMODE);
    netModeLabel();
    toast(`NetMode: ${{ cards: 'Karten', terminal: 'Terminal' }[next] || 'jedes Mal fragen'}${next === 'cards' ? ' (wenn die Karten aus NETRUN im Browser liegen)' : ''}`);
  },
});
