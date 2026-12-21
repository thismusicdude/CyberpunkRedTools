/* =========================================================
   SOLO//MODE — stat blocks
   NPC stats and attacks from the core rulebook's NPC section ("Wichte und Schläger"),
   characters handed over from CHAR//GEN. Double-click a value to roll it (cg-check.js).
   The core rulebook data is read by cg-parser.js and shared with CHAR//GEN (IndexedDB "netrun-cg").
   Loaded before solo.js: only declarations here, solo.js globals are used at call time.
   ========================================================= */
'use strict';

const CG_CACHED = 'netrun-cg:cached';
const CG_SNAPS = 'netrun-cg:solo:v1';
const STAT_KEYS = ['INT', 'REF', 'GES', 'TCH', 'COO', 'WIL', 'GLK', 'BEW', 'KRA', 'EMP'];
const TIERS = ['Mook', 'Lieutenant', 'Mini-Boss', 'Boss'];

let CORE = null; // parsed core rulebook: { info, npcs, skillAtt, … }
const lettersOf = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');

/* ---------------- core rulebook (shared with CHAR//GEN) ---------------- */
function cgIdb() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('netrun-cg', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function cgGet(k) {
  const db = await cgIdb();
  return new Promise((ok, no) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
}
async function cgSet(k, v) {
  const db = await cgIdb();
  return new Promise((ok, no) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error); });
}
/** Use the tables CHAR//GEN (or an earlier visit here) stored, if they are from the current parser. */
async function coreLoad() {
  if (!localStorage.getItem(CG_CACHED) || typeof CgParser === 'undefined') return;
  try {
    const rec = await cgGet('data');
    if (rec && rec.v === CgParser.VERSION && rec.data?.npcs?.length) CORE = rec.data;
  } catch (e) { console.warn('core', e); }
}
async function coreRead(file) {
  const status = (msg, err) => { const el = $('#coreStatus'); if (el) { el.textContent = msg; el.classList.toggle('err', !!err); } };
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...head) !== '%PDF-') return status(t('sNotPdf'), true);
  const bar = $('#coreBar');
  if (bar) bar.hidden = false;
  status(t('sParsing'));
  try {
    const lib = await loadPdfJs();
    const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
    const data = await CgParser.parse(doc, (p, n) => {
      const b = $('#coreBar');
      if (b) b.firstElementChild.style.width = (p / n * 100).toFixed(1) + '%';
      if (p % 10 === 0 || p === n) status(t('sParsingPage', { p, n }));
    }, lib.OPS);
    doc.destroy();
    if (!data.npcs?.length) throw new Error('nonpc');
    CORE = data;
    try { await cgSet('data', { v: CgParser.VERSION, data }); localStorage.setItem(CG_CACHED, '1'); } catch { /* run without cache */ }
    toast(t('sCoreLoaded', { n: data.npcs.length }));
    renderTab();
  } catch (e) {
    console.warn(e);
    if (bar) bar.hidden = true;
    status(e.message === 'nonpc' ? t('sCoreNoNpc') : /templates|lifepath/.test(e.message) ? t('sCoreWrong') : t('sParseFail', { e: e.message }), true);
  }
}
function coreGateHTML() {
  return `<div class="core-gate">
    <p>${t('sCoreNeed')}</p>
    <div class="frow wrap">
      <label class="btn btn-hot"><input type="file" id="coreInput" accept=".pdf,application/pdf" hidden>${t('sCoreLoad')}</label>
      <a class="mini" href="chargen.html">CHAR//GEN</a>
    </div>
    <div class="progress" id="coreBar" hidden><i></i></div>
    <p class="hint" id="coreStatus" role="status" aria-live="polite"></p>
  </div>`;
}
const coreInfo = () => CORE?.info || {};
const statName = (k) => coreInfo().stats?.[k]?.name || k;
const printedPage = (p) => p - (coreInfo().pageOffset || 0);
const tierLabel = (tier) => (tier ? t('tier_' + tier.replace(/\W/g, '')) : '—');

/* ---------------- building blocks ----------------
   A block: { kind, src, name, role, tier, page, stats{K:{v,alt}}, hp, hpNow, wound, death,
              armor{name, head, body, headNow, bodyNow}, weapons[], skills[], gear[], programs[] }
   alt is the book's value in brackets (with the armor penalty), and is what gets rolled. */
const eff = (x) => (x == null ? null : x.alt ?? x.v);

const WEAPON_SKILLS = [
  [/nahkampf|klaue|krall|schlange|messer|klinge|schwert|keule|axt|säge|monokabel/i, 'Nahkampfwaffen'],
  [/granatwerfer|flammenwerfer|raketenwerfer/i, 'Schwere Waffen'],
  [/armbrust|bogen/i, 'Bogenschießen'],
  [/gewehr|flinte|schrot/i, 'Langwaffen'],
  [/pistole|\bmp\b|maschinenpistole/i, 'Handfeuerwaffen'],
];
/** Weapon skill: the book's weapon list first (same name), then the weapon type in the name. */
function weaponSkill(name) {
  const n = lettersOf(name.replace(/\(.*?\)/g, ''));
  const c = (coreInfo().catalog || []).find((x) => x.cat === 'weapon' && x.skill && lettersOf(x.name) === n);
  if (c) return { skill: c.skill, rof: c.rof || null };
  const r = WEAPON_SKILLS.find(([re]) => re.test(name));
  return { skill: r ? r[1] : '', rof: null };
}
const findSkill = (list, name) => {
  const n = lettersOf(name);
  return n ? list.find((s) => lettersOf(s.name) === n) || list.find((s) => lettersOf(s.name).startsWith(n)) : null;
};

function npcBlock(tpl) {
  const stats = Object.fromEntries(STAT_KEYS.map((k) => [k, tpl.stats[k] ? { ...tpl.stats[k] } : null]));
  const skills = tpl.skills.map((s) => ({ name: s.name, v: s.v, alt: s.alt }));
  return {
    kind: 'npc', src: tpl.name, name: tpl.name, tier: tpl.tier || null, page: tpl.page,
    stats, hp: tpl.hp, hpNow: tpl.hp, wound: tpl.wound ?? Math.ceil((tpl.hp || 0) / 2), death: tpl.death,
    armor: tpl.armor ? { ...tpl.armor, headNow: tpl.armor.head, bodyNow: tpl.armor.body } : null,
    skills,
    weapons: tpl.weapons.map((w) => {
      const r = weaponSkill(w.name);
      const sk = findSkill(skills, r.skill);
      return { name: w.name + (w.poor ? ' (Schlechte Qualität)' : ''), dmg: w.dmg, skill: r.skill, rof: r.rof,
        base: sk ? eff(sk) : eff(stats.REF) || 0, untrained: !sk };
    }),
    gear: (tpl.gear || []).slice(), programs: (tpl.programs || []).slice(),
  };
}
/** A character from CHAR//GEN. hpNow and armor damage of an earlier import are kept. */
function pcBlock(sn, old) {
  const pen = sn.pen || {};
  const stats = Object.fromEntries(STAT_KEYS.map((k) => [k, { v: +sn.stats[k] || 0, alt: pen[k] ? (+sn.stats[k] || 0) + pen[k] : null }]));
  const armorName = [sn.armor?.head?.name, sn.armor?.body?.name].filter((x, i, a) => x && a.indexOf(x) === i).join(' / ');
  const head = sn.armor?.head?.sp || 0, body = sn.armor?.body?.sp || 0;
  return {
    kind: 'pc', id: sn.id, src: sn.id, at: sn.at, name: sn.name || sn.handle || sn.role || '?', handle: sn.handle, role: sn.role, ability: sn.ability,
    stats, pen, hp: sn.hp, hpNow: old?.hpNow ?? sn.hpNow ?? sn.hp, wound: sn.wound, death: sn.death, hum: sn.hum,
    luck: sn.stats.GLK, luckNow: old?.luckNow ?? sn.luck,
    trauma: old?.trauma ?? (sn.trauma ? JSON.parse(JSON.stringify(sn.trauma)) : undefined),
    armor: head || body ? { name: armorName, head, body, headNow: old?.armor?.headNow ?? head, bodyNow: old?.armor?.bodyNow ?? body } : null,
    skills: sn.skills.map((s) => ({ name: s.name, att: s.att, lvl: s.lvl, v: (eff(stats[s.att]) || 0) + s.lvl })),
    weapons: sn.weapons.map((w) => ({ name: w.name, dmg: w.dmg, skill: w.skill, att: w.att, lvl: w.lvl, rof: w.rof, eq: w.eq,
      base: (eff(stats[w.att]) || 0) + w.lvl, untrained: !w.lvl })),
    gear: [], programs: [],
  };
}
function cgSnaps() {
  try { return Object.values(JSON.parse(localStorage.getItem(CG_SNAPS) || '{}') || {}).sort((a, b) => b.at - a.at); } catch { return []; }
}
function pcImport(id) {
  const sn = cgSnaps().find((x) => x.id === id);
  if (!sn) return false;
  const i = S.pcs.findIndex((p) => p.id === id);
  const b = pcBlock(sn, S.pcs[i]);
  if (i >= 0) S.pcs[i] = b; else S.pcs.unshift(b);
  addLog('pc', t('tab_pc'), `${b.name} (${b.role}) ${t(i >= 0 ? 'sPcUpdated' : 'sPcImported')}`);
  return true;
}

/* ---------------- wounds ---------------- */
function woundOf(b) {
  const hp = +b.hpNow, max = +b.hp;
  if (!max || b.hpNow === '' || b.hpNow == null) return null;
  const key = hp < 1 ? 'todlich' : hp < (+b.wound || Math.ceil(max / 2)) ? 'schwer' : hp < max ? 'leicht' : null;
  if (!key) return null;
  const w = (coreInfo().wounds || []).find((x) => lettersOf(x.name).startsWith(key));
  const fb = { leicht: ['Leicht Verwundet', 0], schwer: ['Schwer Verwundet', -2], todlich: ['Tödlich Verwundet', -4] }[key];
  const m = String(w?.effect || '').replace(/[−—]/g, '–').match(/[–-]\s?(\d+)\s+auf alle Aktionen/i);
  return { key, name: w?.name || fb[0], mod: w ? (m ? -m[1] : 0) : fb[1], effect: w?.effect || '' };
}

/* ---------------- render ---------------- */
function blockHTML(b, ref) {
  const w = woundOf(b);
  const I = coreInfo();
  const dpen = CgTrauma.ready(I) ? CgTrauma.penalty(b, I) : +b.deathPen || 0;
  const tr = CgTrauma.ready(I) ? CgTrauma.state(b) : null;
  const crits = tr ? CgTrauma.injuries(b, I) : [];
  const stat = (k) => {
    const x = b.stats[k];
    const val = x == null ? '—' : x.alt != null ? `${x.v}<i>(${x.alt})</i>` : x.v;
    return `<div class="sb-stat ${x == null ? 'off' : ''}" ${x == null ? '' : `data-roll="stat:${k}"`} title="${esc(statName(k))}${x?.alt != null ? ' · ' + esc(t('sAltT')) : ''}"><small>${k}</small><b>${val}</b></div>`;
  };
  const A = b.armor;
  return `<div class="sb" data-blk="${esc(ref)}">
    <div class="sb-stats">${STAT_KEYS.map(stat).join('')}</div>
    <div class="sb-vit">
      <span class="sb-hp ${w ? 'w-' + w.key : ''}"><small>${t('sHp')}</small>
        <button class="mini" data-act="sb-hp" data-d="-1" aria-label="−1">−</button>
        <input class="num" type="number" data-sb="hpNow" value="${esc(b.hpNow ?? '')}" aria-label="${esc(t('sHp'))}"><span>/ ${esc(b.hp ?? '?')}</span>
        <button class="mini" data-act="sb-hp" data-d="1" aria-label="+1">+</button></span>
      <span class="sb-kv"><small>${t('sWoundT')}</small> ${esc(b.wound ?? '—')}</span>
      <span class="sb-kv" ${b.death != null ? `data-roll="death"` : ''} title="${esc(t('sDeathT'))}"><small>${t('sDeath')}</small> ${esc(b.death ?? '—')}${dpen ? ` <i>+${dpen}</i>` : ''}</span>
      ${b.kind === 'pc' ? `<span class="sb-kv"><small>${t('sLuck')}</small> <input class="num" type="number" min="0" data-sb="luckNow" value="${esc(b.luckNow ?? '')}"> / ${esc(b.luck ?? 0)}</span>
        <span class="sb-kv"><small>${t('sHum')}</small> ${esc(b.hum ?? '—')}</span>` : ''}
      ${w ? `<span class="sb-wound w-${w.key}" title="${esc(w.effect)}">${esc(w.name)}${w.mod ? ` ${w.mod}` : ''}</span>` : ''}
      ${tr?.dead ? `<span class="sb-wound w-todlich">${t('sDead')}</span>` : ''}
    </div>
    ${tr ? `<details class="npc-det sb-tr" data-det="tr" ${b.trOpen || crits.length || w?.key === 'todlich' ? 'open' : ''}><summary>${t('sCrits')} <small>${crits.length ? esc(crits.map((c) => c.row.name).join(', ')) : '—'}</small></summary>
      ${CgTrauma.html(b, I, { printed: printedPage, compact: false,
        extra: b.death != null ? `<button class="btn ${w?.key === 'todlich' ? 'btn-hot' : ''}" data-act="tr-save">${t('sDeath')}</button>${tr.pen || tr.dead ? `<button class="link" data-act="tr-reset">${t('sReset')}</button>` : ''}` : '' })}</details>` : ''}
    ${wpHTML(b, `
    ${A ? `<div class="sb-armor"><small>${t('sArmor')}</small> <span class="an">${esc(A.name || '—')}</span>
      <label>${t('sHead')} SW <input class="num" type="number" min="0" data-sb="armor.headNow" value="${esc(A.headNow ?? '')}"><i>/${esc(A.head ?? 0)}</i></label>
      <label>${t('sBody')} SW <input class="num" type="number" min="0" data-sb="armor.bodyNow" value="${esc(A.bodyNow ?? '')}"><i>/${esc(A.body ?? 0)}</i></label></div>` : ''}
    ${b.weapons.length ? `<table class="sb-weap"><thead><tr><th>${t('sWeapon')}</th><th>${t('sSkill')}</th><th class="n">${t('sBaseS')}</th><th class="n">${t('sDmg')}</th></tr></thead><tbody>
      ${b.weapons.map((x, i) => `<tr data-roll="atk:${i}" title="${esc(t('sAtkT'))}"><td>${esc(x.name)}${x.rof ? ` <small>AF ${esc(x.rof)}</small>` : ''}</td>
        <td class="muted">${esc(x.skill || '—')}${x.untrained ? ' *' : ''}</td><td class="n"><b>${esc(x.base)}</b></td>
        <td class="n dmg" data-roll="dmg:${i}" title="${esc(t('sDmgT'))}">${esc(x.dmg || '—')}</td></tr>`).join('')}</tbody></table>` : ''}`)}
    ${b.skills.length ? (b.kind === 'npc'
      ? `<details class="sb-skdet npc-det" data-det="sk" ${b.skOpen ? 'open' : ''}><summary>${t('sSkills')} <small>(${b.skills.length})</small></summary>${skillsHTML(b)}</details>`
      : skillsHTML(b)) : ''}
    ${b.gear.length || b.programs.length ? `<details class="sb-gear npc-det"><summary>${t('sGear')}</summary>
      ${b.programs.length ? `<p><b>${t('sPrograms')}:</b> ${b.programs.map(esc).join(', ')}</p>` : ''}
      ${b.gear.length ? `<p>${b.gear.map(esc).join(', ')}</p>` : ''}</details>` : ''}
    <p class="hint">${t('sRollHint')}${b.page ? ` · ${t('sCoreRef', { p: printedPage(b.page) })}` : ''}</p>
  </div>`;
}
/** Weapons and armor as one group; for NPCs it folds away (open unless closed before). */
function wpHTML(b, inner) {
  if (!inner.trim() || b.kind !== 'npc') return inner;
  const A = b.armor;
  const sum = [A ? `${A.name || t('sArmor')} SW ${A.bodyNow ?? A.body}` : '', b.weapons.length ? b.weapons.map((w) => `${w.name.replace(/\s*\(.*?\)/g, '')} ${w.dmg}`).join(', ') : ''].filter(Boolean).join(' · ');
  return `<details class="npc-det sb-wp" data-det="wp" ${b.wpClosed ? '' : 'open'}><summary>${t('sWeaponsArmor')} <small>${esc(sum)}</small></summary>${inner}</details>`;
}
/** Skills as a table, sorted by name. Characters show stat and level too. */
function skillsHTML(b) {
  const pc = b.kind === 'pc';
  const rows = b.skills.map((s, i) => ({ s, i })).sort((x, y) => x.s.name.localeCompare(y.s.name, 'de'));
  const tbl = (part) => `<table class="sb-sktab"><thead><tr><th>${t('sSkill')}</th>${pc ? `<th>${t('sAttS')}</th><th class="n">${t('sLvlS')}</th>` : ''}<th class="n">${t('sBaseS')}</th></tr></thead>
    <tbody>${part.map(({ s, i }) => `<tr data-roll="skill:${i}" title="${esc(t('sSkillT'))}"><td>${esc(s.name)}</td>
      ${pc ? `<td class="muted">${esc(s.att)}</td><td class="n muted">${esc(s.lvl)}</td>` : ''}
      <td class="n"><b>${esc(s.v)}</b>${s.alt != null ? `<i>(${s.alt})</i>` : ''}</td></tr>`).join('')}</tbody></table>`;
  return tbl(rows);
}
/** Template picker and roll button for the NPC generator. */
function npcGenHTML() {
  const D = S.draft;
  if (!CORE) return `<section class="sb-gen"><h3>${t('sStatsCore')}</h3>${coreGateHTML()}</section>`;
  const pool = sbPool(D.tier);
  return `<section class="sb-gen"><h3>${t('sStatsCore')}</h3>
    <div class="frow wrap">
      <select class="field sm" data-act-change="sb-tier" aria-label="${esc(t('sLevel'))}"><option value="">${t('sAnyTier')}</option>
        ${TIERS.filter((x) => CORE.npcs.some((n) => n.tier === x)).map((x) => `<option value="${x}" ${D.tier === x ? 'selected' : ''}>${tierLabel(x)}</option>`).join('')}</select>
      <button class="btn roll" data-act="sb-roll" title="${esc(t('sSbRollT'))}">1d${pool.length}</button>
      <select class="field sm" data-act-change="sb-pick" aria-label="${esc(t('sTemplate'))}"><option value="">${t('sTemplate')} …</option>
        ${CORE.npcs.map((n, i) => `<option value="${i}" ${D.blk?.src === n.name ? 'selected' : ''}>${esc(n.name)} · ${tierLabel(n.tier)}</option>`).join('')}</select>
      ${D.blk ? `<button class="mini warn" data-act="sb-clear" aria-label="${esc(t('sRemove'))}">×</button>` : ''}
    </div>
    ${D.blk ? `<p class="sb-src">${esc(D.blk.src)} · ${tierLabel(D.blk.tier)}</p>${blockHTML(D.blk, 'draft')}` : `<p class="hint">${t('sSbIntro')}</p>`}
  </section>`;
}
const sbPool = (tier) => (CORE?.npcs || []).filter((n) => !tier || n.tier === tier);
/** Roll a template among the NPCs of a threat level. */
function sbRollTemplate(tier) {
  const pool = sbPool(tier);
  if (!pool.length) return null;
  const n = rnd(pool.length);
  const tpl = pool[n - 1];
  addLog('npc', t('sStatsCore'), `1d${pool.length}=${n} → ${tpl.name} (${tierLabel(tpl.tier)})`);
  return npcBlock(tpl);
}
/** A template whose name is in the rolled occupation or role ("Netrunner", "Leibwächter"). */
function sbMatch(text) {
  const n = lettersOf(text);
  return n ? (CORE?.npcs || []).find((x) => lettersOf(x.name).length >= 4 && n.includes(lettersOf(x.name))) : null;
}

function tabPc() {
  const snaps = cgSnaps();
  const fmt = new Intl.DateTimeFormat(lang, { dateStyle: 'short', timeStyle: 'short' });
  return `
  <div class="tab-head"><h2>${t('tab_pc')}</h2><p>${t('sPcIntro')}</p></div>
  <section class="card-sec">
    <h3>${t('sFromCg')}</h3>
    ${snaps.length ? `<ul class="snaps">${snaps.map((sn) => {
      const have = S.pcs.find((p) => p.id === sn.id);
      return `<li><b>${esc(sn.name || sn.handle || sn.role || '?')}</b>${sn.handle && sn.name ? ` <i>„${esc(sn.handle)}“</i>` : ''} <small>${esc(sn.role)} · ${fmt.format(sn.at)}</small>
        <button class="mini ${have && have.at < sn.at ? 'on' : ''}" data-act="pc-import" data-id="${esc(sn.id)}">${t(!have ? 'sPcTake' : have.at < sn.at ? 'sPcUpdate' : 'sPcRetake')}</button></li>`;
    }).join('')}</ul>` : `<p class="hint">${t('sPcNone')}</p>`}
    <a class="mini" href="chargen.html">${t('sOpenCg')}</a>
  </section>
  <div class="npcs pcs">${S.pcs.map((p) => `<article class="npc pc">
    <header><div class="pc-t"><b>${esc(p.name)}</b> <small>${esc(p.role || '')}${p.ability ? ` · ${esc(p.ability)}` : ''}</small></div>
      <button class="mini" data-act="pc-fight" data-id="${esc(p.id)}" title="${esc(t('sToCombatT'))}">+ ${t('sCrew')}</button>
      <button class="mini warn" data-act="pc-del" data-id="${esc(p.id)}" aria-label="${esc(t('sRemove'))}">×</button></header>
    ${blockHTML(p, 'pc:' + p.id)}
  </article>`).join('')}</div>`;
}

/* ---------------- rolling ---------------- */
function blkOf(ref) {
  if (ref === 'draft') return S.draft.blk;
  const [k, id] = [ref.slice(0, ref.indexOf(':')), ref.slice(ref.indexOf(':') + 1)];
  if (k === 'npc') return S.npcs.find((n) => n.id === id)?.blk;
  if (k === 'pc') return S.pcs.find((p) => p.id === id);
  if (k === 'cc' || k === 'cf') return S.combat[k === 'cc' ? 'crew' : 'foes'].find((c) => c.id === id)?.blk;
  return null;
}
const ownerName = (ref, b) => (ref.startsWith('npc:') ? S.npcs.find((n) => 'npc:' + n.id === ref)?.name : ref === 'draft' ? S.draft.name : null) || b.name;
function woundParts(b) {
  const w = woundOf(b);
  const out = w?.mod ? [{ label: w.name, short: 'Wunde', value: w.mod }] : [];
  if (CgTrauma.ready(coreInfo())) for (const c of CgTrauma.mods(b, coreInfo()).list) if (c.all) out.push({ label: c.name, short: 'Krit.', value: c.all });
  return out;
}
function statPart(b, k) {
  const x = b.stats[k];
  return { label: `${statName(k)} (${k})`, short: k, value: x?.v ?? 0 };
}
/** The pieces of a roll, as CHAR//GEN shows them: stat (+ armor penalty) + level, or the NPC's skill base. */
function rollParts(b, kind, i) {
  if (kind === 'stat') {
    const x = b.stats[i];
    const out = [statPart(b, i)];
    if (x.alt != null) out.push({ label: t('sArmorPen'), short: 'Panzerung', value: x.alt - x.v });
    return out;
  }
  const e = kind === 'skill' ? b.skills[i] : b.weapons[i];
  if (b.kind === 'pc' && e.att) {
    const out = [statPart(b, e.att)];
    if (b.pen?.[e.att]) out.push({ label: t('sArmorPen'), short: 'Panzerung', value: b.pen[e.att] });
    out.push({ label: kind === 'skill' ? e.name : e.skill || t('sWeaponSkill'), short: 'Stufe', value: e.lvl || 0 });
    return out;
  }
  if (kind === 'skill') return [{ label: `${e.name} (${t('sSkillBase')})`, short: 'Basis', value: eff(e) }];
  return [{ label: e.untrained ? `${statName('REF')} (${t('sUntrained')})` : `${e.skill} (${t('sSkillBase')})`, short: 'Basis', value: e.base }];
}
function rangeDv(w) {
  const n = lettersOf(w.name.replace(/\(.*?\)/g, ''));
  for (const tb of (coreInfo().ranges || []).filter((x) => !x.auto)) {
    const r = tb.rows.find((row) => {
      const k = lettersOf(row.name.replace(/\(.*?\)/g, ''));
      return k && (n === k || n.endsWith(k) || k.endsWith(n) || (k.length >= 5 && n.startsWith(k.slice(0, 5))));
    });
    if (r) return { tb, r };
  }
  return null;
}
const logRoll = (b, title) => (total) => addLog(b.kind === 'pc' ? 'pc' : 'npc', title, String(total));
function sbRoll(ref, what) {
  const b = blkOf(ref);
  if (!b || typeof CgCheck === 'undefined') return;
  const who = ownerName(ref, b);
  const [kind, idx] = what.split(':');
  const I = coreInfo();
  const base = { crit: I.crit, page: I.dvPage ? printedPage(I.dvPage) : undefined };
  if (kind === 'stat') {
    if (b.stats[idx] == null) return;
    const title = `${who}: ${statName(idx)}`;
    return CgCheck.run({ ...base, title, parts: [...rollParts(b, 'stat', idx), ...woundParts(b)], dv: I.dv || [], onResult: logRoll(b, title) });
  }
  if (kind === 'death' && CgTrauma.ready(I)) {
    const R = CgTrauma.rules(I);
    return CgTrauma.roll(b, { info: I, value: +b.death, title: `${who}: ${t('sDeath')}`, page: printedPage(R.page),
      onDone: (ok, v, pen) => {
        addLog(b.kind === 'pc' ? 'pc' : 'npc', `${who}: ${t('sDeath')}`, `${R.n}W${R.die}=${v}${pen ? ` +${pen}` : ''} → ${t(ok ? 'sDeathOk' : 'sDeathFail')}`);
        save(); renderTab();
      } });
  }
  if (kind === 'death') {
    // death save: 1d10 + the penalty so far must stay under the value; a 10 always fails; every save raises the penalty
    const pen = +b.deathPen || 0;
    const title = `${who}: ${t('sDeath')}`;
    return CgCheck.run({ title, dice: { n: 1, s: 10 }, label: t('sDeath').toUpperCase(), unit: '',
      note: t('sDeathRule', { v: b.death, p: pen }),
      onResult: (v) => {
        const ok = v !== 10 && v + pen < b.death;
        b.deathPen = pen + 1;
        save();
        addLog(b.kind === 'pc' ? 'pc' : 'npc', title, `1d10=${v}${pen ? ` +${pen}` : ''} → ${t(ok ? 'sDeathOk' : 'sDeathFail')}`);
        toast(t(ok ? 'sDeathOk' : 'sDeathFail'), !ok);
        renderTab();
      } });
  }
  if (kind === 'skill') {
    const s = b.skills[+idx];
    const title = `${who}: ${s.name}`;
    return CgCheck.run({ ...base, title, parts: [...rollParts(b, 'skill', +idx), ...woundParts(b)], dv: I.dv || [], onResult: logRoll(b, title) });
  }
  const w = b.weapons[+idx];
  if (!w) return;
  const dmg = String(w.dmg || '').match(/(\d+)\s*W\s*(\d+)/i);
  const damage = () => CgCheck.run({ title: `${who}: ${t('sDmg')} ${w.name}`, dice: { n: +dmg[1], s: +dmg[2] }, critInjury: I.critInjury,
    note: I.critInjury?.page ? `Regeln S. ${printedPage(I.critInjury.page)}` : '',
    onResult: (v) => addLog('combat', `${who}: ${t('sDmg')} ${w.name}`, `${w.dmg} = ${v}`) });
  if (kind === 'dmg') return dmg ? damage() : toast(t('sNoDmg'), true);
  const rr = /nahkampf/i.test(w.skill) ? null : rangeDv(w);
  const title = `${who}: ${w.name}`;
  CgCheck.run({
    ...base, title, parts: [...rollParts(b, 'atk', +idx), ...woundParts(b)], dvHit: 'TREFFER',
    dv: rr ? rr.tb.dists.map((d, k) => ({ name: d, dv: rr.r.dvs[k], desc: `${rr.r.name}, ${d}` })).filter((x) => x.dv != null) : [],
    page: rr ? printedPage(rr.tb.page) : undefined,
    note: rr ? '' : t('sDefRolls'),
    next: dmg ? { label: t('sRollDmg'), key: 'd', run: damage } : null,
    onResult: logRoll(b, title),
  });
}
/** Best attack base, for the quick & dirty combat. */
const bestBase = (b) => Math.max(0, ...b.weapons.map((w) => +w.base || 0));
const speedware = (b) => b.gear.some((g) => /kerenzikov|sandevistan|speedware/i.test(g));

/* ---------------- actions (merged into solo.js's A) ---------------- */
const SB_ACTS = {
  'sb-roll': () => {
    const b = sbRollTemplate(S.draft.tier);
    if (b) S.draft.blk = b;
    save(); renderTab();
  },
  'sb-clear': () => { S.draft.blk = null; save(); renderTab(); },
  'sb-npc': (el) => {
    const n = S.npcs.find((x) => x.id === el.dataset.id);
    if (!n) return;
    const tpl = sbMatch(`${n.job} ${n.name}`);
    const b = tpl ? npcBlock(tpl) : sbRollTemplate(S.draft.tier);
    if (b) n.blk = b;
    save(); renderTab();
  },
  'sb-hp': (el) => {
    const b = blkOf(el.closest('[data-blk]').dataset.blk);
    if (!b) return;
    b.hpNow = Math.min(+b.hp || 99, (+b.hpNow || 0) + +el.dataset.d);
    if (b.hpNow >= 1) { b.deathPen = 0; if (b.trauma) CgTrauma.stabilise(b); } // stabilized: the death save penalty starts over
    save(); renderTab();
  },
  'tr-save': (el) => { const ref = el.closest('[data-blk]')?.dataset.blk; if (ref) sbRoll(ref, 'death'); },
  'tr-reset': (el) => { const b = blkOf(el.closest('[data-blk]')?.dataset.blk || ''); if (!b) return; const T = CgTrauma.state(b); T.pen = 0; T.dead = false; save(); renderTab(); },
  'tr-del': (el) => { const b = blkOf(el.closest('[data-blk]')?.dataset.blk || ''); if (!b) return; CgTrauma.remove(b, +el.dataset.i); save(); renderTab(); },
  'tr-crit': (el) => {
    const ref = el.closest('[data-blk]')?.dataset.blk || '';
    const b = blkOf(ref);
    const I = coreInfo(), T = CgTrauma.tables(I)[el.dataset.loc];
    if (!b || !T) return;
    const who = ownerName(ref, b);
    const ok = CgTrauma.rollCrit(b, { info: I, loc: el.dataset.loc, title: `${who}: ${T.title}`, page: printedPage(T.page),
      onDone: (row, bonus) => {
        if (!row) return;
        if (bonus && b.hpNow !== '' && b.hpNow != null) b.hpNow = (+b.hpNow || 0) - bonus;
        addLog(b.kind === 'pc' ? 'pc' : 'npc', `${who}: ${T.title}`, `${row.roll} → ${row.name}${bonus ? ` (−${bonus} TP)` : ''}`);
        save(); renderTab();
      } });
    if (!ok) toast(t('sCritsFull'), true);
  },
  'sb-fight': (el) => {
    const n = S.npcs.find((x) => x.id === el.dataset.id);
    if (!n?.blk) return;
    if (!S.combat.foes.some((c) => c.ref === 'npc:' + n.id)) combatAdd('foes', 'npc:' + n.id);
    toast(t('sToCombat', { n: n.name || n.blk.name }));
    save(); renderTab();
  },
  'pc-import': (el) => { if (pcImport(el.dataset.id)) { save(); renderTab(); } },
  'pc-del': (el) => {
    if (!confirm(t('sPcDel'))) return;
    S.pcs = S.pcs.filter((p) => p.id !== el.dataset.id);
    save(); renderTab();
  },
  'pc-fight': (el) => {
    const p = S.pcs.find((x) => x.id === el.dataset.id);
    if (!p) return;
    if (!S.combat.crew.some((c) => c.ref === 'pc:' + p.id)) combatAdd('crew', 'pc:' + p.id);
    toast(t('sToCombat', { n: p.name }));
    save(); renderTab();
  },
};
function sbChange(act, v, el) {
  if (act === 'tr-add') {
    const b = blkOf(el?.closest('[data-blk]')?.dataset.blk || '');
    const [loc, roll] = v.split(':');
    if (b && loc) CgTrauma.add(b, loc, +roll);
    return true;
  }
  if (act === 'sb-tier') { S.draft.tier = v; return true; }
  if (act === 'sb-pick') { if (v !== '') S.draft.blk = npcBlock(CORE.npcs[+v]); return true; }
  return false;
}
/** Hand-over from CHAR//GEN: solo.html#pc=<id> */
function sbHash() {
  const m = location.hash.match(/^#pc=(.+)$/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (pcImport(decodeURIComponent(m[1]))) { S.tab = 'pc'; save(); toast(t('sPcImported')); }
}
/** Remember which NPC groups are open: info (on the NPC), weapons & armor and skills (on the stat block). */
document.addEventListener('toggle', (e) => {
  const d = e.target;
  const k = d.dataset?.det;
  if (!k) return;
  if (d.open) autosize(d);
  if (k === 'info') {
    const n = S.npcs.find((x) => x.id === d.dataset.id);
    if (n && !!n.infoOpen !== d.open) { n.infoOpen = d.open; save(); }
    return;
  }
  const b = blkOf(d.closest('[data-blk]')?.dataset.blk || '');
  if (!b) return;
  if (k === 'sk' && !!b.skOpen !== d.open) { b.skOpen = d.open; save(); }
  if (k === 'wp' && !b.wpClosed !== d.open) { b.wpClosed = !d.open; save(); }
  if (k === 'tr' && !!b.trOpen !== d.open) { b.trOpen = d.open; save(); }
}, true);
document.addEventListener('dblclick', (e) => {
  const r = e.target.closest('[data-roll]');
  if (!r || e.target.closest('input, button, select, textarea')) return;
  const host = r.closest('[data-blk]');
  if (!host) return;
  e.preventDefault();
  window.getSelection()?.removeAllRanges();
  sbRoll(host.dataset.blk, r.dataset.roll);
});
