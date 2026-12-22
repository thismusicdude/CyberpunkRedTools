/* =========================================================
   CHAR//GEN — role ability tab: every role but the Netrunner (who has
   the Cyberdeck tab) gets a tab named after its ability. All text comes
   from the scanned rulebook (info().abilities, chapter "Den Job
   erledigen"): sections, rank entries, tables and examples. The entry
   for the character's rank is open and marked.
   Loaded after cg-play.js and uses its helpers and state.
   ========================================================= */
'use strict';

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
    parts: [{ label: `${a.name} (Rollenfähigkeit)`, short: 'Rang', value: roleRank() }],
    dice: R.die !== 10 ? { n: 1, s: R.die } : undefined,
    crit: info().crit,
    note: R.text,
    page: printed(a.page),
  });
}

/* ---------------- rolls named in the book's text: a red button above the table or paragraph ----------------
   Found in the parsed text, nothing is listed here: tables with a "Wurf" column, checks whose terms are all on the
   sheet (attribute, skill, this ability's rank + 1W10), plain rolls ("Würfle 1W6 und addiere 1"), a chance
   ("Chance von 3 zu 10"), a roll at or under the rank and damage dice. */
const ATT_RE = new RegExp(`\\b(${STATS.join('|')})$`);
let AB_ROLLS = [];
function termValue(term, a) {
  const t = term.trim().replace(/^.*\b(?:du|er|sie|man|auf)\s+/, '');
  const att = t.match(ATT_RE);
  if (att && !/passende/.test(t)) return { label: att[1], short: att[1], value: +S.stats[att[1]] || 0 };
  const ab = letters(a.name);
  if (letters(t).endsWith(ab) || (/rang$/i.test(t) && letters(t).replace(/^deine?n?/, '').startsWith(ab.slice(0, 6)))) return { label: `${a.name} (Rollenfähigkeit)`, short: 'Rang', value: roleRank() };
  const sk = t.match(/Fertigkeit\s+(\p{Lu}[\p{L}/ ()-]*)$/u);
  if (sk) {
    const k = letters(sk[1]);
    const hit = (S.skills || []).find((x) => letters(baseName(x.name)).startsWith(k));
    return { label: sk[1], short: sk[1], value: hit ? +hit.lvl || 0 : 0 };
  }
  return null;
}
function rollsIn(text, a) {
  const out = [], used = [];
  const take = (m) => { if (used.some(([x, y]) => m.index < y && m.index + m[0].length > x)) return false; used.push([m.index, m.index + m[0].length]); return true; };
  for (const m of text.matchAll(/Chance von (\d+) zu (\d+)(?:, dass ([^.]+))?/g)) if (take(m)) out.push({ kind: 'dice', n: 1, s: +m[2], at: +m[1], what: m[3] || '', label: `1W${m[2]}, ${m[1]} oder weniger` });
  for (const m of text.matchAll(/(\d*)W(\d+) auf oder unter deine[mr]? (\p{L}+)/gu)) if (take(m)) out.push({ kind: 'dice', n: +m[1] || 1, s: +m[2], at: roleRank(), what: m[3], label: `1W${m[2]}, höchstens ${roleRank()}` });
  for (const m of text.matchAll(/((?:(?:(?!\d*W\d)[^.:;+])+ \+ )+)1W10\b/g)) {
    const terms = m[1].split(' + ').filter((x) => x.trim());
    const vals = terms.map((x) => termValue(x, a));
    if (vals.length && vals.every(Boolean) && take(m)) out.push({ kind: 'check', parts: vals, label: `${vals.map((v) => v.short === 'Rang' ? a.name : v.label).join(' + ')} + 1W10` });
  }
  for (const m of text.matchAll(/(?:[Ww]ürfle|würfelst du|wirfst du|würfelt der SL|wirft er|würfelt er)\s(?:mit\s)?(?:einen\s|einem\s)?(\d*)W(\d+)(?:,?\s?und addiere (\d+))?/g)) {
    if (take(m)) out.push({ kind: 'dice', n: +m[1] || 1, s: +m[2], plus: +m[3] || 0, label: `${+m[1] || 1}W${m[2]}${m[3] ? ` + ${m[3]}` : ''}` });
  }
  for (const m of text.matchAll(/(\d+)W(\d+) Schaden|Schaden[^.]{0,40}? um (\d+)W(\d+)/g)) {
    if (take(m)) out.push({ kind: 'dice', n: +(m[1] || m[3]), s: +(m[2] || m[4]), unit: 'Schaden', label: `${m[1] || m[3]}W${m[2] || m[4]} Schaden` });
  }
  return out;
}
function rollBtns(list) {
  list = list.filter((x, i) => list.findIndex((y) => y.label === x.label) === i);
  return list.length ? `<div class="ab-rolls">${list.map((x) => `<button class="btn btn-hot ab-dice" data-act="ab-dice" data-k="${AB_ROLLS.push(x) - 1}" title="${esc(x.title || '')}">⚂ ${esc(x.label)}</button>`).join('')}</div>` : '';
}
function runRoll(x) {
  const a = abilityOf();
  const page = x.page ? printed(x.page) : printed(a.page);
  if (x.kind === 'check') return CgCheck.run({ title: x.title || a.name, parts: x.parts, crit: info().crit, page });
  if (x.kind === 'table') {
    const t = x.t, keys = t.rows.map((r) => +r[0]).filter((n) => n > 0);
    return CgCheck.run({ title: x.title, dice: { n: 1, s: Math.max(...keys) }, label: t.cols[0].toUpperCase(), unit: '', page,
      verdict: (tot) => { const r = t.rows.find((row) => +row[0] === tot); return r ? { ok: true, head: `${t.cols[0]} ${tot}: ${t.cols.slice(1).map((c, i) => `${c} ${r[i + 1]}`).join(' · ')}`, text: '' } : null; } });
  }
  return CgCheck.run({ title: x.title, dice: { n: x.n, s: x.s, plus: x.plus || 0 }, label: x.unit ? 'SCHADEN' : 'WURF', unit: x.unit || '', page,
    verdict: x.at != null ? (tot) => ({ ok: tot <= x.at, head: tot <= x.at ? `${tot}: höchstens ${x.at}` : `${tot}: über ${x.at}`, text: x.what ? `${x.what}${tot <= x.at ? '' : ' – nein'}` : '' }) : null });
}

function roleHTML() {
  const r = role();
  const a = abilityOf();
  if (!a) return `<section class="cgc pl-role"><p class="cgn warn">Die Rollenfähigkeit fehlt in den gespeicherten Buchdaten. Bitte das Regelbuch neu scannen (Scan PDF).</p></section>`;
  const cur = (b) => b.rank && roleRank() >= b.rank[0] && roleRank() <= b.rank[1];
  const table = (t) => `<div class="rl-tw"><table class="rl-t"><thead><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${t.rows.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  AB_ROLLS = [];
  let blk = null;
  const btns = (txt, extra = []) => rollBtns(extra.concat(rollsIn(txt, a)).map((x) => ({ ...x, title: x.title || `${blk?.h || a.name}`, page: blk?.page })));
  const parts = (ps) => ps.map((p) => {
    if (p.p) return `${btns(p.p)}<p>${esc(p.p)}</p>`;
    if (p.ul) return `${btns(p.ul.join(' '))}<ul>${p.ul.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    if (p.table) return `${/^wurf$/i.test(p.table.cols[0]) ? rollBtns([{ kind: 'table', t: p.table, label: `1W${Math.max(...p.table.rows.map((r) => +r[0] || 0))} auf die Tabelle`, title: blk?.h || a.name, page: blk?.page }]) : btns(p.table.rows.map((r) => r.join(' ')).join('. '))}${table(p.table)}`;
    if (p.dl) return `${btns(p.dl.map(([k, v]) => `${k}: ${v}`).join('. '))}<dl class="rl-dl">${p.dl.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
    return '';
  }).join('');
  const pg = (b) => (b.page ? `<small class="rl-pg">S. ${printed(b.page)}</small>` : '');
  const ex = (b) => (b.ex ? fold(`rl-ex-${r.key}-${letters(b.ex.h)}`, esc(b.ex.h), `<p>${esc(b.ex.text)}</p>`, false, false, 'rl-ex') : '');
  const size = (b) => b.parts.reduce((n, p) => n + (p.p?.length || 0) + (p.ul?.join('').length || 0) + (p.table ? 600 : 0), 0);
  const R = abilityRoll(a);
  const body = a.blocks.map((b, i) => {
    blk = b;
    if (!b.h) return `<div class="rl-intro">${parts(b.parts)}</div>${ex(b)}`;
    if (b.lvl === 1) return `<h4 class="rl-sec">${esc(b.h)}${pg(b)}</h4>${parts(b.parts)}${ex(b)}`;
    const here = cur(b);
    const head = `${esc(b.h)}${here ? ' <b class="rl-cur">Rang ' + roleRank() + '</b>' : ''}${pg(b)}`;
    // rank entries: only the character's own is open; other entries open while short
    return fold(`rl-${r.key}-${i}`, head, parts(b.parts) + ex(b), false, here || (!b.rank && size(b) < 700), `rl-e${here ? ' cur' : ''}`);
  }).join('');
  return `<section class="cgc pl-role">
    <h3>${esc(a.name)}<small>Rollenfähigkeit · Rang ${roleRank()}</small>${R ? `<button class="link rl-roll" data-act="ab-roll" title="${esc(R.text)}">Würfeln (${esc(a.name)} + 1W${R.die})</button>` : ''}<button class="link rl-roll" data-act="ab-print" title="${esc(a.name)} kompakt auf A4 drucken, dein Rang markiert">⎙ Drucken</button></h3>
    ${body}
    <p class="cgn">Regelbuch S. ${printed(a.page)}: ${esc(a.name)} (${esc(r.name)}-Rollenfähigkeit).</p>
  </section>`;
}

/* ---------------- print: the ability on A4, two columns, your rank marked; the boxed examples stay out ---------------- */
function rolePrintHTML() {
  const r = role(), a = abilityOf();
  const cur = (b) => b.rank && roleRank() >= b.rank[0] && roleRank() <= b.rank[1];
  const table = (t) => `<table class="ps-t rp-t"><thead><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${t.rows.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const parts = (ps) => ps.map((p) => (p.p ? `<p>${esc(p.p)}</p>` : p.ul ? `<ul>${p.ul.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
    : p.table ? table(p.table) : p.dl ? `<dl>${p.dl.map(([k, v]) => `<div><dt>${esc(k)}:</dt> <dd>${esc(v)}</dd></div>`).join('')}</dl>` : '')).join('');
  const pg = (b) => (b.page ? `<small>S. ${printed(b.page)}</small>` : '');
  const body = a.blocks.map((b) => {
    if (!b.h) return b.parts.length ? `<div class="rp-intro">${parts(b.parts)}</div>` : '';
    if (b.lvl === 1) return `<h2>${esc(b.h)}${pg(b)}</h2>${parts(b.parts)}`;
    const long = b.parts.reduce((n, p) => n + JSON.stringify(p).length, 0) > 1400; // long entries may break across columns
    return `<div class="rp-e${cur(b) ? ' cur' : ''}${long ? ' long' : ''}"><h3>${esc(b.h)}${cur(b) ? ` <b>Rang ${roleRank()}</b>` : ''}${pg(b)}</h3>${parts(b.parts)}</div>`;
  }).join('');
  const who = S.handle || S.name;
  return `<header class="ps-head"><div class="ps-id"><h1>${esc(a.name)}</h1><p>${who ? `${esc(who)} · ` : ''}${esc(r.name)} · Rollenfähigkeit Rang ${roleRank()} · Regelbuch S. ${printed(a.page)}</p></div><div class="ps-brand">Cyberpunk Red<br>Rollenfähigkeit</div></header>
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

Object.assign(A, { 'ab-roll': () => rollAbility(), 'ab-print': () => rolePrint(), 'ab-dice': (el) => { const x = AB_ROLLS[+el.dataset.k]; if (x) runRoll(x); } });
