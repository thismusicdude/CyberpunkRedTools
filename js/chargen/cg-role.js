/* =========================================================
   CHAR//GEN — role ability tab: every role but the Netrunner (who has
   the Cyberdeck tab) gets a tab named after its ability. All text comes
   from the scanned rulebook (info().abilities, chapter "Den Job
   erledigen"): sections, rank entries, tables and examples. The entry
   for the character's rank is open and marked.
   Loaded after cg-play.js and uses its helpers and state.
   ========================================================= */
'use strict';

const ROLE_RANK = 4; // starting rank of every role ability, as elsewhere in CHAR//GEN
const abilityOf = () => { const r = role(); return (r && info().abilities?.[r.key]) || null; };
/** A tab for the role ability: not for Interface, whose rules live in the Cyberdeck tab. */
const hasRoleTab = () => !!abilityOf() && !(typeof hasIface === 'function' && hasIface());

/** "Charismatische Wirkung + 1W10 gegen SG 8 …": the book's roll for this ability, if it names one. */
function abilityRoll(a) {
  const all = a.blocks.flatMap((b) => b.parts.map((p) => p.p || '')).join(' ');
  const m = all.match(new RegExp(`${a.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\+ 1W(\\d+)[^.]*\\.`));
  return m ? { die: +m[1], text: m[0] } : null;
}
function rollAbility() {
  const a = abilityOf();
  const R = a && abilityRoll(a);
  if (!R) return;
  CgCheck.run({
    title: a.name,
    parts: [{ label: `${a.name} (Rollenfähigkeit)`, short: 'Rang', value: ROLE_RANK }],
    dice: R.die !== 10 ? { n: 1, s: R.die } : undefined,
    crit: info().crit,
    note: R.text,
    page: printed(a.page),
  });
}

function roleHTML() {
  const r = role();
  const a = abilityOf();
  if (!a) return `<section class="cgc pl-role"><p class="cgn warn">Die Rollenfähigkeit fehlt in den gespeicherten Buchdaten. Bitte das Regelbuch neu scannen (Scan PDF).</p></section>`;
  const cur = (b) => b.rank && ROLE_RANK >= b.rank[0] && ROLE_RANK <= b.rank[1];
  const table = (t) => `<div class="rl-tw"><table class="rl-t"><thead><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${t.rows.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const parts = (ps) => ps.map((p) => (p.p ? `<p>${esc(p.p)}</p>` : p.ul ? `<ul>${p.ul.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : p.table ? table(p.table) : p.dl ? `<dl class="rl-dl">${p.dl.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '')).join('');
  const pg = (b) => (b.page ? `<small class="rl-pg">S. ${printed(b.page)}</small>` : '');
  const ex = (b) => (b.ex ? fold(`rl-ex-${r.key}-${letters(b.ex.h)}`, esc(b.ex.h), `<p>${esc(b.ex.text)}</p>`, false, false, 'rl-ex') : '');
  const size = (b) => b.parts.reduce((n, p) => n + (p.p?.length || 0) + (p.ul?.join('').length || 0) + (p.table ? 600 : 0), 0);
  const R = abilityRoll(a);
  const body = a.blocks.map((b, i) => {
    if (!b.h) return `<div class="rl-intro">${parts(b.parts)}</div>${ex(b)}`;
    if (b.lvl === 1) return `<h4 class="rl-sec">${esc(b.h)}${pg(b)}</h4>${parts(b.parts)}${ex(b)}`;
    const here = cur(b);
    const head = `${esc(b.h)}${here ? ' <b class="rl-cur">Rang ' + ROLE_RANK + '</b>' : ''}${pg(b)}`;
    // rank entries: only the character's own is open; other entries open while short
    return fold(`rl-${r.key}-${i}`, head, parts(b.parts) + ex(b), false, here || (!b.rank && size(b) < 700), `rl-e${here ? ' cur' : ''}`);
  }).join('');
  return `<section class="cgc pl-role">
    <h3>${esc(a.name)}<small>Rollenfähigkeit · Rang ${ROLE_RANK}</small>${R ? `<button class="link rl-roll" data-act="rl-roll" title="${esc(R.text)}">Würfeln (${esc(a.name)} + 1W${R.die})</button>` : ''}<button class="link rl-roll" data-act="rl-print" title="${esc(a.name)} kompakt auf A4 drucken, dein Rang markiert">⎙ Drucken</button></h3>
    ${body}
    <p class="cgn">Regelbuch S. ${printed(a.page)}: ${esc(a.name)} (${esc(r.name)}-Rollenfähigkeit).</p>
  </section>`;
}

/* ---------------- print: the ability on A4, two columns, your rank marked; the boxed examples stay out ---------------- */
function rolePrintHTML() {
  const r = role(), a = abilityOf();
  const cur = (b) => b.rank && ROLE_RANK >= b.rank[0] && ROLE_RANK <= b.rank[1];
  const table = (t) => `<table class="ps-t rp-t"><thead><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${t.rows.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const parts = (ps) => ps.map((p) => (p.p ? `<p>${esc(p.p)}</p>` : p.ul ? `<ul>${p.ul.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
    : p.table ? table(p.table) : p.dl ? `<dl>${p.dl.map(([k, v]) => `<div><dt>${esc(k)}:</dt> <dd>${esc(v)}</dd></div>`).join('')}</dl>` : '')).join('');
  const pg = (b) => (b.page ? `<small>S. ${printed(b.page)}</small>` : '');
  const body = a.blocks.map((b) => {
    if (!b.h) return b.parts.length ? `<div class="rp-intro">${parts(b.parts)}</div>` : '';
    if (b.lvl === 1) return `<h2>${esc(b.h)}${pg(b)}</h2>${parts(b.parts)}`;
    const long = b.parts.reduce((n, p) => n + JSON.stringify(p).length, 0) > 1400; // long entries may break across columns
    return `<div class="rp-e${cur(b) ? ' cur' : ''}${long ? ' long' : ''}"><h3>${esc(b.h)}${cur(b) ? ` <b>Rang ${ROLE_RANK}</b>` : ''}${pg(b)}</h3>${parts(b.parts)}</div>`;
  }).join('');
  const who = S.handle || S.name;
  return `<header class="ps-head"><div class="ps-id"><h1>${esc(a.name)}</h1><p>${who ? `${esc(who)} · ` : ''}${esc(r.name)} · Rollenfähigkeit Rang ${ROLE_RANK} · Regelbuch S. ${printed(a.page)}</p></div><div class="ps-brand">Cyberpunk Red<br>Rollenfähigkeit</div></header>
    <div class="rp-cols">${body}</div>
    <h2 class="rp-notes">Notizen</h2>`;
}
async function rolePrint() {
  if (!abilityOf()) return;
  let el = document.getElementById('printSheet');
  if (!el) { el = document.createElement('div'); el.id = 'printSheet'; document.body.appendChild(el); }
  el.className = 'ps ps-role';
  el.innerHTML = rolePrintHTML();
  fillLastPage(el, 278, 3, true);
  cgPrintReady = true;
  window.print();
}

Object.assign(A, { 'rl-roll': () => rollAbility(), 'rl-print': () => rolePrint() });
