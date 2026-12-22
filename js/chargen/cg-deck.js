/* =========================================================
   CHAR//GEN — Cyberdeck: an equipped deck gets its own tab next
   to the inventory. Programs, Black ICE and hardware from the
   book (or your own) fill the deck's slots. The deck is also
   saved for NETRUN//GM, where it shows up in the "Load deck"
   quick select of the Cyberdeck panel.
   Loaded after cg-play.js and uses its helpers and state.
   ========================================================= */
'use strict';

const DECK_POOLS = [['Verstärker', 'Verstärker'], ['Verteidiger', 'Verteidiger'], ['Angreifer', 'Angreifer'], ['ice', 'Schwarzes ICE'], ['hw', 'Hardware'], ['own', 'Eigene Programme']];
const DECK_ABBR = { WAH: 'Wahrnehmung', TEM: 'Tempo', ANG: 'Angriff', VER: 'Verteidigung', ITG: 'Integrität' };
const OWN_KIND = { program: 'Eigenes Programm', ice: 'Eigenes Schwarzes ICE', hw: 'Eigene Hardware' };
/** German book name → card name in the Netrunning Deck (NETRUN//GM). */
const NETRUN_CARDS = {
  verwischen: 'Eraser', sehdich: 'See Ya', speedygonzalvez: 'Speedy Gonzalvez', wurm: 'Worm', panzer: 'Armor', flak: 'Flak',
  schild: 'Shield', bannhammer: 'Banhammer', schwert: 'Sword', deckkrash: 'Deckkrash', hollenblitz: 'Hellbolt',
  nervenfetzer: 'Nervescrub', giftigertod: 'Poison Flatline', superkleber: 'Superglue', hirnblitz: 'Vrizzbolt',
  viper: 'Asp', riese: 'Giant', hollenhund: 'Hellhound', krake: 'Kraken', kraken: 'Kraken', lich: 'Liche', rabe: 'Raven',
  skorpion: 'Scorpion', stinktier: 'Skunk', irrlicht: 'Wisp', drache: 'Dragon', killer: 'Killer', sabelzahntiger: 'Sabertooth',
};
const LS_NETRUN_DECKS = 'netrun-gm:decks:v1';

const isIce = (c) => /schwarz/i.test(`${c?.cls || ''} ${c?.group || ''}`);
const progSize = (c) => (c?.kind === 'hardware' ? c.size || 1 : isIce(c) ? 2 : 1); // own Black ICE: cls says so
/** Book programs and hardware, without the second spelling of the same entry ("Krake" / "Kraken"). */
function deckCatalog() {
  const all = catalog().filter((c) => c.kind === 'program' || c.kind === 'hardware');
  const keys = new Set(all.map((c) => letters(c.name)));
  return all.filter((c) => !(letters(c.name).endsWith('n') && keys.has(letters(c.name).slice(0, -1))));
}
const poolOf = (c) => (c.kind === 'hardware' ? 'hw' : isIce(c) ? 'ice' : c.own ? 'own' : /verteid/i.test(c.group || c.cls) ? 'Verteidiger' : /angreif/i.test(c.group || c.cls) ? 'Angreifer' : 'Verstärker');

/** Slots of a deck: from its book entry ("7 Slots"), +1 for the Cyberarm option, +1 hardware-only slot for a Bodyweight suit. */
function deckSlots(d) {
  const c = catOf(d) || catFind(d.name, ['gear']);
  const n = d.slots || +((c?.desc || '').match(/(\d+)\s*Slots/) || [])[1] || (/schlecht/i.test(d.name) ? 5 : /ausgezeichnet|aus gezeichnet|hervorragend/i.test(d.name) ? 9 : 7);
  const arm = S.inv.some((x) => (x.cat === 'cyber' && /cyberdeck/i.test(x.name)) || /cyberarmoption/i.test(x.name)) ? 1 : 0;
  const suit = S.inv.some((x) => x.cat === 'armor' && x.eq && /bodyweight/i.test(x.name)) ? 1 : 0;
  return { base: n, arm, suit, total: n + arm + suit };
}
const deckProgs = (d) => (d.progs = d.progs || []);
const deckUsed = (d) => deckProgs(d).reduce((a, p) => a + (+p.size || 1), 0);
/** Room for an entry of this size? The Bodyweight slot takes hardware only. */
function deckFits(d, size, hw) {
  const sl = deckSlots(d);
  const used = deckUsed(d);
  const progUsed = deckProgs(d).filter((p) => p.kind !== 'hw').reduce((a, p) => a + (+p.size || 1), 0);
  if (hw) return used + size <= sl.total;
  return progUsed + size <= sl.total - sl.suit && used + size <= sl.total;
}
function progFrom(c, name) {
  const p = { id: uid(), name: c?.name || name, size: progSize(c), kind: c?.kind === 'hardware' ? 'hw' : isIce(c) ? 'ice' : 'program' };
  if (c) {
    p.ref = c.name;
    for (const k of ['atk', 'def', 'rez', 'per', 'spd', 'price']) if (c[k] != null) p[k] = c[k];
    p.cls = c.cls || c.group || '';
  }
  if (p.rez != null) p.rezNow = p.rez;
  return p;
}
/** Owned programs and hardware in the inventory that are not on the deck yet. */
function progOfItem(x) {
  if (x.cat !== 'gear' || isDeck(x)) return null;
  if (x.prog) return { name: x.name, own: true, kind: x.prog === 'hw' ? 'hardware' : 'program', cls: x.prog === 'ice' ? 'Schwarzes ICE' : x.prog === 'hw' ? '' : 'Programm', size: 1 };
  const n = letters(x.ref || x.name);
  return deckCatalog().find((c) => letters(c.name) === n) || catalog().find((c) => (c.kind === 'program' || c.kind === 'hardware') && letters(c.name) === n) || null;
}
const invProgs = () => S.inv.filter((x) => x.qty > 0).map((x) => ({ x, c: progOfItem(x) })).filter(({ c }) => c);
/** Cards for the programs and hardware in the inventory (not installed): one card per copy, values as on install. */
function invProgCards() {
  return invProgs().flatMap(({ x, c }) => {
    const p = c.own ? { name: x.name, kind: x.prog, size: x.prog === 'ice' ? 2 : 1, own: true, ...(x.progVals || {}) } : progFrom(c, x.name);
    p.name = x.name;
    return Array.from({ length: Math.min(9, +x.qty || 1) }, () => p);
  });
}

/* ---------------- NETRUN//GM sync ---------------- */
function deckSync() {
  const d = S?.inv?.find((x) => isDeck(x) && x.eq);
  if (!S || !d) return;
  let list = [];
  try { list = JSON.parse(localStorage.getItem(LS_NETRUN_DECKS) || '[]'); } catch { list = []; }
  if (!Array.isArray(list)) list = [];
  const who = S.handle || S.name || 'Netrunner';
  const entry = {
    id: 'cg-' + S.id, name: `${who} · ${d.name}`, runner: who, slots: deckSlots(d).total, from: 'chargen',
    iface: typeof hasIface === 'function' && hasIface() ? roleRank() : undefined,
    netActions: typeof netActionsFor === 'function' && typeof hasIface === 'function' && hasIface() ? netActionsFor(roleRank()) || undefined : undefined,
    programs: deckProgs(d).map((p) => NETRUN_CARDS[letters(p.ref || p.name)]).filter(Boolean),
    // programs without a card in the Netrunning Deck (own ones, hardware): NETRUN shows them as a ? card
    custom: deckProgs(d).filter((p) => !NETRUN_CARDS[letters(p.ref || p.name)]).map((p) => ({
      name: p.name, kind: p.kind, cls: p.cls || '', atk: p.atk ?? null, def: p.def ?? null, per: p.per ?? null, spd: p.spd ?? null, rez: p.rez ?? null })),
  };
  const i = list.findIndex((x) => x.id === entry.id);
  if (i >= 0) list[i] = entry; else list.push(entry);
  try { localStorage.setItem(LS_NETRUN_DECKS, JSON.stringify(list)); } catch { /* storage full: the deck still lives on the character */ }
}

/* ---------------- view ---------------- */
function deckHTML(d) {
  const L = lockedPlay();
  const sl = deckSlots(d);
  const progs = deckProgs(d);
  const used = deckUsed(d);
  // slot strip: one box per slot, an entry spans as many boxes as it takes
  const boxes = [];
  for (const p of progs) for (let k = 0; k < (+p.size || 1); k++) boxes.push({ p, first: k === 0 });
  const strip = Array.from({ length: Math.max(sl.total, boxes.length) }, (_, i) => {
    const b = boxes[i];
    const over = i >= sl.total;
    const hwOnly = sl.suit && i === sl.total - 1;
    if (!b) return `<span class="dslot empty ${hwOnly ? 'hwonly' : ''}" title="${hwOnly ? 'Freier Slot nur für Hardware (Bodyweight-Anzug)' : 'Freier Slot'}">${i + 1}</span>`;
    return `<span class="dslot k-${b.p.kind} ${b.first ? '' : 'cont'} ${over ? 'over' : ''}" title="${esc(b.p.name)}">${b.first ? esc(b.p.name) : ''}</span>`;
  }).join('');
  const stat = (v) => (v == null || v === '' ? '–' : v);
  const ab = (k) => `<abbr title="${DECK_ABBR[k]}">${k}</abbr>`;
  // own programs (not from the book): their values are typed in here, as on the "?" cards of NETRUN//GM
  const num = (p, k) => `<input class="field dk-num" type="number" inputmode="numeric" min="0" max="99" data-dkv="${k}" data-id="${p.id}" value="${p[k] ?? ''}" placeholder="–" aria-label="${DECK_ABBR[{ atk: 'ANG', def: 'VER', per: 'WAH', spd: 'TEM', rez: 'ITG' }[k]]}">`;
  const row = (p) => {
    const rez = p.rez != null && p.rez > 0;
    const own = !p.ref && p.kind !== 'hw' && !L;
    return `<tr class="k-${p.kind}" data-item="name:gear:${esc(p.ref || p.name)}" title="Doppelklick: Beschreibung aus dem Buch">
      <td><b>${esc(p.name)}</b>${p.ref ? '' : ' <i class="own">eigen</i>'}${typeof progSt === 'function' && progSt(p) !== 'row' ? ` <i class="dk-st st-${progSt(p)}">${{ rez: 'aktiviert', used: 'benutzt', derez: 'desintegriert', spent: 'verbraucht' }[progSt(p)]}</i>` : ''}<small>${esc(p.kind === 'hw' ? 'Hardware' : p.cls || (p.kind === 'ice' ? 'Schwarzes ICE' : 'Programm'))}</small></td>
      <td class="n" data-l="WAH/TEM" title="Wahrnehmung / Tempo">${p.kind === 'ice' ? (own ? `${num(p, 'per')}/${num(p, 'spd')}` : `${stat(p.per)}/${stat(p.spd)}`) : ''}</td><td class="n" data-l="ANG" title="Angriff">${p.kind === 'hw' ? '' : own ? num(p, 'atk') : stat(p.atk)}</td><td class="n" data-l="VER" title="Verteidigung">${p.kind === 'hw' ? '' : own ? num(p, 'def') : stat(p.def)}</td>
      <td class="n dk-itg" data-l="ITG" title="Integrität">${own ? num(p, 'rez') : ''}${rez ? `<span class="rezc"><button class="mini" data-act="dk-rez" data-id="${p.id}" data-d="-1" title="1 Integrität verlieren">−</button><b class="${p.rezNow <= 0 ? 'bad' : ''}">${p.rezNow ?? p.rez}/${p.rez}</b><button class="mini" data-act="dk-rez" data-id="${p.id}" data-d="1" title="1 Integrität zurück">+</button></span>` : p.kind === 'hw' || !p.rez ? (p.kind === 'hw' || own ? '' : '–') : stat(p.rez)}</td>
      <td class="n" data-l="Slots">${p.size || 1}</td>
      <td class="n del">${L ? '' : `<button class="mini" data-act="dk-del" data-id="${p.id}" title="Ausbauen (zurück ins Inventar)">×</button>`}</td></tr>`;
  };
  // available: only what the character owns (inventory), grouped like the book's program classes
  const avail = invProgs();
  const stats = (c) => (c.kind === 'hardware' || c.own ? '' : [c.per != null ? `${ab('WAH')} ${c.per} ${ab('TEM')} ${c.spd}` : '', `${ab('ANG')} ${stat(c.atk)} ${ab('VER')} ${stat(c.def)} ${ab('ITG')} ${stat(c.rez)}`].filter(Boolean).join(' · '));
  const entries = DECK_POOLS.map(([k, n]) => {
    const list = avail.filter(({ c }) => poolOf(c) === k);
    if (!list.length) return '';
    return `<h4>${n}</h4>${list.map(({ x, c }) => {
      const size = progSize(c), fits = deckFits(d, size, c.kind === 'hardware');
      const st = stats(c);
      return `<div class="dpool-row" data-item="inv:${x.id}" title="Doppelklick: Beschreibung aus dem Buch"><span><b>${esc(x.name)}</b>${c.own ? ' <i class="own">eigen</i>' : ''}<small>${st}${st ? ' · ' : ''}${size} Slot${size > 1 ? 's' : ''} · ${x.qty}× im Inventar</small></span>
        <button class="btn" data-act="dk-inv" data-id="${x.id}" ${fits ? '' : 'disabled title="Nicht genug freie Slots"'}>Installieren</button></div>`;
    }).join('')}`;
  }).join('') || '<p class="muted">Keine Programme oder Hardware im Inventar.</p>';
  const ownInv = invProgs().length;
  return `<section class="cgc pl-deck">
    <h3>${esc(d.name)}<small>${used}/${sl.total} Slots belegt</small><button class="link dk-term" data-act="netmode" title="Das Cyberdeck im Vollbild: als Karten oder als Terminal">◈ NetMode</button><button class="link dk-print" data-act="dk-print" title="Cyberdeck drucken: Übersicht mit NET-Aktionen und Interface-Apps, dazu eine Karte je Programm zum Ausschneiden">⎙ Drucken</button></h3>
    ${typeof netActDeckHTML === 'function' ? netActDeckHTML() : ''}
    <div class="dslots" style="--n:${Math.max(sl.total, boxes.length)}">${strip}</div>
    <p class="cgn">${sl.base} Slots${sl.arm ? ' · +1 Cyberarm-Option' : ''}${sl.suit ? ' · +1 nur für Hardware (Bodyweight-Anzug)' : ''}. Schwarzes ICE belegt 2 Slots. Programme installieren und deinstallieren dauert laut Buch jeweils eine Stunde (Black ICE) bzw. ist außerhalb des Netruns zu erledigen.</p>
    ${used > sl.total ? `<p class="cgn warn">${used - sl.total} Slot${used - sl.total > 1 ? 's' : ''} zu viel belegt.</p>` : ''}
    <table class="deck-tbl"><thead><tr><th>Installiert</th><th class="n">${ab('WAH')}/${ab('TEM')}</th><th class="n">${ab('ANG')}</th><th class="n">${ab('VER')}</th><th class="n">${ab('ITG')}</th><th class="n">Slots</th><th></th></tr></thead>
      <tbody>${progs.map(row).join('') || '<tr><td colspan="7" class="muted">Noch leer. Unten Programme oder Hardware auswählen.</td></tr>'}</tbody></table>
    ${progs.some((p) => p.rez > 0 && p.rezNow < p.rez) ? '<button class="link" data-act="dk-heal">Alle Programme auf volle Integrität</button>' : ''}
    ${L ? '<p class="cgn">Gesperrt: Die Belegung der Slots ist schreibgeschützt. Die Integrität lässt sich weiter zählen.</p>' : `
    <h4 class="dpool-h">Verfügbar im Inventar<small>${avail.reduce((a, { x }) => a + (+x.qty || 0), 0)}</small></h4>
    <div class="dpool">${entries}</div>
    <p class="cgn">Programme und Hardware kaufst du im Inventar (Hinzufügen oder Kaufen, z. B. „Wurm“ oder „KRASH-Barriere“). <button class="link" data-act="dk-shop">Zum Inventar</button></p>
    <div class="inv-add dk-own">
      <input class="field" id="dkName" placeholder="Eigenes Programm oder Hardware" aria-label="Eigenes Programm">
      <select class="field sm" id="dkKind" aria-label="Art"><option value="program">Programm (1 Slot)</option><option value="ice">Schwarzes ICE (2 Slots)</option><option value="hw">Hardware (1 Slot)</option></select>
      <button class="btn" data-act="dk-own" title="Als eigenen Gegenstand ins Inventar legen">Ins Inventar</button>
    </div>`}
    <p class="cgn">Das Deck steht auch in NETRUN//GM bereit: im Cyberdeck-Panel unter „Deck laden …“ als „${esc(S.handle || S.name || 'Netrunner')} · ${esc(d.name)}“. <a href="netrun.html" class="link">NETRUN öffnen</a></p>
  </section>`;
}

/* ---------------- print: overview page + one card per program (63 × 88 mm, nine on an A4 page) ----------------
   For pen & paper: tick boxes for NET actions, Integrität and the program's state are marked in pencil, so the
   sheet can be erased and used again. Every explanation is the book's own text (scanned PDF). */
const bookOf = (p) => (p.ref ? deckCatalog().find((c) => c.name === p.ref) || catalog().find((c) => c.name === p.ref) : null);
const pdBoxes = (n, cls = '') => Array.from({ length: n }, () => `<i class="pd-x ${cls}"></i>`).join('');
const PD_ST = ['Aktiviert', 'Benutzt', 'Desintegriert']; // the book's words for a program's state
/** Mark of a card's type in the top right corner, so a hand of cards sorts at a glance. The corner's diagonal is the
    mark: Angreifer a black corner, Verteidiger one thick line, Verstärker two close lines, Schwarzes ICE a black corner
    with a line beside it; hardware none. SVG, so it prints without background graphics. */
const typeMark = (p) => (!p || p.kind === 'hw' ? '' : p.kind === 'ice' || /schwarz/i.test(p.cls || '') ? 'ice'
  : /angreif/i.test(p.cls || '') ? 'atk' : /verteid/i.test(p.cls || '') ? 'def' : /verst/i.test(p.cls || '') ? 'boost' : '');
// lines as bands along the diagonal (0,0)–(10,10), cut flush with the card's top and right edges
const markBand = (o, w) => `<path d="M${o} 0H${o + w}L10 ${10 - o - w}V${10 - o}Z"/>`;
const MARK_SVG = {
  atk: '<path d="M0 0H10V10Z"/>',
  def: markBand(0, 2.4),
  boost: markBand(0, 1) + markBand(2, 1),
  ice: '<path d="M3 0H10V7Z"/>' + markBand(0, 1),
};
const markSVG = (t) => (t ? `<svg class="pd-mark" viewBox="0 0 10 10" aria-hidden="true">${MARK_SVG[t]}</svg>` : '');
function deckCardHTML(p) {
  const c = p ? bookOf(p) : null;
  const kind = !p ? '' : p.kind === 'hw' ? 'Hardware' : p.cls || (p.kind === 'ice' ? 'Schwarzes ICE' : 'Programm');
  const box = (k, v) => `<div class="pd-v"><small><abbr>${k}</abbr></small><b>${v == null || v === '' ? '' : esc(v)}</b></div>`;
  const stats = !p ? [box('WAH'), box('TEM'), box('ANG'), box('VER')]
    : p.kind === 'hw' ? [] : [...(p.kind === 'ice' ? [box('WAH', p.per), box('TEM', p.spd)] : []), box('ANG', p.atk ?? '–'), box('VER', p.def ?? '–')];
  const rez = p ? +p.rez || 0 : 0;
  const desc = c?.desc || '';
  return `<div class="pd-card k-${p?.kind || 'blank'}${typeMark(p) ? ' marked' : ''}">${markSVG(typeMark(p))}
    <div class="pd-top"><b class="pd-name">${p ? esc(p.name) : '<span class="ps-line"></span>'}</b><small>${esc(kind)}${p ? ` · ${p.size || 1} Slot${(p.size || 1) > 1 ? 's' : ''}` : ''}</small></div>
    ${stats.length ? `<div class="pd-stats">${stats.join('')}</div>` : ''}
    ${p?.kind === 'hw' ? '' : `<div class="pd-itg"><small><abbr>ITG</abbr></small>${rez ? `<span>${pdBoxes(rez)}</span><b>${rez}</b>` : p?.ref ? '<b>–</b>' : '<em class="pd-wl"></em>'}</div>
    <div class="pd-st">${PD_ST.map((t) => `<span><i class="pd-x"></i>${t}</span>`).join('')}</div>`}
    <div class="pd-desc ${desc.length > 950 ? 'long' : ''}">${desc ? `<p>${esc(desc)}</p>` : '<div class="ps-line"></div>'.repeat(14)}</div>
    <div class="pd-foot">${c?.descPage || c?.page ? `Seite ${printed(c.descPage || c.page)}` : ''}${c?.price != null ? `<span>${c.price} Euro</span>` : ''}</div>
  </div>`;
}
/** Overview page of the deck: slots, NET actions per turn, Interface apps and the list of NET actions. */
function deckPageHTML(d) {
  const sl = deckSlots(d), progs = deckProgs(d), used = deckUsed(d);
  const who = S.handle || S.name || 'Netrunner';
  const I = hasIface() ? ifaceData() : null;
  const max = I ? netActionsFor(roleRank()) : null;
  const slots = Array.from({ length: Math.max(sl.total, used) }, (_, i) => `<span><small>${i + 1}</small></span>`).join('');
  const names = [];
  for (const p of progs) for (let k = 0; k < (+p.size || 1); k++) names.push(k ? '↳' : p.name);
  const strip = slots.replace(/<span><small>(\d+)<\/small><\/span>/g, (m, n) => `<span><small>${n}</small>${esc(names[n - 1] || '')}</span>`);
  const turns = max ? `<section class="ps-sec pd-na"><h2>NET-Aktionen pro Zug<small>Interface-Rang ${roleRank()}: ${max} NET-Aktionen${I.actionsPage ? ` · Seite ${printed(I.actionsPage)}` : ''}</small></h2>
      <div class="pd-turns">${Array.from({ length: 12 }, (_, i) => `<div><small>${i + 1}</small>${pdBoxes(max)}</div>`).join('')}</div>
      <table class="ps-t pd-rank"><tr>${(I.actions || []).map((r) => `<td>Interface-Rang ${r.from}${r.to && r.to !== r.from ? `–${r.to}` : ''}: <b>${r.n}</b></td>`).join('')}</tr></table>
    </section>` : '';
  const actList = (h, list) => (list.length ? `<section class="ps-sec pd-acts"><h2>${h}</h2>
      <dl>${list.map((a) => `<div><dt>${esc(a.term)}${a.page ? `<small>Seite ${printed(a.page)}</small>` : ''}</dt><dd>${esc(a.desc)}</dd></div>`).join('')}</dl></section>` : '');
  const acts = I?.netActs?.length ? actList('Liste der NET-Aktionen', I.netActs.filter((a) => a.cost)) + actList('Was ist keine NET-Aktion?', I.netActs.filter((a) => !a.cost)) : '';
  const apps = I?.apps?.length ? `<section class="ps-sec pd-apps"><h2>Interface-Apps<small>${esc(I.rule || '')}${I.rulePage ? ` · Seite ${printed(I.rulePage)}` : ''}</small></h2>
      <dl>${I.apps.map((a) => `<div><dt>${esc(a.name)}${a.page ? `<small>Seite ${printed(a.page)}</small>` : ''}</dt><dd>${esc(a.desc || a.short || '')}</dd></div>`).join('')}</dl></section>` : '';
  return `<div class="pd-page">
    <header class="ps-head"><div class="ps-id"><h1>${esc(d.name)}</h1><p>${esc(who)}${I ? ` · Interface-Rang ${roleRank()}` : ''} · ${used}/${sl.total} Slots</p></div><div class="ps-brand">Cyberpunk Red<br>Cyberdeck</div></header>
    <section class="ps-sec pd-slots"><h2>Slots<small>${sl.base}${sl.arm ? ' +1 Cyberarm-Option' : ''}${sl.suit ? ' +1 Bodyweight-Anzug' : ''}</small></h2><div class="pd-strip" style="--n:${Math.max(sl.total, used)}">${strip}</div></section>
    ${turns}${apps}${acts}
    <section class="pd-notes"><h2>Notizen</h2><div class="ps-fill" aria-hidden="true"><div>${'<div class="ps-line"></div>'.repeat(60)}</div></div></section>
  </div>`;
}
/** Print the deck on its own (button in the deck tab): overview page and program cards, the inventory's too when
    the print dialog says so. */
const deckPrint = () => { if (deckOf()) printDoc({ deck: true, deckInv: printOpts().deckInv }); };

/* ---------------- actions ---------------- */
const deckOf = () => S.inv.find((x) => isDeck(x) && x.eq);
function deckInstall(p, msg) {
  const d = deckOf();
  if (!deckFits(d, +p.size || 1, p.kind === 'hw')) return toast('Nicht genug freie Slots.', true);
  deckProgs(d).push(p);
  deckSync();
  pdone(msg || `${p.name} installiert.`);
}
['dk-inv', 'dk-del', 'dk-own'].forEach((a) => LOCKED_ACTS.add(a));
Object.assign(A, {
  'dk-print': () => deckPrint(),
  'dk-shop': () => {
    PUI.pane = 'inv';
    PUI.filter = 'prog';
    pdone();
    const f = $('#addName');
    if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); }
  },
  'dk-inv': (el) => {
    const x = inv(el.dataset.id);
    const c = x && progOfItem(x);
    if (!c) return;
    const d = deckOf();
    if (!deckFits(d, progSize(c), c.kind === 'hardware')) return toast('Nicht genug freie Slots.', true);
    x.qty -= 1;
    if (x.qty <= 0) S.inv = S.inv.filter((y) => y !== x);
    const p = c.own ? { id: uid(), name: x.name, kind: x.prog, size: x.prog === 'ice' ? 2 : 1, own: true, ...(x.progVals || {}) } : progFrom(c, x.name);
    if (c.own && p.rez != null) p.rezNow = p.rez;
    p.name = x.name;
    deckInstall(p, `${x.name} aus dem Inventar installiert.`);
  },
  'dk-del': (el) => {
    const d = deckOf();
    const p = deckProgs(d).find((q) => q.id === el.dataset.id);
    if (!p) return;
    d.progs = d.progs.filter((q) => q !== p);
    const same = S.inv.find((x) => x.name === p.name && x.cat === 'gear' && !isDeck(x));
    if (same) same.qty = (+same.qty || 0) + 1;
    else {
      const it = itemFrom(p.name, 'gear', 1);
      it.name = p.name;
      if (!p.ref) {
        it.src = 'own'; it.prog = p.kind; it.note = OWN_KIND[p.kind] || '';
        const v = Object.fromEntries(DK_VALS.filter((k) => p[k] != null).map((k) => [k, p[k]]));
        if (Object.keys(v).length) it.progVals = v;
      }
      S.inv.push(it);
    }
    deckSync();
    pdone(`${p.name} ausgebaut und ins Inventar gelegt.`);
  },
  'dk-own': () => {
    const name = $('#dkName').value.trim();
    if (!name) return toast('Erst einen Namen eintragen.', true);
    const kind = $('#dkKind').value;
    const it = { id: uid(), name, qty: 1, cat: 'gear', note: OWN_KIND[kind], eq: false, src: 'own', prog: kind };
    const c = catalog().find((x) => (x.kind === 'program' || x.kind === 'hardware') && letters(x.name) === letters(name));
    if (c) { applyCat(it, c); delete it.prog; it.note = ''; }
    S.inv.push(it);
    pdone(`${name} liegt im Inventar und kann installiert werden.`);
  },
  'dk-rez': (el) => {
    const p = deckProgs(deckOf()).find((q) => q.id === el.dataset.id);
    if (!p) return;
    p.rezNow = Math.max(0, Math.min(p.rez, (p.rezNow ?? p.rez) + +el.dataset.d));
    pdone(p.rezNow === 0 ? `${p.name} ist desintegriert.` : '');
  },
  'dk-heal': () => { deckProgs(deckOf()).forEach((p) => { if (p.rez != null) p.rezNow = p.rez; }); pdone('Alle Programme wieder voll integriert.'); },
});
const DK_VALS = ['per', 'spd', 'atk', 'def', 'rez'];
/** Values of an own program, typed into the deck table. Integrität: the current value follows the new maximum. */
document.addEventListener('change', (e) => {
  const f = e.target.closest?.('[data-dkv]');
  if (!f || lockedPlay()) return;
  const p = deckProgs(deckOf() || {}).find((q) => q.id === f.dataset.id);
  if (!p || p.ref) return;
  const k = f.dataset.dkv, old = p[k];
  const v = f.value.trim() === '' ? null : Math.max(0, Math.min(99, Math.round(+f.value) || 0));
  if (v == null) delete p[k]; else p[k] = v;
  if (k === 'rez') { if (v == null) delete p.rezNow; else p.rezNow = p.rezNow == null ? v : Math.min(p.rezNow + Math.max(0, v - (old ?? 0)), v); }
  deckSync();
  pdone();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'dkName') { e.preventDefault(); A['dk-own'](); }
});

/* ---------------- card preview from the Netrunning Deck ----------------
   NETRUN//GM keeps the deck ZIP in IndexedDB ("netrun-gm" / "deck" / "zip") when "remember deck" is on.
   Same origin, so the detail view of a program can show its card. Nothing is created if it is missing. */
let cardZip = null;
const cardUrls = new Map();
function cardZipLoad() {
  if (cardZip) return cardZip;
  cardZip = new Promise((res) => {
    if (typeof JSZip === 'undefined' || !window.indexedDB) return res(null);
    const r = indexedDB.open('netrun-gm', 1);
    r.onupgradeneeded = () => r.transaction.abort(); // no deck stored: don't create the database
    r.onerror = () => res(null);
    r.onsuccess = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('deck')) { db.close(); return res(null); }
      const q = db.transaction('deck').objectStore('deck').get('zip');
      q.onsuccess = () => { db.close(); res(q.result || null); };
      q.onerror = () => { db.close(); res(null); };
    };
  }).then((buf) => (buf ? JSZip.loadAsync(buf) : null)).catch(() => null);
  cardZip.then((z) => { if (!z) cardZip = null; }); // try again later (deck loaded in NETRUN meanwhile)
  return cardZip;
}
const cardKey = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
/** Object URL of the card image for a German program / Black ICE name, or null. */
async function cardUrl(name) {
  const card = NETRUN_CARDS[letters(name)];
  if (!card) return null;
  if (cardUrls.has(card)) return cardUrls.get(card);
  const zip = await cardZipLoad();
  if (!zip) return null;
  const f = Object.values(zip.files).find((x) => !x.dir && !x.name.includes('__MACOSX') && /\.(png|jpe?g|webp)$/i.test(x.name)
    && cardKey(x.name.split('/').pop().replace(/\.[^.]+$/, '')) === cardKey(card));
  if (!f) return null;
  const url = URL.createObjectURL(new Blob([await f.async('arraybuffer')], { type: /\.png$/i.test(f.name) ? 'image/png' : /\.webp$/i.test(f.name) ? 'image/webp' : 'image/jpeg' }));
  cardUrls.set(card, url);
  return url;
}
/** Book name behind a detail-view reference (inv:id, cat:index, name:cats:name). */
function refName(ref) {
  const i = ref.indexOf(':');
  const kind = ref.slice(0, i), id = ref.slice(i + 1);
  if (kind === 'inv') { const x = inv(id); return x ? (progOfItem(x)?.name || x.ref || x.name) : ''; }
  if (kind === 'cat') return catalog()[+id]?.name || '';
  if (kind === 'name') return id.split(':').slice(1).join(':');
  return '';
}
const openItemBook = openItem;
// the detail view of a program or Black ICE also shows its card, if the deck is loaded in NETRUN//GM
openItem = function (ref) {
  openItemBook(ref);
  const name = refName(ref);
  if (!NETRUN_CARDS[letters(name)]) return;
  const box = document.querySelector('.cgm:not([hidden]) .cgm-body');
  cardUrl(name).then((url) => {
    if (!url || !box?.isConnected || box.querySelector('.cgm-card')) return;
    box.insertAdjacentHTML('afterbegin', `<button class="cgm-card" data-m="card" title="Karte aus dem Netrunning Deck (Klick vergrößert)"><img src="${url}" alt="Karte ${esc(NETRUN_CARDS[letters(name)])}"></button>`);
    box.querySelector('.cgm-card').addEventListener('click', (e) => { e.stopPropagation(); e.currentTarget.classList.toggle('big'); });
  });
};
