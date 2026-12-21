/* =========================================================
   NETRUN//GM — pictures on the player screen
   The GM keeps a selection of pictures (URL + title) and shows one
   on the player screen until hiding it. Like the ad break, it shows
   in the player window only. Stored in this browser.
   Runs on every page through gm-kit.js (GMK).
   ========================================================= */
'use strict';

(function () {
  const { esc, uid, t, toast } = GMK;
  const IS_PLAYER = GMK.player;
  const KEY = 'netrun-gm:images:v1';
  const blank = () => ({ list: [], shown: null });
  let S = load();

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && Array.isArray(s.list)) return Object.assign(blank(), s);
    } catch { /* fall through */ }
    return blank();
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(S));
    renderShow();
  }
  const imgOf = (id) => S.list.find((x) => x.id === id) || null;
  const nameOf = (im) => im.title || t('imgUntitled');
  /** http(s) links and pasted data:image URLs only. */
  function cleanUrl(u) {
    u = String(u || '').trim();
    if (/^data:image\//i.test(u)) return u;
    try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; }
  }

  /* ---------- player window ---------- */
  function renderShow() {
    let el = document.getElementById('imgShow');
    const im = imgOf(S.shown);
    if (!im) { el?.remove(); return; }
    if (el && el.dataset.id === im.id && el.dataset.url === im.url && el.dataset.title === (im.title || '')) return;
    if (!el) {
      el = document.createElement('div');
      el.id = 'imgShow';
      el.className = 'img-show';
      el.setAttribute('role', 'dialog');
      document.body.appendChild(el);
    }
    Object.assign(el.dataset, { id: im.id, url: im.url, title: im.title || '' });
    el.innerHTML = `<figure class="img-show-box">
        ${im.title ? `<header><span class="adbreak-tag">${esc(im.title)}</span></header>` : ''}
        <img src="${esc(im.url)}" alt="${esc(im.title || '')}" referrerpolicy="no-referrer">
      </figure>`;
  }

  /* ---------- GM: the selection ---------- */
  function modal() {
    let m = document.getElementById('imgModal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'imgModal';
    m.className = 'gen-modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.hidden = true;
    document.body.appendChild(m);
    m.addEventListener('click', onClick);
    m.addEventListener('input', onInput);
    m.addEventListener('change', (e) => { if (e.target.dataset.imf) setTimeout(render, 0); });
    m.addEventListener('submit', (e) => { e.preventDefault(); add(); });
    // pictures that do not load get marked
    m.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.closest('.img-card, .img-prev')?.classList.add('broken'); }, true);
    m.addEventListener('load', (e) => { if (e.target.tagName === 'IMG') e.target.closest('.img-card, .img-prev')?.classList.remove('broken'); }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) close(); });
    return m;
  }
  function open() { render(); setTimeout(() => document.getElementById('imgUrl')?.focus(), 0); }
  function close() { const m = document.getElementById('imgModal'); if (m) m.hidden = true; }

  function render() {
    const m = modal();
    m.hidden = false;
    const a = document.activeElement;
    const keep = a && m.contains(a) && a.dataset.imf ? `[data-imf="${a.dataset.imf}"][data-id="${a.dataset.id}"]` : a && m.contains(a) && a.id ? `#${a.id}` : null;
    const draft = { url: document.getElementById('imgUrl')?.value || '', title: document.getElementById('imgName')?.value || '' };
    const shown = imgOf(S.shown);
    const cards = S.list.map((im) => `<li class="img-card ${im.id === S.shown ? 'on' : ''}">
        <div class="img-thumb"><img src="${esc(im.url)}" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="img-broken">${esc(t('imgBroken'))}</span></div>
        <input data-imf="title" data-id="${im.id}" value="${esc(im.title || '')}" placeholder="${esc(t('imgNamePh'))}" aria-label="${esc(t('imgName'))}">
        <input data-imf="url" data-id="${im.id}" value="${esc(im.url.startsWith('data:') ? '' : im.url)}" placeholder="${esc(im.url.startsWith('data:') ? t('imgData') : t('imgUrlPh'))}" aria-label="${esc(t('imgUrl'))}" class="img-url">
        <div class="img-btns">
          <button class="btn ${im.id === S.shown ? 'btn-hot' : ''}" data-im="show" data-id="${im.id}">${esc(t(im.id === S.shown ? 'imgShown' : 'imgShow'))}</button>
          <button class="mini" data-im="up" data-id="${im.id}" title="${esc(t('ncUp'))}">↑</button>
          <button class="mini" data-im="del" data-id="${im.id}" title="${esc(t('imgDel'))}">✕</button>
        </div></li>`).join('');
    m.innerHTML = `<div class="gen-box img-box">
      <header><h2>${esc(t('imgTitle'))}</h2><button class="btn" data-im="close">✕</button></header>
      <p class="gen-p muted">${esc(t('imgIntro'))}</p>
      <form class="img-add" autocomplete="off">
        <div class="img-prev ${draft.url ? '' : 'empty'}"><img id="imgPrev" src="${esc(cleanUrl(draft.url))}" alt="" referrerpolicy="no-referrer"><span class="img-broken">${esc(t('imgBroken'))}</span></div>
        <div class="img-add-f">
          <input id="imgUrl" value="${esc(draft.url)}" placeholder="${esc(t('imgUrlPh'))}" aria-label="${esc(t('imgUrl'))}">
          <input id="imgName" value="${esc(draft.title)}" placeholder="${esc(t('imgNamePh'))}" aria-label="${esc(t('imgName'))}">
          <div><button class="btn btn-hot" type="submit">${esc(t('imgAdd'))}</button>
            <button class="btn" type="button" data-im="add-show">${esc(t('imgAddShow'))}</button></div>
        </div>
      </form>
      <ul class="img-list">${cards || `<li class="gen-p muted">${esc(t('imgNone'))}</li>`}</ul>
      <footer class="nc-foot">
        <span class="nc-onair">${shown
          ? `<i class="nc-live">◉</i> ${esc(t('imgOnAir', { name: nameOf(shown) }))} <button class="btn" data-im="hide">${esc(t('imgHide'))}</button>`
          : `<span class="muted">${esc(t('imgOffAir'))}</span>`}</span>
        <span class="muted">${esc(t(location.protocol === 'https:' ? 'imgMixed' : 'imgHint'))}</span>
      </footer>
    </div>`;
    if (keep) m.querySelector(keep)?.focus();
  }

  function add(show = false) {
    const url = cleanUrl(document.getElementById('imgUrl')?.value);
    if (!url) { toast(t('imgBad'), true); return; }
    const im = { id: uid(), url, title: document.getElementById('imgName').value.trim() };
    S.list.unshift(im);
    if (show) S.shown = im.id;
    document.getElementById('imgUrl').value = '';
    document.getElementById('imgName').value = '';
    save();
    render();
    if (show) toast(t('imgShowToast', { name: nameOf(im) }));
    document.getElementById('imgUrl')?.focus();
  }

  function onClick(e) {
    const m = document.getElementById('imgModal');
    if (e.target === m) return close();
    const b = e.target.closest('[data-im]');
    if (!b) return;
    const id = b.dataset.id, im = imgOf(id);
    switch (b.dataset.im) {
      case 'close': return close();
      case 'add-show': return add(true);
      case 'show':
        if (!im) return;
        S.shown = S.shown === id ? null : id;
        if (S.shown) toast(t('imgShowToast', { name: nameOf(im) }));
        break;
      case 'hide': S.shown = null; break;
      case 'up': {
        const i = S.list.indexOf(im);
        if (i > 0) [S.list[i - 1], S.list[i]] = [S.list[i], S.list[i - 1]];
        break;
      }
      case 'del':
        if (!im || !confirm(t('imgConfirmDel', { name: nameOf(im) }))) return;
        S.list = S.list.filter((x) => x !== im);
        if (S.shown === id) S.shown = null;
        break;
      default: return;
    }
    save();
    render();
  }
  function onInput(e) {
    const el = e.target;
    if (el.id === 'imgUrl') {
      // live preview of the link being typed
      const u = cleanUrl(el.value), box = el.closest('form').querySelector('.img-prev');
      box.classList.toggle('empty', !u);
      box.classList.remove('broken');
      box.querySelector('img').src = u || '';
      return;
    }
    const im = imgOf(el.dataset.id);
    if (!im) return;
    if (el.dataset.imf === 'title') im.title = el.value;
    else if (el.dataset.imf === 'url') {
      const u = cleanUrl(el.value);
      if (!u) return;
      im.url = u;
      const img = el.closest('.img-card').querySelector('.img-thumb img');
      el.closest('.img-card').classList.remove('broken');
      img.src = u;
    }
    save();
  }

  /* ---------- hooks ---------- */
  GMK.tool('img', open);
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    S = load();
    renderShow();
    if (!IS_PLAYER && !document.getElementById('imgModal')?.hidden) render();
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-lang]')) setTimeout(() => { if (!document.getElementById('imgModal')?.hidden) render(); }, 0);
  });

  renderShow();
  window.NetImages = { open, close };
})();
