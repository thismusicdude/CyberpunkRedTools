/* =========================================================
   NETRUN//GM — easter egg: ad breaks on the player screen
   Uses the in-world adverts of the German core rulebook, cut out
   locally (cg-faces.js) when the rulebook PDF is read here or in
   CHAR//GEN. The System menu offers "Show ad now" once adverts are
   there; the break runs in the player window (or, without one, in
   the GM's player-view preview).
   ========================================================= */
'use strict';

(function () {
  const VERSION = 1;
  const SECONDS = 6, SKIP_AFTER = 3;
  let list = null, last = -1, open = null, acked = false;
  const chan = 'BroadcastChannel' in window ? new BroadcastChannel('netrun-ads') : null;

  /* ---------- storage: shared with CHAR//GEN (IndexedDB "netrun-cg") ---------- */
  function db() {
    return new Promise((ok, no) => {
      const r = indexedDB.open('netrun-cg', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  }
  async function kv(mode, fn) {
    const d = await db();
    return new Promise((ok, no) => {
      const tx = d.transaction('kv', mode);
      const q = fn(tx.objectStore('kv'));
      tx.oncomplete = () => ok(q?.result);
      tx.onerror = () => no(tx.error);
    });
  }
  async function load() {
    if (list) return list;
    try { const r = await kv('readonly', (s) => s.get('ads')); list = r && r.v === VERSION ? r.list : []; } catch { list = []; }
    return list;
  }

  /** After the rulebook PDF was read: cut the adverts (German core rulebook only). */
  async function fromDoc(doc) {
    if (!window.CgFaces) return;
    const got = await CgFaces.ads(doc);
    if (!got.length) return;
    list = got;
    await kv('readwrite', (s) => s.put({ v: VERSION, list: got }, 'ads')).catch(() => {});
    menu();
  }
  async function clear() {
    list = [];
    await kv('readwrite', (s) => s.delete('ads')).catch(() => {});
    menu();
  }

  /* ---------- System menu entry (only with adverts) ---------- */
  function menu() {
    const pop = document.getElementById('sysMenu');
    if (!pop) return;
    let b = document.getElementById('adsToggle');
    if (!list?.length) { b?.remove(); return; }
    if (!b) {
      b = document.createElement('button');
      b.id = 'adsToggle';
      b.dataset.act = 'ads-now';
      pop.insertBefore(b, pop.querySelector('hr'));
    }
    b.dataset.i18n = 'mAdsNow';
    b.textContent = t(b.dataset.i18n);
  }

  /* ---------- the break ---------- */
  function close() {
    if (!open) return;
    clearInterval(open.timer);
    open.el.remove();
    open = null;
  }
  function show(i) {
    if (!list?.length || open) return;
    if (i == null || !list[i]) {
      i = Math.floor(Math.random() * list.length);
      if (list.length > 1 && i === last) i = (i + 1) % list.length;
    }
    last = i;
    const ad = list[i];
    const el = document.createElement('div');
    el.className = 'adbreak';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', t('adTag'));
    el.innerHTML = `<div class="adbreak-box">
      <header><span class="adbreak-tag">${esc(t('adTag'))}</span><span class="adbreak-t"></span>
        <button class="btn" data-ad="skip" disabled>${esc(t('adSkip'))}</button></header>
      <img src="${ad.src}" alt="" style="aspect-ratio:${ad.w} / ${ad.h}">
      <footer>${esc(t('adFoot'))}</footer></div>`;
    document.body.appendChild(el);
    let left = SECONDS;
    const tick = () => {
      el.querySelector('.adbreak-t').textContent = t('adBack', { n: left });
      if (SECONDS - left >= SKIP_AFTER) el.querySelector('[data-ad="skip"]').disabled = false;
      if (left-- <= 0) close();
    };
    open = { el, timer: setInterval(tick, 1000) };
    tick();
    el.addEventListener('click', (e) => { if (e.target.closest('[data-ad="skip"]:not([disabled])')) close(); });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open && !open.el.querySelector('[data-ad="skip"]').disabled) close();
  });

  /** Pick an advert and show it on the player screen. */
  function now() {
    if (!list?.length) return;
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === last) i = (i + 1) % list.length;
    last = i;
    acked = false;
    chan?.postMessage({ ad: i });
    // no player window answered: show it here (player-view preview)
    setTimeout(() => {
      if (acked) return toast(t('adsSent'));
      toast(t('adsNoPlayer'));
      show(i);
    }, 450);
  }

  /* ---------- hooks ---------- */
  A['ads-now'] = () => { $('#sysMenu').hidden = true; now(); };
  const eject = A['gen-eject'];
  if (eject) {
    A['gen-eject'] = (...a) => {
      const had = typeof archTables !== 'undefined' && archTables;
      const r = eject(...a);
      if (had && !archTables) clear();
      return r;
    };
  }
  if (chan) {
    chan.onmessage = async (e) => {
      if (IS_PLAYER && e.data?.ad != null) {
        chan.postMessage({ ack: 1 });
        await load();
        show(e.data.ad);
      } else if (!IS_PLAYER && e.data?.ack) acked = true;
    };
  }

  load().then(menu);
  window.NetAds = { fromDoc, show, close, clear, now };
})();
