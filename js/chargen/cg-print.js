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

function printSheetHTML() {
  const p = PS();
  const r = role(), d = derived(), I = info();
  const pen = (att) => { const m = mods(att).find((x) => x.short === 'Panzerung'); return m ? m.value : 0; };
  const box = (k, v, sub = '') => `<div class="ps-box"><small>${k}</small><b>${v}</b>${sub ? `<i>${sub}</i>` : ''}</div>`;
  const write = (k, v) => `<div class="ps-box ps-w"><small>${k}</small><b>${v}</b><span class="ps-line"></span></div>`;

  // stats, with the armor penalty in brackets
  const stats = STATS.map((s) => { const a = pen(s); return box(s, S.stats[s] ?? '–', a ? `(${(+S.stats[s] || 0) + a})` : ''); }).join('');

  // skills: two narrow tables; like the switch "gelernt" in the play view: only the learned ones, or every skill
  // of the book (the unlearned in grey)
  const skills = allSkillRows().filter((s) => !learnedOnly() || s.lvl > 0).sort((a, b) => a.name.localeCompare(b.name, 'de'));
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
        <p>${[S.handle && S.name ? esc(S.name) : '', esc(r.name), r.ability ? `${esc(r.ability)} 4` : '', esc(method().name)].filter(Boolean).join(' · ')}</p></div>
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
/** Fill #printSheet right before the browser prints (menu, Ctrl+P or the print button). */
function renderPrintSheet() {
  if (!S || typeof DB === 'undefined' || !DB) return;
  let el = document.getElementById('printSheet');
  if (!el) { el = document.createElement('div'); el.id = 'printSheet'; document.body.appendChild(el); }
  el.className = 'ps';
  el.innerHTML = printSheetHTML();
  fillLastPage(el);
}
/** Writing lines down to the end of the last page: lay out a hidden copy with the print rules, follow the page
   breaks (sections are never split) and add as many lines as the room left on the last page holds. */
function fillLastPage(el, top = 278, foot = 3, oneOnly = false) { // oneOnly: columns cannot be followed across pages, so past page 1 only a few lines // A4 297 mm minus the @page margins (9 + 10); foot: safety room
  const m = document.createElement('div');
  m.id = 'psMeasure'; m.className = el.className; m.innerHTML = el.innerHTML;
  document.body.appendChild(m);
  const mm = 96 / 25.4, page = top * mm;
  let y = 0, prev = 0;
  for (const c of m.children) {
    const h = c.offsetHeight;
    y += Math.max(0, c.offsetTop - prev); prev = c.offsetTop + h;
    const end = (Math.floor(y / page) + 1) * page;
    const whole = getComputedStyle(c).breakInside === 'avoid' || c.querySelector(':scope > .ps-sec');
    if (whole && y + h > end && h <= page) y = end;
    y += h;
  }
  m.remove();
  const n = oneOnly && y > page ? 6 : Math.floor(((page - (y % page)) / mm - foot) / 4.6);
  if (n > 0) el.insertAdjacentHTML('beforeend', `<div class="ps-endlines" aria-hidden="true">${'<div class="ps-line"></div>'.repeat(n)}</div>`);
}
let cgPrintReady = false; // the print button built the sheet: beforeprint must not rebuild it
async function cgPrint() {
  renderPrintSheet();
  await Promise.all([...document.querySelectorAll('#printSheet img')].map((im) => im.decode().catch(() => {})));
  cgPrintReady = true;
  window.print();
}
window.addEventListener('beforeprint', () => { if (!cgPrintReady) renderPrintSheet(); });
window.addEventListener('afterprint', () => { cgPrintReady = false; });
