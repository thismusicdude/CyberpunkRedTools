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
  const na = (p.netAct = Object.assign({ n: max ?? 0, max: max ?? 0 }, p.netAct || {}));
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
    ${appsHTML('iface')}
    <p class="cgn">${esc(d.rule || 'Interface + 1W10 gegen SG')}${d.except ? ` (außer ${esc(d.except)})` : ''}. Klick auf eine App zeigt die Beschreibung aus dem Buch${d.rulePage ? `, S. ${printed(d.rulePage)}` : ''}.</p>
  </section>`;
}

/** Top of the Cyberdeck tab: NET actions and the Interface apps, where a Netrunner looks for them. */
function netActDeckHTML() {
  if (!hasIface()) return '<p class="cgn">Interface-Apps (Hintertür, Kundschafter …) nutzt nur die Rollenfähigkeit Interface (Netrunner).</p>';
  const d = ifaceData();
  if (!d?.apps?.length) return '<p class="cgn warn">Die Interface-Apps fehlen in den gespeicherten Buchdaten. Bitte das Regelbuch neu scannen (Scan PDF).</p>';
  return `<div class="dk-iface">${netActHTML('deck')}${appsHTML('deck')}</div>`;
}

/* ---------- apps: buttons, or a green console with slash commands ---------- */
const conMode = () => !!PS().ifaceCon;
/** Title "Interface-Apps": a click switches between buttons and console. */
function appsHTML(where) {
  const d = ifaceData();
  const con = conMode();
  const head = `<h4 class="dpool-h if-head"><button class="if-mode" data-act="iface-mode" title="Umschalten: ${con ? 'Knöpfe' : 'Konsole mit /Befehlen'}" aria-pressed="${con}">Interface-Apps <span>${con ? '▸ Konsole' : '▸ Knöpfe'}</span></button><small>Interface ${IFACE_RANK} + 1W10</small></h4>`;
  if (!con) return `${head}<div class="iface-apps">${d.apps.map((a, i) => `<button class="iface-app" data-act="iface-app" data-i="${i}" title="${esc(a.short || '')}">${esc(a.name)}</button>`).join('')}</div>`;
  return `${head}<div class="if-term" data-where="${where}">
    <div class="if-log" aria-live="polite">${CON.log.map(conLine).join('')}</div>
    <div class="if-in"><span class="if-ps">netrun@deck:~$</span><input class="if-cmd" type="text" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="/hilfe" aria-label="Befehl für die Interface-Apps" aria-autocomplete="list">
      <ul class="if-sug" role="listbox" hidden></ul></div></div>`;
}

/** Console state lives only in this tab: log lines, history, suggestions. */
const CON = { log: [{ c: 'dim', t: 'Interface-Konsole. /hilfe zeigt die Befehle, Tab vervollständigt.' }], hist: [], hi: -1, sel: -1 };
const conLine = (l) => `<div class="if-l ${l.c || ''}">${esc(l.t)}</div>`;
function conPrint(lines, c = '') {
  for (const t of [].concat(lines)) CON.log.push({ c, t });
  if (CON.log.length > 200) CON.log.splice(0, CON.log.length - 200);
  $$('.if-log').forEach((el) => { el.innerHTML = CON.log.map(conLine).join(''); el.scrollTop = el.scrollHeight; });
}
const fold = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
const appSlug = (a) => '/' + a.name.toLowerCase().replace(/\s+/g, '-');

/** Every command the console knows, for completion and help. */
function conCommands() {
  const out = [];
  (ifaceData()?.apps || []).forEach((a, i) => {
    const s = appSlug(a);
    out.push({ cmd: s, help: `würfeln: Interface + 1W10 (${a.short || a.name})`, run: () => rollApp(a, true) });
    out.push({ cmd: `${s} info`, help: 'Beschreibung aus dem Buch', run: () => conText(a, false) });
    out.push({ cmd: `${s} beispiel`, help: 'Beispiel aus dem Buch', run: () => conText(a, true) });
    const dm = appDmg(a);
    if (dm) out.push({ cmd: `${s} schaden`, help: `Schaden auswürfeln (${dm.n}W${dm.s})`, run: () => dmgApp(a, true) });
  });
  out.push({ cmd: '/na', help: 'NET-Aktionen anzeigen', run: () => conNa(0) });
  out.push({ cmd: '/na -', help: 'eine NET-Aktion verbrauchen', run: () => conNa(-1) });
  out.push({ cmd: '/na +', help: 'eine NET-Aktion zurückgeben', run: () => conNa(1) });
  out.push({ cmd: '/na reset', help: 'NET-Aktionen auf den Höchstwert', run: () => conNa('reset') });
  out.push({ cmd: '/hilfe', help: 'alle Befehle', run: () => conPrint(conCommands().map((c) => `${c.cmd.padEnd(22)} ${c.help}`), 'dim') });
  out.push({ cmd: '/clear', help: 'Konsole leeren', run: () => { CON.log = []; conPrint([]); } });
  return out;
}
function conText(a, ex) {
  const t = ex ? a.example : a.desc;
  conPrint(`${a.name} · ${ex ? 'Beispiel' : 'Beschreibung'}${a.page ? ` · S. ${printed(a.page)}` : ''}`, 'hot');
  conPrint(t || (ex ? 'Kein Beispiel im Buch gefunden.' : 'Keine Beschreibung gefunden.'));
}
function conNa(d) {
  const na = netAct();
  if (d === 'reset') na.n = na.max; else na.n = Math.max(0, Math.min(na.max, na.n + d));
  if (d !== 0) pdone();
  conPrint(`NET-Aktionen ${na.n}/${na.max}`, na.n ? 'hot' : 'bad');
}
function conMatches(q) {
  const f = fold(q.trim());
  if (!f) return [];
  const all = conCommands();
  const key = f.startsWith('/') ? f : '/' + f;
  return all.filter((c) => fold(c.cmd).startsWith(key) || fold(c.cmd).includes(key.slice(1))).slice(0, 8);
}
function conSuggest(input) {
  const ul = input.parentElement.querySelector('.if-sug');
  const list = conMatches(input.value);
  CON.sel = list.length ? 0 : -1;
  CON.list = list;
  ul.hidden = !list.length || list.length === 1 && fold(list[0].cmd) === fold(input.value.trim());
  ul.innerHTML = list.map((c, i) => `<li role="option" data-i="${i}" class="${i === CON.sel ? 'on' : ''}" aria-selected="${i === CON.sel}"><b>${esc(c.cmd)}</b><small>${esc(c.help)}</small></li>`).join('');
}
function conPick(input, i) {
  const c = CON.list?.[i];
  if (!c) return;
  input.value = c.cmd + ' ';
  conSuggest(input);
  input.focus();
}
function conRun(input) {
  const raw = input.value.trim();
  if (!raw) return;
  const where = input.closest('.if-term')?.dataset.where;
  CON.hist.unshift(raw); CON.hi = -1;
  input.value = '';
  conPrint(`$ ${raw}`, 'cmd');
  const f = fold(raw.startsWith('/') ? raw : '/' + raw).replace(/\s+/g, ' ');
  const all = conCommands();
  const hit = all.find((c) => fold(c.cmd) === f) || (conMatches(raw).length === 1 ? conMatches(raw)[0] : null);
  if (!hit) conPrint(`Unbekannter Befehl: ${raw}. /hilfe zeigt alle Befehle.`, 'bad');
  else hit.run();
  conSuggest(input);
  // a re-render (counter) rebuilt the console: keep typing where you were
  const again = $(`.if-term[data-where="${where}"] .if-cmd`);
  if (again && again !== document.activeElement) again.focus({ preventScroll: true });
}
document.addEventListener('input', (e) => { if (e.target.matches?.('.if-cmd')) conSuggest(e.target); });
document.addEventListener('keydown', (e) => {
  const input = e.target;
  if (!input.matches?.('.if-cmd')) return;
  const ul = input.parentElement.querySelector('.if-sug');
  const open = !ul.hidden && CON.list?.length;
  const mark = () => ul.querySelectorAll('li').forEach((li, i) => { li.classList.toggle('on', i === CON.sel); li.setAttribute('aria-selected', i === CON.sel); });
  if (e.key === 'Tab' && open) { e.preventDefault(); conPick(input, Math.max(0, CON.sel)); }
  else if (e.key === 'ArrowDown' && open) { e.preventDefault(); CON.sel = (CON.sel + 1) % CON.list.length; mark(); }
  else if (e.key === 'ArrowUp' && open) { e.preventDefault(); CON.sel = (CON.sel - 1 + CON.list.length) % CON.list.length; mark(); }
  else if (e.key === 'ArrowUp' && CON.hist.length) { e.preventDefault(); CON.hi = Math.min(CON.hist.length - 1, CON.hi + 1); input.value = CON.hist[CON.hi]; }
  else if (e.key === 'ArrowDown' && CON.hi >= 0) { e.preventDefault(); CON.hi--; input.value = CON.hi >= 0 ? CON.hist[CON.hi] : ''; }
  else if (e.key === 'Escape') { ul.hidden = true; }
  else if (e.key === 'Enter') {
    e.preventDefault();
    e.stopImmediatePropagation(); // the dice overlay opens during this key press: it must not take the Enter as "again"

    const exact = conCommands().some((c) => fold(c.cmd) === fold(input.value.trim()));
    if (open && !exact && CON.sel >= 0) input.value = CON.list[CON.sel].cmd;
    ul.hidden = true;
    conRun(input);
  }
});
document.addEventListener('mousedown', (e) => {
  const li = e.target.closest?.('.if-sug li');
  if (!li) return;
  e.preventDefault();
  conPick(li.closest('.if-in').querySelector('.if-cmd'), +li.dataset.i);
});
document.addEventListener('focusout', (e) => { if (e.target.matches?.('.if-cmd')) setTimeout(() => { const ul = e.target.parentElement?.querySelector('.if-sug'); if (ul && document.activeElement !== e.target) ul.hidden = true; }, 120); });

/** Damage dice an app names in its book text ("1W6 Schaden"), e.g. Schocker. */
function appDmg(a) {
  const m = String(a?.desc || '').match(/(\d+)\s?W\s?(\d+)\s+Schaden/);
  return m ? { n: +m[1], s: +m[2] } : null;
}
function dmgApp(a, toCon) {
  const dm = appDmg(a);
  if (!dm) return;
  const why = (String(a.desc).match(/[^.]*\d+\s?W\s?\d+\s+Schaden[^.]*\./) || [''])[0].trim();
  CgCheck.run({ title: `Schaden: ${a.name}`, dice: dm, note: why, page: a.page ? printed(a.page) : undefined,
    onResult: toCon ? (v) => conPrint(`${a.name}: ${v} Schaden (${dm.n}W${dm.s})`, 'hot') : undefined });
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

function rollApp(a, toCon) {
  const d = ifaceData();
  const dm = appDmg(a);
  CgCheck.run({
    next: dm ? { label: `Schaden würfeln (${dm.n}W${dm.s})`, key: 'd', run: () => dmgApp(a, toCon) } : null,
    onResult: toCon ? (v) => conPrint(`${a.name}: ${v} (Interface ${IFACE_RANK} + 1W10)`, 'hot') : undefined,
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
  'iface-mode': () => { PS().ifaceCon = !conMode(); pdone(); if (conMode()) $('.pl-deck .if-cmd, .if-cmd')?.focus({ preventScroll: true }); },
});
