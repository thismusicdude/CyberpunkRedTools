/* =========================================================
   NETRUN//GM — deck editor: saved Program sets for a Netrunner's
   Cyberdeck. The quick select in the Cyberdeck panel puts a set
   into the Program Row with one click.
   Loaded after app.js and uses its state, helpers and actions.
   ========================================================= */
'use strict';

const LS_DECKS = 'netrun-gm:decks:v1';
const DECK_SLOTS = [5, 7, 9]; // poor, standard, excellent quality
let decks = (() => { try { const d = JSON.parse(localStorage.getItem(LS_DECKS) || '[]'); return Array.isArray(d) ? d : []; } catch { return []; } })();
const DE = { edit: null };

function saveDecks() {
  localStorage.setItem(LS_DECKS, JSON.stringify(decks));
  renderQuick();
}
/** Program cards of the loaded deck (their type is read from the card images). */
const programCards = () => [...deck.cards.values()].filter((c) => c.kind === 'program');

/* ---------------- quick select in the Cyberdeck panel ---------------- */
function renderQuick() {
  const sel = $('#deckQuick');
  if (!sel) return;
  sel.innerHTML = `<option value="">${esc(t(decks.length ? 'deckQuick' : 'deckQuickNone'))}</option>`
    + decks.map((d) => `<option value="${d.id}">${esc(d.name || t('deckUnnamed'))} · ${d.programs.length + (d.custom?.length || 0)}${d.runner ? ` · ${esc(d.runner)}` : ''}</option>`).join('');
  sel.value = '';
}
function loadPreset(id) {
  const d = decks.find((x) => x.id === id);
  if (!d) return;
  if (state.programs.length && !confirm(t('deckConfirmLoad', { name: d.name || t('deckUnnamed'), n: state.programs.length }))) return renderQuick();
  mutate(() => {
    // a name the card deck does not know (or an own program from CHAR//GEN) becomes a ? card instead of vanishing
    state.programs = d.programs.map((n) => (deck.cards.has(n) || !deck.cards.size ? newProgram(n) : newOwnProgram(n)))
      .concat((d.custom || []).map(newOwnProgram));
    if (d.runner) state.runner = d.runner;
    if (+d.iface > 0) state.ifaceRank = +d.iface;
    if (+d.netActions > 0) state.netAct = { n: +d.netActions, max: +d.netActions };
  }, t('logDeckLoaded', { name: d.name || t('deckUnnamed'), n: d.programs.length + (d.custom?.length || 0) }));
  renderQuick();
}

/* ---------------- editor ---------------- */
function deckModal() {
  let m = $('#deckModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'deckModal';
    m.className = 'gen-modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target === m) closeDeckEd(); });
    m.addEventListener('input', (e) => {
      if (!DE.edit) return;
      const f = e.target.dataset.de;
      if (f === 'name' || f === 'runner') DE.edit[f] = e.target.value;
    });
    m.addEventListener('change', (e) => {
      if (DE.edit && e.target.dataset.de === 'slots') { DE.edit.slots = +e.target.value; renderDeckEd(); }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) closeDeckEd(); });
  }
  return m;
}
function closeDeckEd() { const m = $('#deckModal'); if (m) m.hidden = true; }
const blankDeck = () => ({ id: uid(), name: '', runner: state.runner || '', slots: 7, programs: [] });
function renderDeckEd(focus) {
  const m = deckModal();
  m.hidden = false;
  const E = DE.edit;
  const list = decks.map((d) => `<li><button class="de-item ${E && E.id === d.id ? 'on' : ''}" data-act="de-pick" data-id="${d.id}">
      <b>${esc(d.name || t('deckUnnamed'))}</b><small>${t('deCount', { n: d.programs.length + (d.custom?.length || 0), s: d.slots || 7 })}${d.runner ? ` · ${esc(d.runner)}` : ''}</small></button></li>`).join('');
  let edit = `<p class="gen-p muted">${esc(t('dePick'))}</p>`;
  if (E) {
    const count = (n) => E.programs.filter((x) => x === n).length;
    const over = E.programs.length + (E.custom?.length || 0) > E.slots;
    const groups = GROUPS.filter((g) => g.kind === 'program').map((g) => {
      const cards = programCards().filter((c) => c.group === g.id).sort((a, b) => cardName(a.name).localeCompare(cardName(b.name)));
      if (!cards.length) return '';
      return `<div class="de-group"><h4><i style="background:${g.bar}"></i>${esc(grpLabel(g))}</h4><div class="de-pool">${cards.map((c) => {
        const n = count(c.name);
        return `<button class="de-card ${n ? 'has' : ''}" data-act="de-add" data-name="${esc(c.name)}" title="${esc(t('deAddT', { name: cardName(c.name) }))}">${n ? `<b class="de-n">${n}×</b>` : ''}
          ${c.url ? `<img src="${c.url}" alt="" loading="lazy">` : ''}<span>${esc(cardName(c.name))}</span>${statLine(c.name)}</button>`;
      }).join('')}</div></div>`;
    }).join('');
    edit = `<div class="gen-opts">
        <div><span class="glbl">${esc(t('deName'))}</span><input class="deck-name" data-de="name" value="${esc(E.name)}" placeholder="${esc(t('deNamePh'))}"></div>
        <div><span class="glbl">${esc(t('deRunner'))}</span><input class="deck-name" data-de="runner" value="${esc(E.runner)}" placeholder="${esc(t('runnerPh'))}"></div>
        <div><span class="glbl">${esc(t('deSlots'))}</span><select data-de="slots">${DECK_SLOTS.map((n) => `<option value="${n}" ${E.slots === n ? 'selected' : ''}>${t('deSlotsOpt', { n })}</option>`).join('')}</select></div>
      </div>
      <div class="glbl">${esc(t('deChosen', { n: E.programs.length + (E.custom?.length || 0), s: E.slots }))}${over ? ` <span class="de-over">${esc(t('deOver'))}</span>` : ''}</div>
      <div class="de-chosen">${E.programs.map((n, i) => `<button class="de-chip" data-act="de-rem" data-i="${i}" title="${esc(t('deRemT'))}">${esc(cardName(n))} <i>✕</i></button>`).join('')}${(E.custom || []).map((x, i) => `<button class="de-chip own" data-act="de-rem-c" data-i="${i}" title="${esc(t('tOwnCard'))} · ${esc(t('deRemT'))}">? ${esc(x.name)} <i>✕</i></button>`).join('')}${E.programs.length || E.custom?.length ? '' : `<span class="gen-p muted">${esc(t('deEmpty'))}</span>`}</div>
      <div class="glbl">${esc(t('dePool'))}</div>
      ${groups}
      <footer class="gen-act">
        <button class="btn btn-hot" data-act="de-save-load">${esc(t('deSaveLoad'))}</button>
        <button class="btn" data-act="de-save">${esc(t('deSave'))}</button>
        ${decks.some((d) => d.id === E.id) ? `<button class="link danger" data-act="de-del">${esc(t('deDelete'))}</button>` : ''}
      </footer>`;
  }
  m.innerHTML = `<div class="gen-box deck-ed">
    <header><h2>${esc(t('deTitle'))}</h2><button class="mini" data-act="de-close" aria-label="${esc(t('genClose'))}">✕</button></header>
    <p class="gen-p muted">${esc(t('deIntro'))}</p>
    <div class="de-grid">
      <aside class="de-list">
        <button class="btn" data-act="de-new">${esc(t('deNew'))}</button>
        <button class="btn" data-act="de-from-row" ${state.programs.length ? '' : 'disabled'}>${esc(t('deFromRow'))}</button>
        <ul>${list || `<li class="gen-p muted">${esc(t('deNone'))}</li>`}</ul>
      </aside>
      <section class="de-edit">${edit}</section>
    </div></div>`;
  if (focus) m.querySelector(`[data-de="${focus}"]`)?.focus();
}
function storeEdit() {
  const E = DE.edit;
  if (!E) return null;
  E.name = E.name.trim() || t('deckUnnamed');
  E.runner = (E.runner || '').trim();
  const i = decks.findIndex((d) => d.id === E.id);
  const copy = JSON.parse(JSON.stringify(E));
  if (i >= 0) decks[i] = copy; else decks.push(copy);
  saveDecks();
  return copy;
}

Object.assign(A, {
  'de-open': () => { DE.edit = DE.edit && decks.some((d) => d.id === DE.edit.id) ? DE.edit : (decks[0] ? JSON.parse(JSON.stringify(decks[0])) : null); renderDeckEd(); },
  'de-close': () => closeDeckEd(),
  'de-new': () => { DE.edit = blankDeck(); renderDeckEd('name'); },
  'de-from-row': () => { DE.edit = { ...blankDeck(), name: state.runner ? t('deDeckOf', { r: state.runner }) : '', programs: state.programs.filter((p) => !p.own).map((p) => p.name),
    custom: state.programs.filter((p) => p.own).map((p) => ({ name: p.name, kind: p.kind, cls: p.cls, ...p.stats, rez: p.rezMax })) }; renderDeckEd('name'); },
  'de-pick': (el) => { const d = decks.find((x) => x.id === el.dataset.id); if (d) { DE.edit = JSON.parse(JSON.stringify(d)); renderDeckEd(); } },
  'de-add': (el) => {
    const n = el.dataset.name;
    DE.edit.programs.push(n);
    renderDeckEd();
  },
  'de-rem': (el) => { DE.edit.programs.splice(+el.dataset.i, 1); renderDeckEd(); },
  'de-rem-c': (el) => { DE.edit.custom.splice(+el.dataset.i, 1); renderDeckEd(); },
  'de-save': () => { const d = storeEdit(); renderDeckEd(); toast(t('deSaved', { name: d.name })); },
  'de-save-load': () => { const d = storeEdit(); closeDeckEd(); loadPreset(d.id); },
  'de-del': () => {
    const E = DE.edit;
    if (!confirm(t('deConfirmDel', { name: E.name || t('deckUnnamed') }))) return;
    decks = decks.filter((d) => d.id !== E.id);
    saveDecks();
    DE.edit = decks[0] ? JSON.parse(JSON.stringify(decks[0])) : null;
    renderDeckEd();
  },
});

(function initDecks() {
  if (IS_PLAYER) return;
  const sel = $('#deckQuick');
  if (sel) sel.addEventListener('change', () => { if (sel.value) loadPreset(sel.value); });
  renderQuick();
  // other tabs (a second GM window) keep the list in step
  window.addEventListener('storage', (e) => { if (e.key === LS_DECKS) { try { decks = JSON.parse(e.newValue || '[]'); } catch { decks = []; } renderQuick(); } });
  // the language switch re-labels the quick select
  const apply = window.applyI18n;
  if (typeof apply === 'function') window.applyI18n = (...a) => { const r = apply(...a); renderQuick(); return r; };
})();
