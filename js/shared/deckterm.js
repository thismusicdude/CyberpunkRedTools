/* DECK//TERM: the Cyberdeck as a full-screen green terminal, shared by CHAR//GEN and NETRUN//GM.
   The page hands in an adapter (programs, NET actions, floor, apps …); every command maps onto what its buttons do.
   Terms follow the German rulebook (aktivieren, desintegrieren, ausklinken, Zug); rule data comes from the scanned book. */
(function (root) {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fold = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/\s+/g, ' ').trim();
  const rnd = (n) => 1 + Math.floor(Math.random() * n);

  /** Program states, named as in the book. */
  const ST = { row: 'Program Row', rez: 'Aktiviert', used: 'Benutzt', derez: 'Desintegriert', spent: 'Verbraucht' };
  /** The same status labels and stamps as the NETRUN Cyberdeck (its i18n when loaded, else its German texts). */
  const tr = (k, de) => { const v = typeof root.t === 'function' ? root.t(k) : null; return v && v !== k ? v : de; };
  const PST = { row: '▽ Program Row', rez: '▲ Aktiviert', used: '⤾ Benutzt', derez: '⟲ Desintegriert', spent: '◐ Verbraucht' };
  const pst = (k) => tr('pst_' + k, PST[k]);
  const STAMP = { derez: ['stampDerez', 'DESINTEGRIERT', 'red'], spent: ['stampSpent', 'VERBRAUCHT', 'yellow'], used: ['stampUsed', 'BENUTZT', 'yellow'] };
  const STATS = [['per', 'stPER', 'WAH', 'fPER', 'Wahrnehmung'], ['spd', 'stSPD', 'TEM', 'fSPD', 'Tempo'], ['atk', 'stATK', 'ANG', 'fATK', 'Angriff'], ['def', 'stDEF', 'VER', 'fDEF', 'Verteidigung']];
  /** Table tracking only, no NET action: the words the NETRUN table uses for these states. */
  const ST_TRACK = [['benutzt', 'used'], ['desintegrieren', 'derez'], ['verbraucht', 'spent']];

  /* ---------- NET actions by ID ----------
     The parser numbers the book's list of NET actions: na.1 … (cost a NET action), frei.1 … (cost none).
     Here only the IDs are known, with what they do. Terms, command words and texts are read from the book data,
     and every ID is checked against what the book holds under it (shape of the term, cross-references). */
  const verbsOf = (term) => { const m = String(term).match(/(\p{L}+)\/(\p{L}+)$/u); return m ? [m[1].toLowerCase(), m[2].toLowerCase()] : null; };
  const pairOf = (term) => { // "Ein-/ausklinken" → einklinken, ausklinken
    const m = String(term).match(/^(\p{L}+)-\/(\p{L}+)$/u);
    if (!m) return null;
    const a = m[1].toLowerCase(), b = m[2].toLowerCase();
    return [a + b.slice(a.length), b];
  };
  const NA_IDS = {
    'na.1': { use: 'jack', ok: (x) => x.cost === 1 && !!pairOf(x.term) },
    'na.2': { use: 'app', ok: (x) => x.cost === 1 && appRef(x) },
    'na.3': { use: 'prog', ok: (x) => { const v = verbsOf(x.term); return x.cost === 1 && !!v && v[1].endsWith(v[0]) && v[1] !== v[0]; } },
    'na.4': { use: 'other', ok: (x) => x.cost === 1 && /^\p{L}+$/u.test(x.term) },
    'frei.1': { use: 'move', ok: (x) => x.cost === 0 && /NET-/.test(x.term) },
    'frei.2': { use: 'file', ok: (x) => x.cost === 0 && !/NET-/.test(x.term) },
  };
  /** na.2 points to the page where the Interface apps start: the same page the app data holds. */
  function appRef(x) {
    const apps = AD.apps?.() || [];
    const m = String(x.desc).match(/Seite (\d+)/);
    if (!m || !apps.length) return false;
    const first = Math.min(...apps.map((a) => a.page || Infinity));
    return Number.isFinite(first) && +m[1] === AD.page(first);
  }
  /** use → book entry; checked by ID first, then (if the book moved things) by shape, with a note. */
  function netMap() {
    const list = AD.netActs?.() || [];
    const map = {}, notes = [];
    for (const [id, def] of Object.entries(NA_IDS)) {
      let x = list.find((e) => e.id === id);
      if (x && def.ok(x)) { map[def.use] = { ...x, checked: true }; continue; }
      const alt = list.find((e) => def.ok(e) && !Object.values(map).some((v) => v.id === e.id));
      if (alt) { map[def.use] = { ...alt, checked: true }; notes.push(`${id}: im Buch unter ${alt.id} gefunden`); }
      else notes.push(`${id}: im Buch nicht bestätigt – Befehl gesperrt`);
    }
    return { map, notes };
  }
  /** Spend NET actions for a book action; false when none are left. */
  function spend(x, n = 1, what = '') {
    if (!x || !x.cost || n <= 0) return true;
    const v = AD.na();
    if (!v.max) { print(`(${x.id} ${x.term}: ${n} NET-Aktion${n > 1 ? 'en' : ''}, kein Zähler)`, 'dim'); return true; }
    if (v.n < n) { print(`Keine ${n > 1 ? `${n} ` : ''}NET-Aktion${n > 1 ? 'en' : ''} mehr übrig (${v.n}/${v.max}). zug beginnt den nächsten Zug.`, 'bad'); return false; }
    const left = v.n - n, max = v.max; // read before: the page may hand back the very object it changes
    AD.naSet(left);
    print(`−${n} NET-Aktion${n > 1 ? 'en' : ''} · ${x.id} ${x.term}${what ? ` · ${what}` : ''} → ${left}/${max}`, 'dim', true);
    return true;
  }

  let AD = null;   // adapter of the page
  let el = null;   // overlay
  const T = { log: [], hist: [], hi: -1, sel: -1, list: [] };

  let host = null; // set: the terminal lives inside this element (NETRUN), otherwise full screen (CHAR//GEN)
  function build() {
    el = document.createElement('div');
    el.className = host ? 'dt dt-embed' : 'dt';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Cyberdeck-Terminal');
    el.innerHTML = `<div class="dt-bar"><span class="dt-title"></span><span class="dt-btns"><button class="dt-x dt-tocards" data-dt="cards" title="Zur Kartenansicht" hidden>▦ Karten</button><button class="dt-x" data-dt="close" title="Terminal schließen (Esc)" aria-label="Schließen">×</button></span></div>
      <div class="dt-hud"></div>
      <div class="dt-main">
        <div class="dt-con"><div class="dt-log" aria-live="polite"></div>
          <div class="dt-in"><span class="dt-ps"></span><input class="dt-cmd" type="text" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="hilfe" aria-label="Befehl" aria-autocomplete="list">
            <ul class="dt-sug" role="listbox" hidden></ul></div></div>
        <aside class="dt-side" aria-label="Programme"></aside>
      </div>`;
    (host || document.body).appendChild(el);
    if (host) { el.removeAttribute('aria-modal'); el.setAttribute('role', 'region'); el.querySelector('.dt-bar').remove(); }
    const input = el.querySelector('.dt-cmd');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-dt]');
      if (b?.dataset.dt === 'close') return close();
      if (b?.dataset.dt === 'cards') { close(); return open(AD, { mode: 'cards' }); }
      const pr = e.target.closest('[data-prog]');
      if (pr) { input.value = `prog ${pr.dataset.prog} `; suggest(); input.focus(); return; }
      if (b?.dataset.dt === 'scan') return AD.scan?.();
      if (!e.target.closest('button, a, input, li')) input.focus({ preventScroll: true });
    });
    input.addEventListener('input', suggest);
    input.addEventListener('keydown', onKey);
    input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) el.querySelector('.dt-sug').hidden = true; }, 120));
    el.querySelector('.dt-sug').addEventListener('mousedown', (e) => {
      const li = e.target.closest('li');
      if (!li) return;
      e.preventDefault();
      pick(+li.dataset.i);
    });
  }

  /* ---------- output ---------- */
  const line = (l) => `<div class="dt-l ${l.c || ''}">${esc(l.t)}</div>`;
  /** fwd: into the page's protocol (CHAR//GEN); by default results and refusals, not help texts. */
  function print(lines, c = '', fwd) {
    for (const t of [].concat(lines)) T.log.push({ c, t: String(t) });
    if (AD?.protocol && (fwd ?? (c === 'hot' || c === 'bad'))) for (const t of [].concat(lines)) AD.protocol(c, String(t).replace(/^>\s*/, '').trim());
    if (T.log.length > 400) T.log.splice(0, T.log.length - 400);
    AD?.saveLog?.(T.log);
    const cl = cv && !cv.hidden && cv.querySelector('.dc-log');
    if (cl) { cl.innerHTML = T.log.slice(-40).map(line).join(''); cl.scrollTop = cl.scrollHeight; }
    if (!el) return;
    const log = el.querySelector('.dt-log');
    log.innerHTML = T.log.map(line).join('');
    log.scrollTop = log.scrollHeight;
  }

  /* ---------- always visible: NET actions, floor, turn, programs ---------- */
  function handles() {
    const seen = {};
    return AD.programs().map((p) => {
      const k = fold(p.name);
      seen[k] = (seen[k] || 0) + 1;
      return { ...p, h: seen[k] > 1 ? `${p.name}#${seen[k]}` : p.name };
    });
  }
  const statLine = (p) => {
    const s = p.stats || {};
    const parts = [];
    if (p.kind === 'ice') parts.push(`WAH ${s.per ?? '–'}`, `TEM ${s.spd ?? '–'}`);
    if (p.kind !== 'hw') parts.push(`ANG ${s.atk ?? '–'}`, `VER ${s.def ?? '–'}`);
    return parts.join(' ');
  };
  const rezTxt = (p) => (p.kind === 'hw' || !p.rezMax ? '' : `ITG ${p.rez ?? '–'}/${p.rezMax}`);
  let shown = '';
  function render() {
    if (cv && !cv.hidden) return renderCards();
    if (!el || el.hidden) return;
    // a shared log (NETRUN: the players' window shows what the GM's terminal prints)
    const kept = AD.loadLog?.();
    if (kept && JSON.stringify(kept) !== JSON.stringify(T.log)) T.log = kept.slice();
    const sig = T.log.length + ':' + (T.log[T.log.length - 1]?.t || '');
    if (sig !== shown) { shown = sig; const log = el.querySelector('.dt-log'); log.innerHTML = T.log.map(line).join(''); log.scrollTop = log.scrollHeight; }
    el.classList.toggle('dt-ro', !!AD.readOnly?.());
    const ready = AD.ready();
    const ti = el.querySelector('.dt-title');
    if (ti) ti.textContent = `DECK//TERM · ${AD.title}${AD.who() ? ' · ' + AD.who() : ''}`;
    const tc = el.querySelector('.dt-tocards');
    if (tc) tc.hidden = !!host || !AD.hasCards?.();
    el.querySelector('.dt-ps').textContent = `${fold(AD.who() || 'netrunner').replace(/[^a-z0-9]+/g, '-')}@deck:~$`;
    const na = AD.na();
    const fl = AD.floor();
    const pips = na.max ? Array.from({ length: na.max }, (_, i) => `<i class="${i < na.n ? 'on' : ''}"></i>`).join('') : '';
    el.querySelector('.dt-hud').innerHTML = `
      <span class="dt-h ${na.n ? '' : 'bad'}"><small>NET-Aktionen</small><span class="dt-pips">${pips}</span><b>${na.max ? `${na.n}/${na.max}` : '–'}</b></span>
      ${AD.jacked ? `<span class="dt-h ${AD.jacked() ? '' : 'off'}"><small>Verbindung</small><b>${AD.jacked() ? 'eingeklinkt' : 'ausgeklinkt'}</b></span>` : ''}
      <span class="dt-h"><small>Ebene</small><b>${esc(fl.no ? `${fl.no} · ` : '')}${esc(fl.name || '— nicht gemerkt —')}</b></span>
      ${AD.turn() != null ? `<span class="dt-h"><small>Zug</small><b>${AD.turn()}</b></span>` : ''}
      ${ready ? '' : '<span class="dt-h bad"><small>Regelwerk</small><b>fehlt</b></span>'}`;
    const list = handles();
    el.querySelector('.dt-side').innerHTML = `<h3>Programme <small>${list.length}</small></h3>${list.map((p) => `
      <button class="dt-p dts-${p.status} k-${p.kind}" data-prog="${esc(p.h)}" title="Befehl vorbereiten: prog ${esc(p.h)}">
        <span class="dt-pn">${esc(p.h)}</span><span class="dt-ps2">${ST[p.status] || p.status}</span>
        <small>${esc([p.cls, statLine(p), rezTxt(p)].filter(Boolean).join(' · '))}</small></button>`).join('') || '<p class="dt-dim">Keine Programme installiert.</p>'}`;
  }

  /* ---------- commands ---------- */
  function commands() {
    const out = [];
    const add = (cmd, help, run, hide) => out.push({ cmd, help, run, hide });
    const ready = AD.ready();
    add('hilfe', 'alle Befehle', () => print(commands().filter((c) => !c.hide).map((c) => `${c.cmd.padEnd(34)} ${c.help}`), 'dim'));
    add('help', 'alle Befehle (wie hilfe)', () => print(commands().filter((c) => !c.hide).map((c) => `${c.cmd.padEnd(34)} ${c.help}`), 'dim'));
    add('status', 'Überblick: NET-Aktionen, Ebene, Programme', status);
    add('programme', 'alle installierten Programme', listProgs);
    add('ls', 'installierte Programme (wie programme)', listProgs);
    add('na', 'NET-Aktionen anzeigen', () => na(0));
    add('na -', 'eine NET-Aktion verbrauchen', () => na(-1));
    add('na +', 'eine NET-Aktion zurückgeben', () => na(1));
    add('na reset', 'NET-Aktionen auf den Höchstwert', () => na('reset'));
    if (AD.naMax) add('na max <zahl>', 'Höchstwert der NET-Aktionen setzen', null);
    add('ebene', 'aktuelle Ebene anzeigen', floorShow);
    add('ebene <name>', 'Namen der aktuellen Ebene merken', null);
    add('ebene löschen', 'gemerkten Namen löschen', () => floorSet(''));
    if (AD.floors) {
      add('cat <ebene>', 'öffentliche Notizen einer Ebene zeigen, z. B. cat 02.dat (Endung egal)', null);
      for (const no of AD.floors()) add(`cat ${no}`, `öffentliche Notizen von Ebene ${no}`, () => cat(no, no), true);
    }
    if (AD.turn() != null) add('zug', 'nächster Zug: benutzte Programme wieder aktiv, NET-Aktionen auffüllen', () => { AD.nextTurn(); print(`Zug ${AD.turn()} beginnt. NET-Aktionen ${AD.na().n}/${AD.na().max}.`, 'hot'); });
    const { map: NA } = ready ? netMap() : { map: {} };
    const cost = (x) => (x?.cost ? ` [${x.cost} NET-Aktion · ${x.id}]` : x ? ` [keine NET-Aktion · ${x.id}]` : '');
    if (NA.jack) {
      const [inn, out] = pairOf(NA.jack.term);
      add(`${inn}`, `${NA.jack.term}: NET-Architektur betreten${cost(NA.jack)}`, () => jack(NA.jack, true));
      add(`${out}`, `${NA.jack.term}: sicher verlassen, Programme verlassen die Architektur${cost(NA.jack)}`, () => jack(NA.jack, false));
    }
    if (NA.other) add(`${NA.other.term.toLowerCase()}`, `${NA.other.term}: andere Handlung im NET, wenn die SL zustimmt${cost(NA.other)}`, otherUse);
    if (NA.move) add(`${NA.move.term.split(' ')[0].toLowerCase()} <ebene>`, `${NA.move.term}${cost(NA.move)}`, null);
    if (NA.file) add(`${NA.file.term.split(' ')[0].toLowerCase()}`, `${NA.file.term}${cost(NA.file)}`, fileUse);
    if (ready) add('aktionen', 'NET-Aktionen aus dem Buch mit ID und Prüfung', actions);
    const pv = NA.prog ? verbsOf(NA.prog.term) : null;
    for (const p of handles()) {
      const h = p.h;
      add(`prog ${h}`, `Werte und Status von ${p.name}`, () => progInfo(p));
      if (pv) {
        add(`prog ${h} ${pv[0]}`, `Status: ${ST.rez}${cost(NA.prog)}`, () => progSwitch(p, 'rez'), true);
        add(`prog ${h} ${pv[1]}`, `Status: ${ST.row}${cost(NA.prog)}`, () => progSwitch(p, 'row'), true);
      }
      for (const [w, s] of ST_TRACK) add(`prog ${h} ${w}`, `Status: ${ST[s]} (nur notieren)`, () => setSt(p, s), true);
      if (p.rezMax) {
        add(`prog ${h} itg -`, 'eine Integrität verlieren', () => rez(p, -1), true);
        add(`prog ${h} itg +`, 'eine Integrität zurück', () => rez(p, 1), true);
      }
      if (AD.remove) add(`prog ${h} ${AD.removeWord}`, AD.removeHelp, () => remove(p), true);
    }
    if (AD.heal) add('heilen', 'alle Programme auf volle Integrität', () => { AD.heal(); print('Alle Programme auf voller Integrität.', 'hot'); });
    if (AD.avail) for (const x of AD.avail()) add(`installieren ${x.name}`, x.hint || 'installieren', () => install(x));
    if (AD.decks) for (const d of AD.decks()) add(`deck ${d.name}`, 'gespeichertes Deck laden', () => { AD.loadDeck(d.id); print(`Deck „${d.name}“ geladen.`, 'hot'); });
    if (AD.setRunner) add('runner <name>', 'Namen des Netrunners setzen', null);
    // Interface apps from the book
    const apps = ready ? AD.apps() : [];
    for (const a of apps) {
      const s = a.name.toLowerCase().replace(/\s+/g, '-');
      const net = /NET-Aktion/i.test(a.desc || '');
      add(s, `würfeln: Interface ${AD.rank()} + 1W10 (${a.short || a.name})${net ? cost(NA.app) : ' [keine NET-Aktion]'}`, () => appUse(a));
      if (net && /mehrere\s+NET-Aktionen/i.test(a.desc || '')) add(`${s} <anzahl>`, `mit mehreren NET-Aktionen (laut Buch nach Vorgabe der SL)${cost(NA.app)}`, null);
      add(`${s} info`, 'Beschreibung aus dem Buch', () => appText(a, false), true);
      add(`${s} beispiel`, 'Beispiel aus dem Buch', () => appText(a, true), true);
      const dm = appDmg(a);
      if (dm) add(`${s} schaden`, `Schaden auswürfeln (${dm.n}W${dm.s})`, () => dmgRoll(a, dm), true);
    }
    if (AD.setRank) add('interface <rang>', 'Interface-Rang für die App-Proben', null);
    if (!ready && AD.scan) add('scan', 'deutsches Grundregelwerk scannen (Scan PDF)', () => AD.scan());
    if (!host && AD.hasCards?.()) add('karten', 'NetMode als Karten', () => { close(); open(AD, { mode: 'cards' }); });
    if (!host) add('vollbild', 'Browser-Vollbild an/aus', fullscreen);
    add('würfeln <XwY+Z>', 'würfeln, z. B. würfeln 2w6+5, oder einfach 2w6+5 / 1w10', null);
    add('roll <XwY+Z>', 'würfeln (wie würfeln), z. B. roll 1d10', null);
    add('clear', 'Ausgabe leeren', () => { T.log = []; print([]); });
    if (!host) add('exit', 'Terminal schließen (auch Esc)', close);
    return ready ? out : out.filter((c) => ['hilfe', 'help', 'würfeln <XwY+Z>', 'roll <XwY+Z>', 'scan', 'vollbild', 'clear', 'exit', 'karten'].includes(c.cmd));
  }

  function status() {
    const n = AD.na(), f = AD.floor();
    print(`NET-Aktionen ${n.max ? `${n.n}/${n.max}` : '–'} · Ebene ${f.no ? f.no + ' · ' : ''}${f.name || '— nicht gemerkt —'}${AD.turn() != null ? ` · Zug ${AD.turn()}` : ''}`, 'hot');
    listProgs();
  }
  function listProgs() {
    const list = handles();
    if (!list.length) return print('Keine Programme installiert.', 'dim');
    print(list.map((p) => `${p.h.padEnd(22)} ${(ST[p.status] || '').padEnd(14)} ${[statLine(p), rezTxt(p)].filter(Boolean).join('  ')}`));
  }
  function progInfo(p) {
    print(`${p.h} · ${p.cls || ''}`.replace(/ · $/, ''), 'hot');
    print([`Status: ${ST[p.status]}`, statLine(p), rezTxt(p)].filter(Boolean).join(' · '));
    const v = AD.ready() ? verbsOf(netMap().map.prog?.term || '') : null;
    print(`Befehle: prog ${p.h} ${[...(v || []), ...ST_TRACK.map(([w]) => w)].join(' | ')}${p.rezMax ? ` | itg - | itg + | itg <zahl>` : ''}`, 'dim');
  }
  /* ---------- actions shared by terminal and card view (they spend NET actions by book ID) ---------- */
  /** The CHAR//GEN dice overlay or a popup is showing (above NetMode): Esc closes that first. */
  const diceUp = () => [...document.querySelectorAll('.ck, .cgm')].some((x) => !x.hidden); // or a CHAR//GEN popup
  const NAm = () => (AD.ready() ? netMap().map : {});
  /** aktivieren / deaktivieren: a NET action (na.3). */
  function progSwitch(p, s) {
    if (p.status === s) return print(`${p.h} ist schon ${ST[s]}.`, 'dim');
    if (spend(NAm().prog, 1, p.h)) setSt(p, s);
  }
  const appNet = (a) => /NET-Aktion/i.test(a?.desc || '');
  const appMany = (a) => /mehrere\s+NET-Aktionen/i.test(a?.desc || '');
  /** Use an Interface app: a NET action (na.2), unless its book text says otherwise. */
  function appUse(a, n = 1) {
    if (!appNet(a)) print(`${a.name} kostet keine NET-Aktion: ${String(a.desc).split(/(?<=\.)\s/)[0]}`, 'dim');
    if (!appNet(a) || spend(NAm().app, n, a.name)) rollApp(a);
  }
  function otherUse() { const x = NAm().other; if (x && spend(x)) print(x.desc, 'dim'); }
  function fileUse() { const x = NAm().file; if (x) { print(`${x.term}: erledigt.`, 'hot'); print(x.desc, 'dim'); } }
  function setSt(p, s) {
    if (p.status === s) return print(`${p.h} ist schon ${ST[s]}.`, 'dim');
    AD.setStatus(p.id, s);
    print(`${p.h}: ${ST[s]}`, s === 'derez' ? 'bad' : 'hot');
  }
  function rez(p, d, abs) {
    if (!p.rezMax) return print(`${p.h} hat keine Integrität.`, 'bad');
    AD.rez(p.id, d, abs);
    const q = handles().find((x) => x.id === p.id);
    print(`${p.h}: ITG ${q?.rez ?? '–'}/${q?.rezMax ?? p.rezMax}${q?.status === 'derez' ? ' – desintegriert' : ''}`, q?.status === 'derez' ? 'bad' : 'hot');
  }
  function remove(p) { if (AD.remove(p.id) !== false) print(`${p.h}: ${AD.removeDone}`, 'hot'); }
  function install(x) { if (AD.install(x.id) !== false) print(`${x.name} installiert.`, 'hot'); }
  function na(d) {
    const v = AD.na();
    if (!v.max) return print('Kein Höchstwert für NET-Aktionen.', 'bad');
    const n = d === 'reset' ? v.max : Math.max(0, Math.min(v.max, v.n + d)), max = v.max;
    if (d !== 0) AD.naSet(n);
    print(`NET-Aktionen ${n}/${max}`, n ? 'hot' : 'bad');
  }
  function jack(x, on) {
    if (AD.jacked() === on) return print(on ? 'Schon eingeklinkt.' : 'Nicht eingeklinkt.', 'dim');
    if (on && AD.turnReset) { AD.turnReset(); print(`Neuer Netrun: Zug ${AD.turn()}, NET-Aktionen ${AD.na().n}/${AD.na().max}.`, 'hot'); } // jacking in starts the count anew
    if (!spend(x, 1, on ? 'einklinken' : 'ausklinken')) return;
    AD.jack(on);
    if (!on) handles().filter((p) => p.status === 'rez' || p.status === 'used').forEach((p) => AD.setStatus(p.id, 'row'));
    print(on ? 'Eingeklinkt. Verbindung zur NET-Architektur steht.' : 'Ausgeklinkt. Alle Programme haben die Architektur verlassen.', 'hot');
  }
  function actions() {
    const { map, notes } = netMap();
    const used = Object.values(map);
    for (const x of AD.netActs?.() || []) {
      const m = used.find((u) => u.id === x.id);
      print(`${x.id.padEnd(7)} ${m ? '✓' : '·'} ${x.term.padEnd(36)} ${x.cost ? '1 NET-Aktion' : 'keine NET-Aktion'}${x.page ? ` · S. ${AD.page(x.page)}` : ''}`, m ? '' : 'dim');
    }
    if (notes.length) print(notes, 'bad');
  }
  /** cat 02 / cat 02.dat: the notes the players may see on that floor, as file output. */
  function cat(no, file) {
    const r = AD.notes(no);
    if (!r) return print(`cat: ${file}: Datei oder Ebene nicht gefunden`, 'bad');
    if (r.hidden) return print(`cat: ${file}: Zugriff verweigert (Notizen sind nicht geteilt)`, 'bad');
    print(`── Ebene ${r.no}${r.label ? ' · ' + r.label : ''} ──`, 'hot');
    if (!r.files.length) return print('(keine öffentlichen Notizen)', 'dim');
    for (const x of r.files) {
      print(`[${x.name}]`, 'dim');
      print(x.text.split('\n'));
    }
  }
  function floorShow() { const f = AD.floor(); print(`Ebene ${f.no ? f.no + ' · ' : ''}${f.name || '— nicht gemerkt —'}`, 'hot'); }
  function floorSet(name) { AD.floorSet(name); print(name ? `Ebene gemerkt: ${name}` : 'Gemerkter Name gelöscht.', 'hot'); }
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.().catch(() => print('Vollbild nicht möglich.', 'bad'));
  }

  /* ---------- Interface apps: rolled right here, in the terminal ---------- */
  function appDmg(a) {
    const m = String(a?.desc || '').match(/(\d+)\s?W\s?(\d+)\s+Schaden/);
    return m ? { n: +m[1], s: +m[2] } : null;
  }
  function appText(a, ex) {
    print(`${a.name} · ${ex ? 'Beispiel' : 'Beschreibung'}${a.page ? ` · S. ${AD.page(a.page)}` : ''}`, 'hot');
    print((ex ? a.example : a.desc) || (ex ? 'Kein Beispiel im Buch gefunden.' : 'Keine Beschreibung gefunden.'));
  }
  const logRoll = (e) => { print(`> ${e.text}`, e.cls || 'hot', false); print(`  ${e.formula}`, 'dim'); renderCards(); }; // the page logs the roll itself
  function rollApp(a) {
    if (AD.rollApp) return AD.rollApp(a, logRoll); // CHAR//GEN: its dice animation, the result lands here too
    const crit = AD.crit() || {};
    const hi = crit.hi?.face ?? 10, lo = crit.lo?.face ?? 1;
    const rank = AD.rank();
    const d1 = rnd(10);
    const d2 = d1 === hi || d1 === lo ? rnd(10) : null;
    const total = rank + d1 + (d1 === hi ? d2 : d1 === lo ? -d2 : 0);
    print(`> ${a.name}: Interface ${rank} + 1W10 [${d1}]${d2 != null ? ` ${d1 === hi ? '+' : '−'} [${d2}] (${d1 === hi ? crit.hi?.name || 'Kritischer Erfolg' : crit.lo?.name || 'Kritischer Fehlschlag'})` : ''} = ${total}`, d2 != null && d1 === lo ? 'bad' : 'hot');
    const d = AD.iface?.() || {};
    if (!(d.except && a.name === d.except)) print(`  ${d.rule || 'Interface + 1W10 gegen SG'}${a.page ? ` · S. ${AD.page(a.page)}` : ''}`, 'dim');
    const dm = appDmg(a);
    if (dm) print(`  Bei Erfolg: ${a.name.toLowerCase().replace(/\s+/g, '-')} schaden (${dm.n}W${dm.s})`, 'dim');
  }
  /** 2w6+5, 1d10, w6-1, also with "würfeln" or "roll" in front. */
  function parseDice(v) {
    const m = String(v).trim().match(/^(?:(?:wurfeln|würfeln|roll|wurf)\s+)?(\d*)\s*[wd]\s*(\d+)\s*(?:([+\-−])\s*(\d+))?$/i);
    if (!m) return null;
    return { n: Math.max(1, Math.min(50, +m[1] || 1)), s: Math.max(2, Math.min(1000, +m[2])), plus: m[3] ? (m[3] === '+' ? 1 : -1) * Math.min(999, +m[4]) : 0 };
  }
  function diceRoll({ n, s, plus }) {
    if (AD.rollDice) return AD.rollDice(n, s, plus, logRoll); // CHAR//GEN: its dice animation, the result lands here too
    const dice = Array.from({ length: n }, () => rnd(s));
    const sum = dice.reduce((x, y) => x + y, 0);
    print(`> ${n}W${s}${plus ? (plus < 0 ? `−${-plus}` : `+${plus}`) : ''}: [${dice.join('+')}]${plus ? ` ${plus < 0 ? '−' : '+'} ${Math.abs(plus)}` : ''} = ${sum + plus}`, 'hot');
  }
  function dmgRoll(a, dm) {
    if (AD.rollDmg) return AD.rollDmg(a, logRoll);
    const dice = Array.from({ length: dm.n }, () => rnd(dm.s));
    print(`> ${a.name}: ${dm.n}W${dm.s} [${dice.join('+')}] = ${dice.reduce((x, y) => x + y, 0)} Schaden`, 'hot');
  }

  /* ---------- parsing, completion, keys ---------- */
  function run(raw) {
    raw = raw.trim();
    if (!raw) return;
    T.hist.unshift(raw); T.hi = -1;
    print(`$ ${raw}`, 'cmd');
    const src = raw.replace(/^\/+/, ''); // a typed slash is tolerated, commands have none
    const f = fold(src);
    const all = commands();
    const hit = all.find((c) => c.run && fold(c.cmd) === f);
    try {
      if (hit) hit.run();
      else if (!free(src, f)) {
        const m = matches(raw).filter((c) => c.run);
        if (m.length === 1) m[0].run();
        else print(AD.ready() ? `Unbekannter Befehl: ${raw}. hilfe zeigt alle Befehle.` : (AD.missing || 'Nicht bereit.'), 'bad');
      }
    } catch (e) { console.warn(e); print('Fehler beim Ausführen.', 'bad'); }
    render();
  }
  /** Commands with free text or numbers. */
  function free(src, f) {
    const dz = parseDice(src);
    if (dz) { diceRoll(dz); return true; } // dice work without the book too
    if (!AD.ready()) return false; // without the book only /scan and the basics
    let m;
    if ((m = src.match(/^ebene\s+(.+)$/i)) && fold(m[1]) !== 'loschen') { floorSet(m[1].trim().slice(0, 60)); return true; }
    const NA = AD.ready() ? netMap().map : {};
    if (NA.move && (m = src.match(/^(\S+)\s+(.+)$/)) && fold(m[1]) === fold(NA.move.term.split(' ')[0])) {
      const r = AD.move ? AD.move(m[2].trim()) : (AD.floorSet(m[2].trim().slice(0, 60)), m[2].trim());
      print(`${NA.move.term} (keine NET-Aktion): ${r}`, 'hot');
      return true;
    }
    if (NA.app && (m = src.match(/^(\S+)\s+(\d+)$/))) {
      const a = (AD.apps() || []).find((x) => fold(x.name.replace(/\s+/g, '-')) === fold(m[1]));
      if (a && /mehrere\s+NET-Aktionen/i.test(a.desc || '')) { appUse(a, Math.max(1, Math.min(9, +m[2]))); return true; }
    }
    if ((m = src.match(/^cat\s+(\S+)$/i)) && AD.notes) { cat(m[1].replace(/\.[^.]*$/, ''), m[1]); return true; }
    if ((m = f.match(/^na max (\d+)$/)) && AD.naMax) { AD.naMax(Math.max(1, Math.min(9, +m[1]))); na(0); return true; }
    if ((m = f.match(/^interface (\d+)$/)) && AD.setRank) { AD.setRank(Math.max(1, Math.min(10, +m[1]))); print(`Interface-Rang ${AD.rank()}.`, 'hot'); return true; }
    if ((m = src.match(/^runner\s+(.+)$/i)) && AD.setRunner) { AD.setRunner(m[1].trim().slice(0, 40)); print(`Netrunner: ${AD.who()}`, 'hot'); return true; }
    if ((m = f.match(/^prog (.+) itg [-+\d]+$/))) {
      const p = handles().find((x) => fold(x.h) === m[1]);
      if (p && !p.rezMax) { print(`${p.h}: maximale ITG unbekannt. In NETRUN unter der Karte eintragen oder per OCR lesen.`, 'bad'); return true; }
    }
    if ((m = f.match(/^prog (.+) itg (\d+)$/))) {
      const p = handles().find((x) => fold(x.h) === m[1]);
      if (p) { rez(p, +m[2], true); return true; }
    }
    return false;
  }
  /** Free-text commands typed in full: Enter runs them as typed, not the highlighted suggestion. */
  const isFree = (v) => {
    if (parseDice(v.replace(/^\/+/, ''))) return true;
    const f = fold(v.replace(/^\/+/, ''));
    if (/^prog .+ itg \d+$/.test(f)) return true;
    return commands().some((c) => /<[^>]+>$/.test(c.cmd) && f.length > fold(c.cmd.replace(/<[^>]+>$/, '')).length && f.startsWith(fold(c.cmd.replace(/<[^>]+>$/, ''))))
      && !commands().some((c) => c.run && fold(c.cmd) === f);
  };
  function matches(q) {
    const f = fold(q.replace(/^\/+/, ''));
    if (!f) return commands(); // empty input (Tab): every command there is, to scroll through
    const all = commands();
    const starts = all.filter((c) => fold(c.cmd).startsWith(f));
    const inner = all.filter((c) => !starts.includes(c) && !c.hide && fold(c.cmd).includes(f));
    return starts.concat(inner);
  }
  function suggest() {
    const input = el.querySelector('.dt-cmd');
    const ul = el.querySelector('.dt-sug');
    const v = input.value;
    T.list = v.trim() ? matches(v) : [];
    T.sel = T.list.length ? 0 : -1;
    const exact = T.list.length === 1 && fold(T.list[0].cmd) === fold(v);
    ul.hidden = !T.list.length || exact;
    ul.innerHTML = T.list.map((c, i) => `<li role="option" data-i="${i}" class="${i === T.sel ? 'on' : ''}" aria-selected="${i === T.sel}"><b>${esc(c.cmd)}</b><small>${esc(c.help)}</small></li>`).join('');
  }
  /** Tab on an empty prompt: every command, to scroll through. */
  function showAll() {
    const ul = el.querySelector('.dt-sug');
    T.list = commands(); T.sel = 0;
    ul.hidden = !T.list.length;
    ul.innerHTML = T.list.map((c, i) => `<li role="option" data-i="${i}" class="${i ? '' : 'on'}" aria-selected="${!i}"><b>${esc(c.cmd)}</b><small>${esc(c.help)}</small></li>`).join('');
  }
  function pick(i) {
    const c = T.list[i];
    if (!c) return;
    const input = el.querySelector('.dt-cmd');
    input.value = c.cmd.replace(/<[^>]+>$/, '').replace(/\s*$/, ' ');
    suggest();
    input.focus();
  }
  function onKey(e) {
    const input = e.target;
    const ul = el.querySelector('.dt-sug');
    const open = !ul.hidden && T.list.length;
    const mark = () => ul.querySelectorAll('li').forEach((li, i) => { li.classList.toggle('on', i === T.sel); li.setAttribute('aria-selected', i === T.sel); if (i === T.sel) li.scrollIntoView({ block: 'nearest' }); });
    if (e.key === 'Tab') { e.preventDefault(); if (open) pick(Math.max(0, T.sel)); else if (!input.value.trim()) showAll(); }
    else if (e.key === 'ArrowDown' && open) { e.preventDefault(); T.sel = (T.sel + 1) % T.list.length; mark(); }
    else if (e.key === 'ArrowUp' && open) { e.preventDefault(); T.sel = (T.sel - 1 + T.list.length) % T.list.length; mark(); }
    else if (e.key === 'ArrowUp' && T.hist.length) { e.preventDefault(); T.hi = Math.min(T.hist.length - 1, T.hi + 1); input.value = T.hist[T.hi]; }
    else if (e.key === 'ArrowDown' && T.hi >= 0) { e.preventDefault(); T.hi--; input.value = T.hi >= 0 ? T.hist[T.hi] : ''; }
    else if (e.key === 'Escape' && diceUp()) return; // Esc closes the dice overlay first
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (open) ul.hidden = true; else if (!host) close(); else input.blur(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const v = input.value;
      const exact = commands().some((c) => c.run && fold(c.cmd) === fold(v.replace(/^\/+/, '')));
      const c = open && T.sel >= 0 ? T.list[T.sel] : null;
      if (c && !exact && !/<[^>]+>$/.test(c.cmd) && !isFree(v)) input.value = c.cmd;
      ul.hidden = true;
      const cmd = input.value;
      input.value = '';
      run(cmd);
      suggest();
    }
  }


  /* ---------- NetMode as cards (CHAR//GEN): the same actions, buttons instead of commands ---------- */
  let cv = null;      // card view overlay
  let mode = 'term';
  const OWN_CARD = (() => {
    const px = ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'];
    const z = 12, x0 = 75 - 2.5 * z, y0 = 105 - 3.5 * z - 6;
    const cells = px.flatMap((r, y) => [...r].map((ch, x) => (ch === '#' ? `<rect x="${x0 + x * z}" y="${y0 + y * z}" width="${z - 1}" height="${z - 1}"/>` : ''))).join('');
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 210" width="750" height="1050" shape-rendering="crispEdges"><rect width="150" height="210" rx="8" fill="#0b0d12"/><rect x="5" y="5" width="140" height="200" rx="6" fill="none" stroke="#ff2a3d" stroke-width="3"/><g fill="#ff2a3d">${cells}</g></svg>`);
  })();
  function buildCards() {
    cv = document.createElement('div');
    cv.className = 'dc';
    cv.hidden = true;
    cv.setAttribute('role', 'dialog');
    cv.setAttribute('aria-modal', 'true');
    cv.setAttribute('aria-label', 'NetMode: Cyberdeck');
    document.body.appendChild(cv);
    cv.addEventListener('click', (e) => {
      const b = e.target.closest('[data-dc]');
      if (!b || b.disabled) return;
      const k = b.dataset.dc, list = handles(), p = list.find((x) => x.id === b.dataset.id);
      const apps = AD.ready() ? AD.apps() : [], a = apps[+b.dataset.i];
      const NA = NAm();
      if (k === 'close') return close();
      if (k === 'term') { close(); return open(AD); }
      if (k === 'na') na(+b.dataset.d);
      else if (k === 'na-reset') na('reset');
      else if (k === 'jack' && NA.jack) jack(NA.jack, !AD.jacked());
      else if (k === 'turn') { AD.nextTurn(); print(`Zug ${AD.turn()} beginnt. NET-Aktionen ${AD.na().n}/${AD.na().max}.`, 'hot'); }
      else if (k === 'del' && p) { if (confirm(`${p.h}: ${AD.removeHelp || 'entfernen'}?`)) remove(p); }
      else if (k === 'itg' && p) rez(p, +b.dataset.d);
      else if (k === 'app' && a) appUse(a, appMany(a) ? Math.max(1, +(cv.querySelector(`[data-many="${b.dataset.i}"]`)?.value) || 1) : 1);
      else if (k === 'app-info' && a) appText(a, false);
      else if (k === 'app-ex' && a) appText(a, true);
      else if (k === 'app-dmg' && a) dmgRoll(a, appDmg(a));
      else if (k === 'other') otherUse();
      else if (k === 'file') fileUse();
      else if (k === 'zoom' && p) { const z = cv.querySelector('.dc-zoom'); z.hidden = false; z.querySelector('img').src = AD.cardUrl?.(p) || OWN_CARD; z.querySelector('span').textContent = p.h; return; }
      else if (k === 'unzoom') { cv.querySelector('.dc-zoom').hidden = true; return; }
      renderCards();
    });
    cv.addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches('.dc-floor')) { floorSet(t.value.trim().slice(0, 60)); renderCards(); }
      if (t.matches('[data-pst]')) {
        const p = handles().find((x) => x.id === t.dataset.pst), s = t.value;
        // Program Row ↔ Aktiviert is the book's NET action (na.3); the other states are only noted, as in NETRUN
        if (p) ((s === 'rez' && p.status === 'row') || (s === 'row' && p.status === 'rez') ? progSwitch(p, s) : setSt(p, s));
        renderCards();
      }
      if (t.matches('[data-rezset]')) { const p = handles().find((x) => x.id === t.dataset.rezset); if (p && t.value !== '') rez(p, Math.max(0, +t.value), true); renderCards(); }
    });
    cv.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.dc-floor')) e.target.blur(); });
  }
  function renderCards() {
    if (!cv || cv.hidden) return;
    const ready = AD.ready(), NA = NAm(), v = AD.na(), fl = AD.floor(), list = handles();
    const cost = (x, n = 1) => (x?.cost ? `<i class="dc-cost" title="${esc(`${x.id} · ${x.term}`)}">${n} NA</i>` : '');
    const pips = v.max ? Array.from({ length: v.max }, (_, i) => `<i class="${i < v.n ? 'on' : ''}"></i>`).join('') : '';
    const pair = NA.jack ? pairOf(NA.jack.term) : null;
    // one column per program, exactly like the NETRUN Cyberdeck: card (turned by status, stamped), name, stats, ITG, status
    const switchHint = NA.prog ? `${NA.prog.term}: ${ST.row} ↔ ${ST.rez} kostet ${NA.prog.cost ? '1 NET-Aktion' : 'keine NET-Aktion'} (${NA.prog.id})` : '';
    const card = (p) => {
      const s = p.status, id = esc(p.id);
      const url = AD.cardUrl?.(p) || OWN_CARD;
      const side = s === 'used' || s === 'spent';
      const rot = (s === 'derez' ? 180 : 0) + (side ? 90 : 0);
      const st = STAMP[s] ? `<span class="stamp ${STAMP[s][2]}">${esc(tr(STAMP[s][0], STAMP[s][1]))}</span>` : '';
      const v = p.stats || {};
      const stats = p.kind === 'hw' ? '' : STATS.filter(([k]) => p.kind === 'ice' || (k !== 'per' && k !== 'spd'))
        .map(([k, sk, sd, fk, fd]) => `<span><abbr title="${esc(tr(fk, fd))}">${esc(tr(sk, sd))}</abbr><b>${v[k] ?? '–'}</b></span>`).join('');
      const pct = p.rezMax ? Math.max(0, Math.min(100, (p.rez ?? 0) / p.rezMax * 100)) : 0;
      const rezH = p.rezMax ? `<div class="rez"><span class="lbl"><abbr title="${esc(tr('fREZ', 'Integrität'))}">${esc(tr('stREZ', 'ITG'))}</abbr></span>
          <button class="mini" data-dc="itg" data-d="-1" data-id="${id}" title="−1 ${esc(tr('fREZ', 'Integrität'))}">−</button>
          <span><input class="num" type="number" min="0" max="${p.rezMax}" value="${p.rez ?? ''}" data-rezset="${id}" aria-label="${esc(tr('fREZ', 'Integrität'))}"><span class="sep">/</span>${p.rezMax}</span>
          <button class="mini" data-dc="itg" data-d="1" data-id="${id}" title="+1 ${esc(tr('fREZ', 'Integrität'))}">+</button></div>
        <div class="rezbar ${pct > 0 && pct <= 34 ? 'low' : ''}"><i style="width:${pct}%"></i></div>` : '';
      const tools = p.kind === 'hw' ? '' : `<select class="p-status st-${s}" data-pst="${id}" title="${esc([tr('tPStatus', ''), switchHint].filter(Boolean).join(' · '))}" aria-label="Status">
          ${Object.keys(PST).map((k) => `<option value="${k}" ${k === s ? 'selected' : ''}>${esc(pst(k))}</option>`).join('')}</select>`;
      const del = AD.remove ? `<button class="mini warn" data-dc="del" data-id="${id}" title="${esc(AD.removeHelp || 'entfernen')}" aria-label="${esc(AD.removeHelp || 'entfernen')}">✕</button>` : '';
      return `<div class="pcol st-${s} ${s === 'rez' || s === 'used' || s === 'derez' ? 'up' : ''} k-${p.kind}">
        <div class="slot ${side ? 'side' : ''} ${s === 'rez' ? 'active' : ''}">
          <div class="cardbox" data-dc="zoom" data-id="${id}" title="Groß anzeigen"><div class="card ${s === 'derez' ? 'derezzed' : ''}" style="--rot:${rot}deg"><img src="${esc(url)}" alt="${esc(p.h)}"></div>${st}</div>
          <span class="cname">${esc(p.h)}</span>
          <div class="p-stats">${stats ? `<div class="stats">${stats}</div>` : ''}</div>
          <div class="p-rez">${rezH}</div>
          <div class="p-tools">${tools}${del}</div>
        </div></div>`;
    };
    const apps = ready ? AD.apps() : [];
    cv.innerHTML = `
      <div class="dc-bar"><span>NETMODE · ${esc(AD.title)}${AD.who() ? ' · ' + esc(AD.who()) : ''}</span>
        <span><button class="dc-x" data-dc="term" title="Zum Terminal wechseln">⌨ Terminal</button><button class="dc-x" data-dc="close" title="Schließen (Esc)" aria-label="Schließen">×</button></span></div>
      <div class="dc-hud">
        <span class="dc-h ${v.n ? '' : 'bad'}"><small>NET-Aktionen</small><button data-dc="na" data-d="-1" title="Eine NET-Aktion verbrauchen">−</button><span class="dt-pips">${pips}</span><b>${v.max ? `${v.n}/${v.max}` : '–'}</b><button data-dc="na" data-d="1" title="Eine NET-Aktion zurückgeben">+</button><button data-dc="na-reset" title="Auf den Höchstwert">↺</button></span>
        ${pair ? `<span class="dc-h"><small>Verbindung</small><b>${AD.jacked() ? 'eingeklinkt' : 'ausgeklinkt'}</b><button class="dc-btn ${AD.jacked() ? '' : 'hot'}" data-dc="jack">${esc(cap(AD.jacked() ? pair[1] : pair[0]))} ${cost(NA.jack)}</button></span>` : ''}
        <label class="dc-h"><small>Ebene${fl.no ? ' ' + esc(fl.no) : ''}</small><input class="dc-floor" value="${esc(fl.name || '')}" placeholder="Namen merken …" maxlength="60" title="${esc(NA.move ? `${NA.move.term}: keine NET-Aktion` : 'Namen der aktuellen Ebene merken')}"></label>
        ${AD.turn() != null ? `<span class="dc-h"><small>Zug</small><b>${AD.turn()}</b><button class="dc-btn" data-dc="turn" title="Benutzte Programme wieder aktiv, NET-Aktionen auffüllen">Nächster Zug ▸</button></span>` : ''}
      </div>
      <div class="dc-main">
        <section class="dc-row">${list.length ? `<div class="program-row">${list.map(card).join('')}</div>` : '<p class="dc-dim">Keine Programme installiert.</p>'}</section>
        <aside class="dc-side">
          ${apps.length ? `<h3>Interface-Apps <small>Interface ${AD.rank()} + 1W10</small></h3><div class="dc-apps">${apps.map((a, i) => `<div class="dc-app">
            <button class="dc-btn hot" data-dc="app" data-i="${i}" title="${esc(a.short || '')}">${esc(a.name)} ${appNet(a) ? cost(NA.app) : ''}</button>
            ${appMany(a) ? `<input type="number" min="1" max="9" value="1" data-many="${i}" title="NET-Aktionen (laut Buch nach Vorgabe der SL)" aria-label="Anzahl NET-Aktionen">` : ''}
            ${appDmg(a) ? `<button class="dc-mini" data-dc="app-dmg" data-i="${i}" title="Schaden ${appDmg(a).n}W${appDmg(a).s}">${appDmg(a).n}W${appDmg(a).s}</button>` : ''}
            <button class="dc-mini" data-dc="app-info" data-i="${i}" title="Beschreibung aus dem Buch">ⓘ</button><button class="dc-mini" data-dc="app-ex" data-i="${i}" title="Beispiel aus dem Buch">Bsp.</button></div>`).join('')}</div>` : ''}
          <div class="dc-misc">${NA.other ? `<button class="dc-btn" data-dc="other" title="${esc(NA.other.desc)}">${esc(NA.other.term)} ${cost(NA.other)}</button>` : ''}${NA.file ? `<button class="dc-btn" data-dc="file" title="${esc(NA.file.desc)}">${esc(NA.file.term)}</button>` : ''}</div>
          ${AD.diceHTML ? `<div class="dc-dice">${AD.diceHTML()}</div>` : `<h3>Protokoll</h3><div class="dc-log">${T.log.slice(-40).map(line).join('')}</div>`}
        </aside>
      </div>
      <div class="dc-zoom" data-dc="unzoom" hidden><img alt=""><span></span></div>`;
    const lg = cv.querySelector('.dc-log');
    if (lg) lg.scrollTop = lg.scrollHeight;
  }
  const cap = (w) => String(w).charAt(0).toUpperCase() + String(w).slice(1);

  /* ---------- open / close ---------- */
  /** opts.host: an element to live in (no full screen, no closing by Esc). opts.mode 'cards': NetMode as cards. */
  function open(adapter, opts = {}) {
    AD = adapter;
    mode = opts.mode === 'cards' ? 'cards' : 'term';
    if (mode === 'cards') {
      if (!cv) buildCards();
      cv.hidden = false;
      document.body.classList.add('dt-lock');
      if (!T.log.length) print('NetMode · Karten. Jede NET-Aktion wird automatisch abgezogen.', 'dim');
      renderCards();
      return;
    }
    const h = opts.host || null;
    if (el && host !== h) { el.remove(); el = null; }
    host = h;
    if (!el) build();
    el.hidden = false;
    if (!host) document.body.classList.add('dt-lock');
    if (!T.log.length) {
      print(['DECK//TERM v1 · Verbindung zum Cyberdeck steht.', `Tippe hilfe für alle Befehle, Tab vervollständigt (leer: alle Befehle), ↑ holt frühere Befehle${host ? '' : ', Esc schließt'}.`], 'dim');
      if (!AD.ready()) print(AD.missing || 'Das deutsche Grundregelwerk fehlt.', 'bad');
    }
    render();
    if (!host || opts.focus) el.querySelector('.dt-cmd').focus({ preventScroll: true });
  }
  function close() {
    if (cv && !cv.hidden) { cv.hidden = true; document.body.classList.remove('dt-lock'); AD?.onClose?.(); return; }
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    el.hidden = true;
    document.body.classList.remove('dt-lock');
    AD?.onClose?.();
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !cv || cv.hidden || diceUp()) return;
    const z = cv.querySelector('.dc-zoom');
    if (z && !z.hidden) z.hidden = true; else close();
  });
  root.DeckTerm = { logRoll: (e) => logRoll(e), open, close, render, print, isOpen: () => (!!el && !el.hidden) || (!!cv && !cv.hidden), ownCard: OWN_CARD };
})(window);
