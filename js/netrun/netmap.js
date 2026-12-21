/* =========================================================
   NETRUN//GM — NET map: the architecture as a graph, and its editor.
   One node per floor: the main line is the left column (floor 1 at
   the bottom), each branch a column to the right, linked to the floor
   it splits off from. The board shows only the selected floor; the map
   is where floors are picked, added, inserted, re-hung and deleted.
   Also used read-only in the generator preview.
   Loaded after app.js and archgen.js.
   ========================================================= */
'use strict';

const NM = { w: 132, h: 50, gx: 34, gy: 20 };
let nmLastClick = { fid: null, t: 0 };
let nmLinking = null;
let nmHelp = false; // the map's help popover is open // id of the floor being re-hung: the next node clicked is its new floor below

/**
 * nodes: [{ id, col, lvl, no, parent, split, names: [..], cls, act, off }]
 * Fixed node size, so the positions (and the links) come straight from column and level.
 */
function netMapHTML(nodes, opts = {}) {
  if (!nodes.length) return '';
  const maxLvl = Math.max(...nodes.map((n) => n.lvl));
  const cols = Math.max(...nodes.map((n) => n.col)) + 1;
  const x = (n) => n.col * (NM.w + NM.gx), y = (n) => (maxLvl - n.lvl) * (NM.h + NM.gy);
  const W = cols * NM.w + (cols - 1) * NM.gx, H = maxLvl * NM.h + (maxLvl - 1) * NM.gy;
  const by = new Map(nodes.map((n) => [n.id, n]));
  let main = '', br = '';
  for (const n of nodes) {
    const p = n.parent != null && by.get(n.parent);
    if (!p) continue;
    const cx = x(n) + NM.w / 2, top = y(n) + NM.h;
    if (n.split) br += `M${x(p) + NM.w} ${y(p) + NM.h / 2}H${cx}V${top}`;
    else main += `M${x(p) + NM.w / 2} ${y(p)}L${cx} ${top}`;
  }
  const node = (n) => {
    const attrs = n.act && !n.off
      ? `role="button" tabindex="0" data-act="${n.act}" data-fid="${n.id}" title="${esc(t('nmGo', { n: n.no }))}"${opts.edit ? ' draggable="true"' : ''}`
      : '';
    return `<div class="nm-node ${n.col ? 'nm-br' : ''} ${n.act ? 'nm-act' : ''} ${n.off ? 'nm-off' : ''} ${n.cls || ''}" style="left:${x(n)}px;top:${y(n)}px" ${attrs}>
      <b>${esc(n.no)}</b><span>${n.names.map(esc).join(' · ') || '–'}</span></div>`;
  };
  return `<div class="net-map ${opts.cls || ''}"><div class="nm-canvas" style="width:${W}px;height:${H}px${opts.zoom && opts.zoom !== 1 ? `;zoom:${opts.zoom}` : ''}">
    <svg width="${W}" height="${H}" aria-hidden="true"><path class="nl-main" d="${main}"/><path class="nl-branch" d="${br}"/></svg>
    ${nodes.map(node).join('')}</div></div>`;
}

/* ---------------- board ---------------- */
const nmEdit = () => !IS_PLAYER && !pv();
function boardMapNodes(L) {
  const P = pv();
  const shown = viewFloorId();
  return state.floors.map((f) => {
    const p = L.pos.get(f.id);
    const names = f.cards.map((c) => (P && !c.revealed ? '?' : cardName(c.name)));
    const cls = [state.runnerFloor === f.id ? 'runner' : '', f.id === shown ? 'sel' : '', nmLinking === f.id ? 'linking' : '',
      f.cards.length && f.cards.every((c) => c.revealed) ? 'open' : ''].join(' ');
    const off = !!nmLinking && (f.id === nmLinking || isBelow(nmLinking, f.id)); // a floor cannot hang on itself or on a floor above it
    return { id: f.id, col: p.col, lvl: p.lvl, no: p.no, parent: p.parent, split: p.split, names, cls, act: 'nm-go', off };
  });
}
/**
 * The bar above the map. It is built the same way in every state (editing, re-linking, player view), with a
 * fixed-width label, so its buttons and the map below never move: buttons that do not apply are only greyed
 * out or hidden, and messages float below the bar.
 */
function nmToolsHTML(L) {
  const fid = nmLinking || viewFloorId();
  const p = fid && L.pos.get(fid);
  if (!p) return '';
  const edit = nmEdit();
  // icon buttons: the text is the hint (title) and the accessible name
  const b = (act, icon, label, tip, extra = '', on = true) => {
    const hint = `${t(label)}: ${t(tip, { n: p.no })}`;
    return `<button class="btn nm-b nm-ico ${extra}" data-act="${act}" data-fid="${fid}" title="${esc(hint)}" aria-label="${esc(t(label))}"${on && !nmLinking ? '' : ' aria-disabled="true" data-off="1"'}>${icon}</button>`;
  };
  // while re-linking, ⤴ stays where it is and cancels
  const link = nmLinking
    ? `<button class="btn nm-b nm-ico on" data-act="nm-cancel" title="${esc(t('nmCancel'))}" aria-label="${esc(t('nmCancel'))}" aria-pressed="true">⤴</button>`
    : b('nm-link', '⤴', 'nmLink', 'tNmLink', '', !!p.parent);
  const pop = nmLinking
    ? `<div class="nm-pop nm-linkmsg" role="status">${esc(t('nmLinking', { n: p.no }))}</div>`
    : nmHelp && edit ? `<div class="nm-pop nm-help" role="note" data-act="nm-help" title="${esc(t('nmHelpClose'))}"><ul>${t('nmHint').split(' · ').map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
  return `<div class="nm-tools ${edit ? '' : 'nm-ro'}">
      <b class="nm-cur" title="${esc(t('floorWord'))} ${esc(p.no)}">${esc(t('floorWord'))} ${esc(p.no)}</b>
      ${b('nm-above', '+↑', 'nmAbove', 'tNmAbove')}
      ${b('nm-below', '+↓', 'nmBelow', 'tNmBelow')}
      ${b('nm-branch', '⑂', 'nmBranch', 'tNmBranch')}
      ${link}
      ${b('nm-main', '★', 'nmMain', 'tNmMain', '', !!p.split)}
      ${b('floor-del', '✕', 'nmDel', 'tNmDel', 'warn')}
      <button class="btn nm-b nm-ico nm-q ${nmHelp ? 'on' : ''}" data-act="nm-help" title="${esc(t('nmHelp'))}" aria-label="${esc(t('nmHelp'))}" aria-expanded="${nmHelp}"${nmLinking ? ' aria-disabled="true" data-off="1"' : ''}>?</button>
      ${pop}
    </div>`;
}
function renderNetMap() {
  const box = $('#netMap');
  if (!box) return;
  const on = state.floors.length > 0;
  box.hidden = !on;
  if (!on) return;
  const L = netLayout();
  const old = box.querySelector('.net-map');
  const keep = old ? { b: old.scrollHeight - old.scrollTop, l: old.scrollLeft } : null; // stay where the GM scrolled
  box.innerHTML = nmToolsHTML(L) + netMapHTML(boardMapNodes(L), { edit: nmEdit(), zoom: nmZoom });
  const map = box.querySelector('.net-map');
  if (map) { map.scrollTop = keep ? map.scrollHeight - keep.b : map.scrollHeight; if (keep) map.scrollLeft = keep.l; } // start at floor 1 (bottom)
}
// the board map follows every render of the floors
const renderFloorsBook = renderFloors;
renderFloors = function () { renderFloorsBook(); renderNetMap(); };

/* ---------------- editing ---------------- */
/** Hang floor fid (with everything on top of it) on floor `to`. */
function relink(fid, to) {
  nmLinking = null;
  if (!fid || !to || fid === to || isBelow(fid, to)) { renderFloors(); return; }
  mutate(() => {
    const [f] = state.floors.splice(floorIndex(fid), 1);
    f.parent = to;
    state.floors.push(f); // last child: a new branch, or the line's next floor if `to` is a top floor
  }, () => t('logLinked', { n: floorNo(fid), m: floorNo(to) }));
}
function nmInsert(fn, logKey) {
  let nf;
  mutate(() => { nf = fn(); ui.selected = nf.id; saveUI(); }, () => t(logKey, { n: floorNo(nf.id) }));
  showFloor(nf.id);
}
function showFloor(fid) {
  const f = $(`.floor[data-fid="${fid}"]`);
  if (!f) return;
  if (innerWidth <= 800) f.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  f.classList.remove('cp-flash'); void f.offsetWidth; f.classList.add('cp-flash');
  setTimeout(() => f.classList.remove('cp-flash'), 1300);
}

Object.assign(A, {
  'nm-go': (el) => {
    const fid = el.dataset.fid;
    if (nmLinking) return relink(nmLinking, fid);
    // double-click: the Netrunner moves here (again: leaves the NET). Same node twice in a row, because
    // the first click redraws the map and the browser's click count does not survive that everywhere.
    const now = performance.now();
    const dbl = nmLastClick.fid === fid && now - nmLastClick.t < 450;
    nmLastClick = dbl ? { fid: null, t: 0 } : { fid, t: now };
    if (dbl && !IS_PLAYER) {
      return mutate(() => { state.runnerFloor = state.runnerFloor === fid ? null : fid; },
        () => (state.runnerFloor ? t('logRunnerIn', { n: floorNo(fid) }) : t('logRunnerOut')));
    }
    if (IS_PLAYER) playerPick = fid;
    else { ui.selected = fid; saveUI(); }
    renderFloors();
    showFloor(fid);
  },
  // a new floor directly on top: it takes the place of the floor that continued the line
  'nm-above': (el, id, fid) => nmInsert(() => {
    const nf = newFloor(fid);
    const next = state.floors.find((x) => x.parent === fid);
    if (next) { next.parent = nf.id; state.floors.splice(floorIndex(next.id), 0, nf); } else state.floors.push(nf);
    return nf;
  }, 'logInserted'),
  // a new floor between this one and the floor below it
  'nm-below': (el, id, fid) => nmInsert(() => {
    const f = state.floors[floorIndex(fid)];
    const nf = newFloor(f.parent ?? null);
    f.parent = nf.id;
    state.floors.splice(floorIndex(fid), 0, nf);
    return nf;
  }, 'logInserted'),
  // a new branch off this floor (or the next floor of the line, if nothing is on top yet)
  'nm-branch': (el, id, fid) => nmInsert(() => { const nf = newFloor(fid); state.floors.push(nf); return nf; }, 'logBranched'),
  'nm-link': (el, id, fid) => { nmLinking = fid; renderNetMap(); },
  'nm-cancel': () => { nmLinking = null; renderNetMap(); },
  'nm-help': () => { nmHelp = !nmHelp; renderNetMap(); },
  // make a branch the floor that continues the line (the other one becomes the branch)
  'nm-main': (el, id, fid) => mutate(() => {
    const f = state.floors[floorIndex(fid)];
    const first = state.floors.find((x) => x.parent === f.parent);
    if (!first || first === f) return ABORT;
    state.floors.splice(floorIndex(fid), 1);
    state.floors.splice(floorIndex(first.id), 0, f);
  }, () => t('logMain', { n: floorNo(fid) })),
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (nmLinking || nmHelp)) { nmLinking = null; nmHelp = false; renderNetMap(); }
  // map nodes are divs with role=button (so they can be dragged): Enter/Space click them
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.nm-node[data-act]')) { e.preventDefault(); e.target.click(); }
});

/* ---------------- zoom: mouse wheel on the board map, towards the pointer ---------------- */
const LS_NMZOOM = 'netrun-gm:nmzoom';
const NM_ZOOM = { min: 0.35, max: 2.5 };
let nmZoom = clamp(+localStorage.getItem(LS_NMZOOM) || 1, NM_ZOOM.min, NM_ZOOM.max);
let nmZoomSave;
/** Zoom the board map to z, keeping the map point under (x, y) where it is. */
function nmSetZoom(z, x, y) {
  const map = $('#netMap .net-map'), canvas = map?.querySelector('.nm-canvas');
  z = clamp(z, NM_ZOOM.min, NM_ZOOM.max);
  if (!canvas || Math.abs(z - nmZoom) < 0.001) return;
  const r0 = canvas.getBoundingClientRect();
  const px = (x - r0.left) / nmZoom, py = (y - r0.top) / nmZoom; // the point in unzoomed map units
  nmZoom = z;
  canvas.style.zoom = z;
  const r1 = canvas.getBoundingClientRect();
  map.scrollLeft += r1.left + px * z - x;
  map.scrollTop += r1.top + py * z - y;
  clearTimeout(nmZoomSave);
  nmZoomSave = setTimeout(() => localStorage.setItem(LS_NMZOOM, String(Math.round(nmZoom * 1000) / 1000)), 300);
}
document.addEventListener('wheel', (e) => {
  const map = e.target.closest?.('#netMap .net-map');
  if (!map) return;
  e.preventDefault();
  const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
  nmSetZoom(nmZoom * Math.exp(-d * 0.0015), e.clientX, e.clientY);
}, { passive: false });
// double-click on the background: back to 100 %
document.addEventListener('dblclick', (e) => {
  if (!e.target.closest?.('#netMap .net-map') || e.target.closest('.nm-node')) return;
  nmSetZoom(1, e.clientX, e.clientY);
});

/* ---------------- pan: drag the map's background with the mouse (touch scrolls natively) ---------------- */
let nmPan = null, nmPanned = false;
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  const map = e.target.closest?.('.net-map');
  if (!map || e.target.closest('.nm-node')) return;
  nmPan = { map, x: e.clientX, y: e.clientY, l: map.scrollLeft, t: map.scrollTop, moved: false };
});
addEventListener('pointermove', (e) => {
  if (!nmPan) return;
  const dx = e.clientX - nmPan.x, dy = e.clientY - nmPan.y;
  if (!nmPan.moved && Math.hypot(dx, dy) < 4) return;
  nmPan.moved = true;
  nmPan.map.classList.add('panning');
  nmPan.map.scrollLeft = nmPan.l - dx;
  nmPan.map.scrollTop = nmPan.t - dy;
});
addEventListener('pointerup', () => {
  if (!nmPan) return;
  if (nmPan.moved) { nmPanned = true; setTimeout(() => { nmPanned = false; }, 0); } // no click after a pan
  nmPan.map.classList.remove('panning');
  nmPan = null;
});
document.addEventListener('click', (e) => { if (nmPanned) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ---------------- resize: the splitter between the floor and the map ---------------- */
const LS_NMSIZE = 'netrun-gm:nmsize';
let nmSize = (() => { try { return JSON.parse(localStorage.getItem(LS_NMSIZE) || '{}') || {}; } catch { return {}; } })();
const nmMobile = () => innerWidth <= 800;
function applyNmSize() {
  const body = $('.arch-body');
  if (!body) return;
  body.style.setProperty('--nm-w', nmSize.w ? `${nmSize.w}px` : 'auto');
  body.style.setProperty('--nm-h', nmSize.h ? `${nmSize.h}px` : 'auto');
  body.classList.toggle('nm-w', !!nmSize.w);
  body.classList.toggle('nm-h', !!nmSize.h);
}
(() => {
  const split = $('#nmSplit');
  if (!split) return;
  split.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    try { split.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    const body = $('.arch-body'), wrap = $('#netMap');
    const mobile = nmMobile();
    const start = { x: e.clientX, y: e.clientY, w: wrap.offsetWidth, h: wrap.offsetHeight };
    body.classList.add('resizing');
    const move = (ev) => {
      // desktop: the map is on the right, so dragging left makes it wider; phone: the map is on top
      if (mobile) nmSize.h = Math.round(clamp(start.h + ev.clientY - start.y, 110, innerHeight * 0.85));
      else nmSize.w = Math.round(clamp(start.w - (ev.clientX - start.x), 240, Math.max(240, body.clientWidth - 280)));
      applyNmSize();
    };
    const up = () => {
      split.removeEventListener('pointermove', move);
      body.classList.remove('resizing');
      localStorage.setItem(LS_NMSIZE, JSON.stringify(nmSize));
    };
    split.addEventListener('pointermove', move);
    split.addEventListener('pointerup', up, { once: true });
    split.addEventListener('pointercancel', up, { once: true });
  });
  split.addEventListener('dblclick', () => {
    if (nmMobile()) delete nmSize.h; else delete nmSize.w;
    localStorage.setItem(LS_NMSIZE, JSON.stringify(nmSize));
    applyNmSize();
  });
  applyNmSize();
})();

/* ---------------- generator preview ---------------- */
/** Nodes of a generated preview, laid out like the board (archgen's floor list: main line, then branches). */
function previewMapNodes(P) {
  const mainIds = [];
  const last = {};
  const tree = P.floors.map((f, i) => {
    const id = `p${i}`;
    let parent;
    if (!f.branch) { parent = mainIds.length ? mainIds[mainIds.length - 1] : null; mainIds.push(id); }
    else { parent = last[f.branch] || mainIds[f.from - 1]; last[f.branch] = id; }
    return { id, parent, f };
  });
  const L = treeLayout(tree);
  const nodes = tree.map(({ id, f }) => ({ ...L.pos.get(id), id,
    names: f.entries.map((e) => cardName(e.name) + (e.dv ? ` ${t('stDV')}${e.dv}` : '')), cls: f.lobby ? 'lobby' : '' }));
  // the demon sits with the Control Node
  if (P.demon) { const cn = nodes.find((n) => n.names.some((x) => x.startsWith(cardName('Control Node')))); if (cn) cn.names.push(cardName(P.demon)); }
  return nodes;
}
// put the map above the roll list of the preview
const renderGenBook = renderGen;
renderGen = function (status) {
  renderGenBook(status);
  const P = gen.preview;
  const list = $('#genModal .gen-list');
  if (P && list) list.insertAdjacentHTML('beforebegin', netMapHTML(previewMapNodes(P), { cls: 'nm-gen' }));
};
