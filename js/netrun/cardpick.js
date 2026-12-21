/* =========================================================
   NETRUN//GM — where does a library card go?
   - Mobile (≤ 800 px): tapping a card opens a popup with the card
     and one button per target: the Cyberdeck for Programs, a floor
     (or a new one) for everything else.
   - Desktop: drag the card onto a floor or the Cyberdeck; while
     dragging, the valid targets are outlined. A plain click still
     adds to the selected floor, and the target lights up briefly.
   Loaded after app.js and uses its state, helpers and actions.
   ========================================================= */
'use strict';

const CP_MOBILE = window.matchMedia('(max-width: 800px)');
const cpIsProg = (name) => info(name).kind === 'program';

/** Briefly light up where a card went, so a click never ends up "somewhere". */
function cpFlash(name, toDeck = cpIsProg(name)) {
  const el = toDeck ? $('#deckPanel') : $(`.floor[data-fid="${ui.selected}"]`);
  if (!el) return;
  el.classList.remove('cp-flash');
  void el.offsetWidth; // restart the animation
  el.classList.add('cp-flash');
  if (!CP_MOBILE.matches) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  setTimeout(() => el.classList.remove('cp-flash'), 1300);
}

function cpModal() {
  let m = $('#cardPick');
  if (!m) {
    m = document.createElement('div');
    m.id = 'cardPick';
    m.className = 'gen-modal cp-modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.hidden = true;
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target === m) cpClose(); });
  }
  return m;
}
function cpClose() { const m = $('#cardPick'); if (m) { m.hidden = true; m.innerHTML = ''; } }

function cpOpen(name) {
  const c = info(name);
  const g = GROUPS.find((x) => x.id === c.group);
  const used = inUse(name);
  const prog = c.kind === 'program';
  const unknown = c.group === 'other'; // type not read yet: both targets
  const btn = (attrs, main, sub, on) => `<button class="cp-target${on ? ' on' : ''}" ${attrs}><b>${main}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  const targets = prog
    ? btn(`data-act="cp-to-deck"`, esc(t('cpDeck')), esc(t('cpDeckN', { n: state.programs.length })), false)
    : state.floors.map((f, i) => btn(`data-act="cp-to-floor" data-fid="${f.id}"`,
        `${esc(t('cpFloor', { n: floorNo(f.id) }))}${f.label ? ` · ${esc(f.label)}` : ''}`,
        esc(t('cpCards', { n: f.cards.length })) + (f.id === ui.selected ? ` · ${esc(t('cpSelected'))}` : ''),
        f.id === ui.selected)).join('')
      + btn(`data-act="cp-to-new"`, esc(t('cpNewFloor')), esc(t('cpFloor', { n: state.floors.length + 1 })), false)
      + (unknown ? btn(`data-act="cp-to-deck"`, esc(t('cpDeck')), esc(t('cpDeckN', { n: state.programs.length })), false) : '');
  const m = cpModal();
  m.dataset.name = name;
  m.innerHTML = `<div class="gen-box cp-box">
    <header><h2>${esc(t('cpTitle'))}</h2><button class="btn cp-x" data-act="cp-close" aria-label="${esc(t('cpCancel'))}">✕</button></header>
    <div class="cp-card">
      <img src="${c.url}" alt="">
      <div class="cp-info">
        <b class="cp-name">${esc(cardName(name))}</b>
        <small class="muted">${esc(g?.label || t('groupOther'))}</small>
        ${statLine(name)}
        ${used ? `<small class="cp-used">${esc(t('cpInUse', { n: used }))}</small>` : ''}
      </div>
    </div>
    <div class="cp-targets">${targets}</div>
    <button class="btn cp-cancel" data-act="cp-close">${esc(t('cpCancel'))}</button>
  </div>`;
  m.hidden = false;
  $('.cp-target', m)?.focus();
}

function cpDone(name, toDeck = cpIsProg(name)) {
  cpClose();
  const where = toDeck ? t('cpDeck') : t('cpFloor', { n: floorNo(ui.selected) });
  toast(t('cpAdded', { name: cardName(name), where }));
  cpFlash(name, toDeck);
}

const cpAddBook = A['add'];
Object.assign(A, {
  'add': (el, ...rest) => {
    const name = el.dataset.name;
    if (CP_MOBILE.matches && !IS_PLAYER) return cpOpen(name);
    cpAddBook(el, ...rest);
    cpFlash(name);
  },
  'cp-close': () => cpClose(),
  'cp-to-deck': () => {
    const name = $('#cardPick').dataset.name;
    addCard(name, null, true);
    cpDone(name, true);
  },
  'cp-to-floor': (el) => {
    const name = $('#cardPick').dataset.name;
    ui.selected = el.dataset.fid; saveUI();
    addCard(name, el.dataset.fid);
    cpDone(name);
  },
  'cp-to-new': () => {
    const name = $('#cardPick').dataset.name;
    const sel = state.floors.some((x) => x.id === ui.selected) ? ui.selected : null;
    const f = newFloor(sel ? lineTop(sel) : undefined); // on top of the line of the selected floor
    mutate(() => { state.floors.push(f); ui.selected = f.id; saveUI(); }, () => t('logFloorAdded', { n: floorNo(f.id) }));
    addCard(name, f.id);
    cpDone(name);
  },
});

/* desktop: outline the valid drop targets while a library card is dragged */
document.addEventListener('dragstart', (e) => {
  const lib = e.target.closest?.('.lib-card');
  if (lib) document.body.classList.add(cpIsProg(lib.dataset.name) ? 'drag-prog' : 'drag-arch');
});
document.addEventListener('dragend', () => document.body.classList.remove('drag-prog', 'drag-arch'));
document.addEventListener('drop', () => document.body.classList.remove('drag-prog', 'drag-arch'));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cpClose(); });
