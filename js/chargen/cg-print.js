/* =========================================================
   CHAR//GEN — print sheet: a compact A4 character sheet, built
   only for printing (#printSheet, see css/print.css). The screen
   views stay as they are; nothing here is shown on screen.
   Loaded after cg-play.js and uses its helpers and state.
   ========================================================= */
'use strict';

/** Lifepath as short "question: answer" rows, people (friends, enemies, lovers) as one line each. */
function printLife() {
  const rows = [], people = [];
  const add = (k, v) => { if (v) rows.push([k, v]); };
  const rev = revengeT();
  for (const g of lifeTabs()) {
    for (const t of g.tables) {
      const v = S.lp[t.id] || {};
      if (isCount(t)) {
        (v.items || []).forEach((e, n) => {
          const cols = t.columns.map((c, ci) => ownTxt(`${t.id}:${n}:${ci}`) || cell(t, e.idxs[ci], ci)).filter(Boolean);
          if (e.rev != null && rev) cols.push(ownTxt(`${t.id}:${n}:rev`) || cell(rev, e.rev));
          people.push({ kind: e.name ? entryName(t) : '', name: e.name || `${entryName(t)} ${n + 1}`, text: cols.join(' · '), note: e.note || '' });
        });
      } else if (t.perColumn) t.columns.forEach((c, ci) => add(c, ownTxt(`${t.id}:${ci}`) || cell(t, v.idxs?.[ci], ci)));
      else if (ownText(t)) add(label(t), ownText(t));
      else add(label(t), `${cell(t, v.idx ?? 0, 0)}${isCulture(t) && v.lang ? ` (Muttersprache: ${v.lang})` : ''}`);
    }
  }
  const rl = role().lifepath || [];
  for (const t of rl) {
    if (t.choice) add(t.title, ownText(t) || t.choice[S.rlp[t.id]?.opt ?? 0]);
    else if (activeRL(rl, t)) add(t.title, ownText(t) || cell(t, S.rlp[t.id]?.idx ?? 0));
  }
  for (const x of (S.ownLife || []).filter((o) => o.k || o.v)) add(x.k || 'Eigenes', x.v);
  return { rows, people };
}

function printSheetHTML(learned = learnedOnly()) {
  const p = PS();
  const r = role(), d = derived(), I = info();
  const pen = (att) => { const m = mods(att).find((x) => x.short === 'Panzerung'); return m ? m.value : 0; };
  const box = (k, v, sub = '') => `<div class="ps-box"><small>${k}</small><b>${v}</b>${sub ? `<i>${sub}</i>` : ''}</div>`;
  const write = (k, v) => `<div class="ps-box ps-w"><small>${k}</small><b>${v}</b><span class="ps-line"></span></div>`;

  // stats, with the armor penalty in brackets
  const stats = STATS.map((s) => { const a = pen(s); return box(s, S.stats[s] ?? '–', a ? `(${(+S.stats[s] || 0) + a})` : ''); }).join('');

  // skills: two narrow tables; like the switch "gelernt" in the play view: only the learned ones, or every skill
  // of the book (the unlearned in grey)
  const skills = allSkillRows().filter((s) => !learned || s.lvl > 0).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const half = Math.ceil(skills.length / 2);
  const skTable = (list) => `<table class="ps-t ps-sk"><thead><tr><th>Fertigkeit</th><th>ATT</th><th class="n">St.</th><th class="n">Basis</th></tr></thead><tbody>
    ${list.map((s) => `<tr class="${s.lvl ? '' : 'z'}"><td>${esc(s.name)}</td><td>${esc(s.att)}</td><td class="n">${s.lvl}</td><td class="n"><b>${s.att ? (+S.stats[s.att] || 0) + s.lvl : '–'}</b></td></tr>`).join('')}</tbody></table>`;

  // equipment from the inventory of the play view
  const items = (cat) => S.inv.filter((x) => x.cat === cat);
  const qty = (x) => (+x.qty > 1 ? `${x.qty}× ` : '');
  const weapons = items('weapon');
  const wTable = weapons.length ? `<table class="ps-t"><thead><tr><th>Waffe</th><th>Fertigkeit</th><th class="n">Basis</th><th class="n">Schaden</th><th class="n">AF</th><th class="n">Mag.</th></tr></thead><tbody>
    ${weapons.map((w) => { const att = weaponAtt(w); const base = (+S.stats[att] || 0) + skillLvl(w.skill) + pen(att);
      return `<tr><td>${w.eq ? '' : '<span class="ps-off">○ </span>'}${esc(w.name)}</td><td>${esc(w.skill || '–')}</td><td class="n"><b>${base}</b></td><td class="n"><b>${esc(w.dmg || '–')}</b></td><td class="n">${esc(w.rof || 1)}</td><td class="n">${w.mag ? `${esc(w.mag)}` : '–'}</td></tr>`; }).join('')}</tbody></table>` : '';
  const armor = items('armor');
  const aTable = armor.length ? `<table class="ps-t"><thead><tr><th>Panzerung</th><th>Zone</th><th class="n">SW</th><th class="n">aktuell</th><th>Malus</th></tr></thead><tbody>
    ${armor.map((a) => `<tr><td>${a.eq ? '' : '<span class="ps-off">○ </span>'}${esc(a.name)}</td><td>${esc(a.slot || '–')}</td><td class="n"><b>${esc(a.sp ?? '–')}</b></td><td class="n ps-fill">${a.spNow != null && a.spNow !== a.sp ? esc(a.spNow) : ''}</td><td>${esc(a.pen || '–')}</td></tr>`).join('')}</tbody></table>` : '';
  const cyber = items('cyber');
  const list = (title, arr, fmt) => (arr.length ? `<p class="ps-inl"><b>${title}</b> ${arr.map(fmt).join(', ')}</p>` : '');
  const progs = typeof progOfItem === 'function' ? S.inv.filter((x) => progOfItem(x)) : [];
  const gear = items('gear').filter((x) => !progs.includes(x));

  // death save and critical injuries, values from the book
  const R = CgTrauma.rules(I);
  const crits = CgTrauma.injuries(p, I);
  const wounds = (I.wounds || []).map((w) => `${w.name.replace(/ Verwundet$/, '')}: ${w.effect}`).join(' · ');
  const life = printLife();

  return `<header class="ps-head">
      ${S.pic ? `<img class="ps-pic" src="${S.pic}" alt="">` : ''}
      <div class="ps-id"><h1>${esc(S.handle || S.name || 'Ohne Namen')}</h1>
        <p>${[S.handle && S.name ? esc(S.name) : '', esc(r.name), r.ability ? `${esc(r.ability)} ${roleRank()}` : ''].filter(Boolean).join(' · ')}</p></div>
      ${S.logo ? `<img class="ps-logo" src="${S.logo}" alt="">` : ''}
      <div class="ps-brand">Cyberpunk RED<br>Charakterbogen</div>
    </header>
    <div class="ps-stats">${stats}</div>
    <div class="ps-vit">
      ${write('TP', d.hp)}${box('Schwer verw.', `&lt; ${Math.ceil(d.hp / 2)}`)}${box('Traumaprobe', d.death)}
      ${write('MEN', `${d.hum}<small>/${d.humMax}</small>`)}${box('EMP akt.', d.empNow)}${write('Glück', luckMax())}${write('Eurobucks', euro(p.money))}
    </div>
    <div class="ps-cols">
      <section class="ps-sec"><h2>Fertigkeiten</h2><div class="ps-sk2">${skTable(skills.slice(0, half))}${skTable(skills.slice(half))}</div></section>
      <section class="ps-sec">
        ${wTable ? `<h2>Waffen</h2>${wTable}` : ''}
        ${aTable ? `<h2>Panzerung</h2>${aTable}` : ''}
        <h2>Ausrüstung</h2>
        ${list('Cyberware', cyber, (x) => `${qty(x)}${esc(x.name)}${x.hl ? ` <small>−${x.hl * Math.max(1, +x.qty || 1)} MEN</small>` : ''}`)}
        ${list('Munition', items('ammo'), (x) => `${qty(x)}${esc(x.name)}`)}
        ${list('Ausrüstung', gear, (x) => `${qty(x)}${esc(x.name)}`)}
        ${list('Programme', progs, (x) => `${qty(x)}${esc(x.name)}`)}
        ${list('Mode', items('mode'), (x) => `${qty(x)}${esc(x.name)}`)}
        <div class="ps-fill" aria-hidden="true"><div>${'<div class="ps-line"></div>'.repeat(60)}</div></div>
      </section>
    </div>
    <section class="ps-sec ps-trauma"><h2>Traumaprobe &amp; Kritische Verletzungen</h2>
      ${R ? `<p class="ps-rule">${R.n}W${R.die} + Malus muss unter ${R.stat} <b>${d.death}</b> liegen, eine ${R.fail} scheitert immer. Jede Probe +${R.step} Malus, jeder Treffer im tödlich verwundeten Zustand +${R.hitStep} und eine Kritische Verletzung (${R.critBonus} Bonusschaden). Regeln S. ${printed(R.page)}.</p>` : ''}
      ${wounds ? `<p class="ps-rule">${esc(wounds)}</p>` : ''}
      <div class="ps-crit">${crits.map((c) => `<div><b>${esc(c.row.name)}</b> <small>${CgTrauma.LOC[c.loc]}${c.row.base ? ` · Traumaprobe +${c.row.base}` : ''}</small> ${esc(c.row.effect)}</div>`).join('')}
        ${Array.from({ length: Math.max(2, 4 - crits.length) }, () => '<div class="ps-line"></div>').join('')}
        <div class="ps-mal">Malus: <span class="ps-line"></span></div></div>
    </section>
    <section class="ps-sec ps-life"><h2>Lebensweg</h2>
      <dl>${life.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${life.people.length ? `<ul class="ps-people">${life.people.map((x) => `<li><b>${esc(x.name)}</b> <small>${esc(x.kind)}</small> ${esc(x.text)}${x.note ? ` <i>${esc(x.note)}</i>` : ''}</li>`).join('')}</ul>` : ''}
    </section>
    <section class="ps-sec ps-notes"><h2>Notizen</h2>${S.notes ? `<p>${esc(S.notes)}</p>` : '<div class="ps-line"></div><div class="ps-line"></div>'}</section>`;
}
/** Writing lines down to the end of the last page, never onto a new one. A hidden copy is laid out in columns as high
   as the printable part of an A4 page (297 mm minus the @page margins): every column breaks like a printed page
   (sections that must not split, the two-column lists inside), so the copy shows where the content really ends.
   Then the most lines that still end on that page, less `spare` lines (room for other browsers and printer margins). */
function fillLastPage(el, top = 278, spare = 4) {
  const mm = 96 / 25.4, W = 192 * mm, H = top * mm;
  const m = document.createElement('div');
  m.id = 'psMeasure'; m.className = `ps ${el.className}`; m.innerHTML = el.innerHTML;
  m.style.cssText = `width:${W}px;height:${H}px;columns:${W}px;column-gap:0;column-fill:auto;`;
  document.body.appendChild(m);
  const x0 = m.getBoundingClientRect().left;
  const pageOf = (node) => { const r = [...node.getClientRects()].pop(); return r ? Math.floor((r.left - x0 + 1) / W) : 0; };
  const last = [...m.children].reverse().find((c) => c.getClientRects().length);
  const page = last ? pageOf(last) : 0;
  const box = document.createElement('div');
  box.className = 'ps-endlines';
  m.appendChild(box);
  const fits = (n) => { box.innerHTML = '<div class="ps-line"></div>'.repeat(n); return pageOf(box.lastElementChild) === page; };
  let lo = 0, hi = 70;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (fits(mid)) lo = mid; else hi = mid - 1; }
  m.remove();
  const n = lo - spare;
  if (n > 0) el.insertAdjacentHTML('beforeend', `<div class="ps-endlines" aria-hidden="true">${'<div class="ps-line"></div>'.repeat(n)}</div>`);
}

/* ---------------- cards: weapons, armor, equipment ----------------
   Same size as the program cards of the deck (63 × 88 mm, nine per A4 page, cut along the dashed lines).
   Values from the inventory, descriptions from the book (scanned PDF). Tick boxes for the magazine and the SW
   of armor are marked in pencil, so a card can be erased and used again. */
const bookItem = (x) => catOf(x) || catFind(x.name, [x.cat]);
const itemDesc = (x) => bookItem(x)?.desc || '';
function cardItems(withDeck) {
  const inv = S.inv.filter((x) => (+x.qty || 0) > 0 || x.qty == null);
  const prog = (x) => typeof progOfItem === 'function' && progOfItem(x);
  return {
    weapon: inv.filter((x) => x.cat === 'weapon'),
    armor: inv.filter((x) => x.cat === 'armor'),
    gear: inv.filter((x) => x.cat === 'gear' && itemDesc(x) && !(withDeck && prog(x))), // programs: on the deck's cards
  };
}
const CARD_LINES = '<div class="ps-line"></div>'.repeat(22); // cut off at the card's end
function itemCardHTML(x) {
  if (!x) return `<div class="pd-card k-blank"><div class="pd-top"><b class="pd-name"><span class="ps-line"></span></b><small></small></div><div class="pd-desc">${CARD_LINES}</div><div class="pd-foot"></div></div>`;
  const c = bookItem(x);
  const val = (v) => (v == null || v === '' ? '' : esc(v));
  const box = (k, v) => `<div class="pd-v"><small>${k}</small><b>${val(v)}</b></div>`;
  const ticks = (k, n, sub = '') => (n > 0 ? `<div class="pd-itg"><small>${k}</small><span>${pdBoxes(Math.min(60, n))}</span><b>${n}${sub ? ` <small>${esc(sub)}</small>` : ''}</b></div>` : '');
  let kind = '', stats = [], rows = '', extra = '';
  if (x.cat === 'weapon') {
    const att = weaponAtt(x), pen = mods(att).find((m) => m.short === 'Panzerung')?.value || 0;
    kind = ['Waffe', x.skill].filter(Boolean).join(' · ');
    stats = [box('Basis', att ? (+S.stats[att] || 0) + skillLvl(x.skill) + pen : '–'), box('Schaden', x.dmg || '–'), box('AF', x.rof || 1), ...(c?.hands ? [box('Hände', c.hands)] : [])];
    rows = ticks('Mag.', +x.mag || 0, x.ammo);
    const rr = rangeRow(x);
    if (rr) rows += `<table class="pd-rng"><tr>${rr.t.dists.map((d) => `<th>${esc(d)}</th>`).join('')}</tr><tr>${rr.r.dvs.map((v) => `<td>${v == null ? '–' : esc(v)}</td>`).join('')}</tr></table>`;
    if (x.extra && !/^keine$/i.test(x.extra)) extra += `<p><b>Besonderheiten:</b> ${esc(x.extra)}</p>`;
    if (c) extra += `<p><b>Verbergen:</b> ${c.hide ? 'ja' : 'nein'}</p>`;
  } else if (x.cat === 'armor') {
    kind = ['Panzerung', x.slot].filter(Boolean).join(' · ');
    stats = [box('SW', x.sp ?? '–'), box('Malus', x.pen || '–')];
    rows = ticks('SW', +x.sp || 0) + (c?.shield ? ticks('TP', +c.shield || 0) : '');
  } else kind = [KIND_NAMES[c?.kind] || catName(x.cat), c?.group].filter(Boolean).join(' · ');
  if (+x.qty > 1) kind += ` · ${x.qty}×`;
  const desc = c?.desc || '';
  const note = x.note ? `<p><i>${esc(x.note)}</i></p>` : '';
  const text = extra + (desc ? `<p>${esc(desc)}</p>` : '') + note;
  const page = c?.descPage || c?.page;
  return `<div class="pd-card k-${x.cat}">
    <div class="pd-top"><b class="pd-name">${esc(x.name)}</b><small>${esc(kind)}</small></div>
    ${stats.length ? `<div class="pd-stats">${stats.join('')}</div>` : ''}${rows}
    <div class="pd-desc ${text.length > 950 ? 'long' : ''}">${text}${desc ? '' : CARD_LINES}</div>
    <div class="pd-foot">${page ? `Seite ${printed(page)}` : ''}${c?.price != null ? `<span>${c.price} Euro</span>` : ''}</div>
  </div>`;
}

/* ---------------- glossary ----------------
   The abbreviations on the sheet and the cards, written out as the book does: attributes from the book's list,
   the rest from "Begriff (ABK)" in the book's text (scanned PDF). */
const GLOSS_KEYS = ['ATT', 'TP', 'MEN', 'SW', 'AF', 'SG', 'WAH', 'TEM', 'ANG', 'VER', 'ITG'];
function glossRows() {
  const I = info(), st = I.stats || {}, ab = I.abbr || {};
  return [...STATS.filter((k) => st[k]).map((k) => [k, st[k].name, st[k].page]), ...GLOSS_KEYS.filter((k) => ab[k]).map((k) => [k, ab[k].term, ab[k].page ?? (k === 'ATT' ? st.INT?.page : null)])];
}
function glossHTML() {
  const rows = glossRows();
  return `<header class="ps-head"><div class="ps-id"><h1>Glossar</h1><p>Die Abkürzungen auf Bogen und Karten, ausgeschrieben wie im Regelbuch.</p></div><div class="ps-brand">Cyberpunk Red<br>Glossar</div></header>
    <table class="ps-t pg-t"><thead><tr><th>Abkürzung</th><th>Begriff</th><th class="n">Seite</th></tr></thead>
    <tbody>${rows.map(([k, v, pg]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td><td class="n">${pg ? printed(pg) : ''}</td></tr>`).join('')}</tbody></table>`;
}

/* ---------------- what to print ----------------
   The print button opens a dialog: character sheet (with the switch "gelernt"), role ability, Cyberdeck and
   cards. The choice is kept in this browser; Ctrl+P prints the last choice. */
const LS_PRINT = 'netrun-cg:print';
function printOpts() {
  let o = {};
  try { o = JSON.parse(localStorage.getItem(LS_PRINT)) || {}; } catch { /* private mode */ }
  return { sheet: o.sheet ?? true, learned: o.learned ?? learnedOnly(), role: !!o.role, deck: !!o.deck, deckInv: o.deckInv ?? true, weapon: !!o.weapon, armor: !!o.armor, gear: !!o.gear, gloss: !!o.gloss };
}
const savePrintOpts = (o) => { try { localStorage.setItem(LS_PRINT, JSON.stringify(o)); } catch { /* private mode */ } };
const canRole = () => typeof hasRoleTab === 'function' && hasRoleTab();
const canDeck = () => typeof deckOf === 'function' && !!deckOf();

/** Fill #printSheet: every chosen part starts on a new page; lines fill the last page of the sheet and the role. */
function renderPrint(o) {
  if (!S || typeof DB === 'undefined' || !DB) return 0;
  PS();
  let el = document.getElementById('printSheet');
  if (!el) { el = document.createElement('div'); el.id = 'printSheet'; document.body.appendChild(el); }
  el.className = 'ps';
  el.innerHTML = '';
  const parts = [];
  if (o.sheet) parts.push(['ps-char', printSheetHTML(o.learned), (p) => fillLastPage(p)]);
  if (o.role && canRole()) parts.push(['ps-role', rolePrintHTML(), (p) => fillLastPage(p)]);
  const d = o.deck && canDeck() ? deckOf() : null;
  if (d) parts.push(['ps-deck', deckPageHTML(d)]);
  const its = cardItems(!!d);
  const cards = [...(d ? [...deckProgs(d), ...(o.deckInv ? invProgCards() : [])].map(deckCardHTML) : []), ...['weapon', 'armor', 'gear'].flatMap((k) => (o[k] ? its[k].map(itemCardHTML) : []))];
  if (d || cards.length) {
    const free = cards.length ? (9 - (cards.length % 9)) % 9 : 9; // fill the last page with blank cards
    const blank = d ? deckCardHTML(null) : itemCardHTML(null);
    parts.push(['ps-cards', `<div class="pd-cards">${cards.join('')}${blank.repeat(free)}</div>`]);
  }
  if (o.gloss && glossRows().length) parts.push(['ps-gloss', glossHTML()]);
  for (const [cls, html, fill] of parts) {
    const p = document.createElement('div');
    p.className = `ps-part ${cls}`;
    p.innerHTML = html;
    el.appendChild(p);
    fill?.(p);
  }
  return parts.length;
}
let cgPrintReady = false; // the sheet is built: beforeprint must not rebuild it
async function printDoc(o) {
  if (!renderPrint(o)) return;
  await Promise.all([...document.querySelectorAll('#printSheet img')].map((im) => im.decode().catch(() => {})));
  cgPrintReady = true;
  window.print();
}
/** Print dialog of the print button. */
function cgPrint() {
  PS();
  const o = printOpts(), all = [cardItems(false), cardItems(true)];
  let its = all[o.deck && canDeck() ? 1 : 0];
  const d = canDeck() ? deckOf() : null, a = canRole() ? abilityOf() : null;
  const nInv = d ? invProgCards().length : 0;
  const opt = (k, title, sub, on = true) => `<label class="pp-opt${on ? '' : ' off'}"><input type="checkbox" data-pp="${k}" ${o[k] && on ? 'checked' : ''} ${on ? '' : 'disabled'}><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span></label>`;
  const n = (k) => its[k].length;
  const cnt = (k) => `${n(k)} Karte${n(k) === 1 ? '' : 'n'}`;
  const body = `<div class="pp">
    ${opt('sheet', 'Charakterbogen', 'Werte, Fertigkeiten, Ausrüstung, Lebensweg')}
    <div class="pp-sub">${opt('learned', 'gelernt', 'Nur gelernte Fertigkeiten. Aus: alle Fertigkeiten des Buchs, ungelernte grau.')}</div>
    ${a ? opt('role', `Rollenfähigkeit: ${esc(a.name)}`, `Rang ${roleRank()}, Text aus dem Regelbuch`) : ''}
    ${d ? opt('deck', `Cyberdeck: ${esc(d.name)}`, `Übersicht und Karten der installierten Programme (${deckProgs(d).length})`) : ''}
    ${d ? `<div class="pp-sub pp-deck">${opt('deckInv', 'Programme aus dem Inventar', `${nInv} Karte${nInv === 1 ? '' : 'n'}, alle nicht installierten Programme und Hardware`, nInv > 0)}</div>` : ''}
    <h4>Karten zum Ausschneiden <small>9 pro Seite, Größe der Programmkarten</small></h4>
    ${opt('weapon', 'Waffen', cnt('weapon'), n('weapon') > 0)}
    ${opt('armor', 'Panzerung', cnt('armor'), n('armor') > 0)}
    ${opt('gear', 'Ausrüstung mit Beschreibung', `<span class="pp-n">${cnt('gear')}</span>${d ? ' · ohne Programme, wenn das Cyberdeck mitgedruckt wird' : ''}`, all[0].gear.length > 0)}
    <h4>Anhang</h4>
    ${opt('gloss', 'Glossar', `${glossRows().length} Abkürzungen ausgeschrieben, mit Seite im Regelbuch · eigene letzte Seite`, glossRows().length > 0)}
  </div>`;
  const foot = `<button class="btn" data-m="close">Abbrechen</button><button class="btn btn-hot" data-m="go" autofocus>Drucken</button>`;
  const read = () => {
    const x = { ...printOpts() };
    modalEl.querySelectorAll('[data-pp]').forEach((i) => { if (!i.disabled) x[i.dataset.pp] = i.checked; });
    return x;
  };
  const sync = () => {
    const x = read();
    its = all[x.deck && d ? 1 : 0];
    modalEl.querySelector('.pp-n').textContent = cnt('gear');
    modalEl.querySelector('.pp-sub').classList.toggle('off', !x.sheet);
    modalEl.querySelector('.pp-deck')?.classList.toggle('off', !x.deck);
    modalEl.querySelector('[data-m="go"]').disabled = !(x.sheet || (x.role && a) || (x.deck && d) || (x.gloss && glossRows().length) || ['weapon', 'armor', 'gear'].some((k) => x[k] && n(k)));
  };
  modal('Drucken', body, foot, {
    change: () => { savePrintOpts(read()); sync(); },
    go: () => { const x = read(); savePrintOpts(x); closeModal(); printDoc(x); },
  });
  sync();
}
window.addEventListener('beforeprint', () => { if (!cgPrintReady) renderPrint(printOpts()); });
window.addEventListener('afterprint', () => { cgPrintReady = false; });
