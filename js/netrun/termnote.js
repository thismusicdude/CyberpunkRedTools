/* =========================================================
   NETRUN//GM — data notes as a green console.
   Players: a shared note opens full screen with everything known
   about the card (type, floor, DV if shared, status, the note).
   GM: ⌨ on a note opens a console editor for it.
   Loaded after app.js.
   ========================================================= */
'use strict';

let termOpen = null; // { uid, edit }
const termFile = (c) => cardFile(c.name) + '.dat';

function termBox() {
  let m = $('#termView');
  if (!m) {
    m = document.createElement('div');
    m.id = 'termView';
    m.className = 'term-modal';
    m.hidden = true;
    document.body.appendChild(m);
  }
  return m;
}
function termClose() {
  termOpen = null;
  const m = $('#termView');
  if (m) { m.hidden = true; m.innerHTML = ''; }
  document.body.classList.remove('term-lock');
}

/** Players: everything they may know about the card, as console output. */
function termViewHTML(hit, P) {
  const { card: c, floor: f } = hit;
  const no = floorNo(f.id);
  const dv = c.dv && (!P || state.shareDV) ? `DV${c.dv}` : t('termUnknown');
  const status = c.interacted ? `${actLabel(c.name).toUpperCase()} · ${t('termDone')}` : t('termOpen');
  const lines = (P && !state.shareNotes ? '' : c.note || '').trim().split('\n').filter((l, i, a) => l.trim() || a.length > 1);
  let k = 0;
  const line = (cls, html) => `<div class="term-row ${cls}" style="--d:${k++}">${html}</div>`;
  return `<div class="term-screen" role="dialog" aria-modal="true" aria-label="${esc(cardName(c.name))}">
    <div class="term-bar"><span>NET//TERMINAL — ${esc(t('floorWord'))} ${esc(no)}</span>
      <button class="term-x" data-act="term-close" title="${esc(t('termClose'))}" aria-label="${esc(t('termClose'))}">✕</button></div>
    <div class="term-body">
      ${line('dim', `$ ssh netrunner@floor-${esc(no.toLowerCase())}`)}
      ${line('dim', esc(t('termConnected')))}
      ${line('', `$ stat ${esc(termFile(c))}`)}
      ${line('kv', `<b>${esc(t('termType'))}</b><span>${esc(cardName(c.name).toUpperCase())}</span>`)}
      ${line('kv', `<b>${esc(t('floorWord'))}</b><span>${esc(no)}${f.label ? ` · ${esc(f.label)}` : ''}</span>`)}
      ${line('kv', `<b>${abbr('stDV')}</b><span>${esc(dv)}</span>`)}
      ${line('kv', `<b>${esc(t('termStatus'))}</b><span>${esc(status)}</span>`)}
      ${line('', `$ cat ${esc(termFile(c))}`)}
      ${lines.length ? lines.map((l) => line('data', esc(l) || '&nbsp;')).join('') : line('dim', esc(t('termEmpty')))}
      ${line('', '$ <span class="term-cur"></span>')}
    </div>
  </div>`;
}

/** GM: console editor for the note. */
function termEditHTML(hit) {
  const { card: c, floor: f } = hit;
  return `<div class="term-screen term-edit" role="dialog" aria-modal="true" aria-label="${esc(cardName(c.name))}">
    <div class="term-bar"><span>$ nano ${esc(termFile(c))} — ${esc(t('floorWord'))} ${esc(floorNo(f.id))}</span>
      <button class="term-x" data-act="term-close" title="${esc(t('termCancel'))}" aria-label="${esc(t('termCancel'))}">✕</button></div>
    <textarea class="term-input" spellcheck="false" placeholder="${esc(t('termPh'))}">${esc(c.note || '')}</textarea>
    <div class="term-foot">
      <span class="dim">${esc(state.shareNotes ? t('termShared') : t('termNotShared'))}</span>
      <span class="term-keys">
        <button class="term-btn" data-act="term-save"><b>^S</b> ${esc(t('termSave'))}</button>
        <button class="term-btn" data-act="term-close"><b>Esc</b> ${esc(t('termCancel'))}</button>
      </span>
    </div>
  </div>`;
}

function termShow(uid, edit, still = false) {
  const hit = findCard(uid);
  if (!hit) return termClose();
  termOpen = { uid, edit };
  const m = termBox();
  m.innerHTML = edit ? termEditHTML(hit) : termViewHTML(hit, pv());
  m.classList.toggle('editing', !!edit);
  m.classList.toggle('still', still);
  m.hidden = false;
  document.body.classList.add('term-lock');
  if (edit) { const ta = m.querySelector('.term-input'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
}
function termSave() {
  const ta = $('#termView .term-input');
  const hit = termOpen && findCard(termOpen.uid);
  if (!ta || !hit) return termClose();
  const v = ta.value.replace(/\s+$/, '');
  termClose();
  if (v !== (hit.card.note || '')) mutate(() => { hit.card.note = v; }, t('logNote', { name: cardName(hit.card.name), n: floorNo(hit.floor.id) }));
}

Object.assign(A, {
  'term-open': (el, id) => termShow(id, false),
  'note-edit': (el, id) => termShow(id, true),
  'term-close': () => termClose(),
  'term-save': () => termSave(),
});
// the player's screen follows the GM's edits; the editor is left alone while typing
const renderBookTerm = render;
render = function () {
  renderBookTerm();
  if (termOpen && !termOpen.edit) {
    const hit = findCard(termOpen.uid);
    if (!hit || (pv() && (!hit.card.revealed || !state.shareNotes))) termClose();
    else termShow(termOpen.uid, false, true); // redraw without the typing effect
  }
};
document.addEventListener('keydown', (e) => {
  if (!termOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); termClose(); return; }
  if (termOpen.edit && (e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 's' || e.key === 'Enter')) { e.preventDefault(); termSave(); }
}, true);
// the small consoles are divs with role=button: Enter/Space open them
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.term-note[data-act]') && !termOpen) { e.preventDefault(); e.target.click(); }
});
// players: a click anywhere on the full-screen console closes it
document.addEventListener('click', (e) => {
  const m = $('#termView');
  if (!termOpen || !m || m.hidden) return;
  if (termOpen.edit ? e.target === m : m.contains(e.target) && !e.target.closest('[data-act]')) termClose();
});
