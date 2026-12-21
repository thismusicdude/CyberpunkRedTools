/* =========================================================
   SOLO//MODE — print sheets: the ticked NPCs of the NPC tab as
   compact cards, two columns on A4 (#printSheet, see css/print.css).
   Also the mission and the beat chart. Loaded after solo.js.
   ========================================================= */
'use strict';

function npcCardHTML(n) {
  const b = n.blk;
  const who = [n.look, n.job, n.quirk, n.mood].filter(Boolean).map(esc).join(' · ');
  if (!b) {
    return `<article class="ps-npc"><header><b>${esc(n.name || '?')}</b><small>${n.handle ? `„${esc(n.handle)}“` : ''}</small></header>
      ${who ? `<p class="ps-who">${who}</p>` : ''}${n.notes ? `<p>${esc(n.notes)}</p>` : ''}</article>`;
  }
  const I = coreInfo();
  const st = STAT_KEYS.map((k) => { const x = b.stats[k]; return `<div><small>${k}</small><b>${x == null ? '–' : x.v}</b>${x?.alt != null ? `<small>(${x.alt})</small>` : ''}</div>`; }).join('');
  const A = b.armor;
  const weap = b.weapons.map((w) => `${esc(w.name)} <b>${esc(w.base)}</b> · <b>${esc(w.dmg || '–')}</b>${+w.rof > 1 ? ` · AF ${esc(w.rof)}` : ''}`).join('; ');
  const skills = b.skills.map((s) => `${esc(s.name)} <b>${esc(b.kind === 'pc' ? s.v : eff(s))}</b>`).join(', ');
  const crits = typeof CgTrauma !== 'undefined' && CgTrauma.ready(I) ? CgTrauma.injuries(b, I) : [];
  return `<article class="ps-npc"><header><b>${esc(n.name || b.name)}</b><small>${n.handle ? `„${esc(n.handle)}“ · ` : ''}${esc(b.src)}</small><em>${esc(tierLabel(b.tier))}</em></header>
    <div class="ps-st">${st}</div>
    <div class="ps-v">
      <span>${t('sHp')} <b>${esc(b.hp ?? '?')}</b> <span class="ps-line"></span></span>
      <span>${t('sWoundT')} <b>${esc(b.wound ?? '–')}</b></span>
      <span>${t('sDeath')} <b>${esc(b.death ?? '–')}</b></span>
      ${A ? `<span>${t('sArmorS')} ${t('sHead')} <b>${esc(A.head ?? 0)}</b> · ${t('sBody')} <b>${esc(A.body ?? 0)}</b></span>` : ''}
    </div>
    ${weap ? `<p class="ps-wp"><b>${t('sWeapon')}</b>${weap}</p>` : ''}
    ${skills ? `<p><b>${t('sSkills')}</b>${skills}</p>` : ''}
    ${b.programs.length ? `<p><b>${t('sPrograms')}</b>${b.programs.map(esc).join(', ')}</p>` : ''}
    ${b.gear.length ? `<p><b>${t('sGear')}</b>${b.gear.map(esc).join(', ')}</p>` : ''}
    ${crits.length ? `<p><b>${t('sCritsS')}</b>${crits.map((c) => esc(c.row.name)).join(', ')}</p>` : ''}
    ${who ? `<p class="ps-who">${who}</p>` : ''}
    ${n.notes ? `<p>${esc(n.notes)}</p>` : ''}
  </article>`;
}
/* ---------- mission and beat chart ---------- */
const psLines = (n) => Array.from({ length: n }, () => '<div class="ps-line"></div>').join('');
function missionPrintHTML() {
  const M = S.mission;
  const step = (no, key, body) => `<section class="sp-step"><div class="sp-no">${no}</div><div class="sp-body"><h2>${t('m_' + key)}</h2>${body}</div></section>`;
  const val = (v, n = 1) => (v ? `<p>${esc(v)}</p>` : psLines(n));
  const focus = M.focus.length ? `<dl class="sp-dl">${M.focus.map((f) => `<div><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join('')}</dl>` : '';
  return `<div class="ps-title"><h1>${t('tab_mission')}</h1><small>${new Date().toLocaleDateString(lang === 'en' ? 'en-GB' : 'de-DE')}</small></div>
    ${step('01', 'hiring', val(M.hiring))}
    ${step('02', 'type', val(M.type))}
    ${step('03', 'focus', `${focus}${M.notes ? `<p class="sp-notes">${esc(M.notes)}</p>` : ''}${!focus && !M.notes ? psLines(3) : ''}`)}
    ${step('04', 'payment', val(M.payment))}
    ${step('05', 'twist', val(M.twist, 2))}
    <section class="ps-sec ps-notes"><h2>${t('sBrNotes')}</h2>${psLines(4)}</section>`;
}
function beatsPrintHTML() {
  const rows = S.beats.map((b, i) => `<li class="sp-beat ${b.done ? 'done' : ''}">
      <span class="sp-tick">${b.done ? '✓' : ''}</span><span class="sp-n">${String(i + 1).padStart(2, '0')}</span>
      <div><b>${t('beat_' + b.type)}</b>${b.d6 ? ` <small>1d6 = ${b.d6} → ${b.d6 % 2 ? t('sOdd') : t('sEven')}</small>` : ''}<p>${esc(b.text)}</p>${b.note ? `<p class="sp-notes">${esc(b.note)}</p>` : ''}</div></li>`).join('');
  const enc = S.enc?.last;
  return `<div class="ps-title"><h1>${t('tab_beats')}</h1><small>${S.beats.length}</small></div>
    <ol class="sp-beats">${rows}</ol>
    ${S.beats.length ? '' : psLines(6)}
    ${enc ? `<section class="ps-sec"><h2>${t('sEncounter')}</h2><p class="sp-enc"><b>${esc(enc.total)}</b> ${esc(enc.text)} <small>${esc(enc.title)}</small></p></section>` : ''}
    <section class="ps-sec ps-notes"><h2>${t('sBrNotes')}</h2>${psLines(4)}</section>`;
}

/** The tabs that print, and what they put on the sheet. */
const PRINT_TABS = { npcs: () => npcSheetHTML(), mission: missionPrintHTML, beats: beatsPrintHTML };
function npcSheetHTML() {
  const list = S.npcs.filter((n) => n.print !== false);
  return list.length ? `<div class="ps-title"><h1>${t('sPrintHead')}</h1><small>${list.length}</small></div>
    <div class="ps-npcs">${list.map(npcCardHTML).join('')}</div>` : '';
}
/** Fill #printSheet for the open tab (NPCs, mission, beat chart); on other tabs the page prints as before. */
function renderSoloPrint() {
  let el = document.getElementById('printSheet');
  if (!el) { el = document.createElement('div'); el.id = 'printSheet'; el.className = 'ps'; document.body.appendChild(el); }
  const fn = S && PRINT_TABS[S.tab];
  el.innerHTML = fn ? fn() : '';
  return !!el.innerHTML;
}
/** The print button is only there on the tabs that print. */
function printBtnSync() {
  const b = document.querySelector('.printbtn');
  if (b) b.hidden = !(S && PRINT_TABS[S.tab]);
}
let soloPrintReady = false; // the button built the sheet: beforeprint must not rebuild (or empty) it
function npcPrint() {
  if (!renderSoloPrint()) return toast(t('sPrintNone'), true);
  soloPrintReady = true;
  window.print();
}
A.print = npcPrint;
window.addEventListener('beforeprint', () => { if (!soloPrintReady) renderSoloPrint(); });
window.addEventListener('afterprint', () => { soloPrintReady = false; const el = document.getElementById('printSheet'); if (el) el.innerHTML = ''; });
