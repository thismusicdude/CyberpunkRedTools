/* =========================================================
   SOLO//MODE — NPC print sheet: the ticked NPCs of the NPC tab as
   compact cards, two columns on A4 (#printSheet, see css/print.css).
   Loaded after solo.js; only declarations and two listeners.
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
/** Fill #printSheet with the ticked NPCs while the NPC tab is open; on other tabs the page prints as before. */
function renderNpcPrint(all) {
  let el = document.getElementById('printSheet');
  if (!el) { el = document.createElement('div'); el.id = 'printSheet'; el.className = 'ps'; document.body.appendChild(el); }
  const list = S && (all === true || S.tab === 'npcs') ? S.npcs.filter((n) => n.print !== false) : [];
  el.innerHTML = list.length ? `<div class="ps-title"><h1>${t('sPrintHead')}</h1><small>${list.length}</small></div>
    <div class="ps-npcs">${list.map(npcCardHTML).join('')}</div>` : '';
  return list.length;
}
let npcPrintReady = false; // the button built the sheet: beforeprint must not rebuild (or empty) it
function npcPrint() {
  if (!renderNpcPrint(true)) return toast(t('sPrintNone'), true);
  npcPrintReady = true;
  window.print();
}
A.print = npcPrint;
window.addEventListener('beforeprint', () => { if (!npcPrintReady) renderNpcPrint(); });
window.addEventListener('afterprint', () => { npcPrintReady = false; const el = document.getElementById('printSheet'); if (el) el.innerHTML = ''; });
