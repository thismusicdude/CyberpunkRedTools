/* =========================================================
   NETRUN//GM — chats on the player screen
   The GM keeps chats with senders (name, handle, picture) and
   messages: planned ones are sent with one click, live ones are
   typed in place. Only the GM decides which chat the phone on the
   player screen shows (player window, or the GM's player-view
   preview), or hides it. With chat-server.py running, phones in the
   same network follow chats by their four-digit codes (chat.html);
   where the GM allows it, players write back under a name they pick.
   Runs on every page through gm-kit.js (GMK); on NETRUN it also
   names crew replies after the Netrunner.
   ========================================================= */
'use strict';

(function () {
  const { esc, uid, t, toast } = GMK;
  const IS_PLAYER = GMK.player;
  const KEY = 'netrun-gm:chat:v1';
  const CREW = 'crew';
  const COLORS = ['#ff2a3d', '#19f0ff', '#f4e900', '#3dff9a', '#ff7ad9', '#ff9a3d', '#9a8cff', '#d9dde6'];
  const chan = 'BroadcastChannel' in window ? new BroadcastChannel('netrun-chat') : null;

  const blank = () => ({ contacts: [], chats: [], active: null, qr: null }); // qr: { ch: chat id or '', base: phone address }
  let C = load();
  let faces = new Map(); // face id → picture (cut from the rulebook in CHAR//GEN)
  const E = { chat: null, from: null, av: null, pinged: 0 }; // GM editor
  const P = { init: false, known: new Set(), hold: new Set(), queue: [], busy: false, typing: null, live: null }; // phone
  let SRV = null; // { url } once chat-server.py answers
  let BASE = '';   // its address; '' when this page is served by it
  const SRV_KEY = 'netrun-gm:chatsrv';

  function load() {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (c && Array.isArray(c.chats) && Array.isArray(c.contacts)) {
        const r = Object.assign(blank(), c);
        if (c.phone === false) r.active = null; // older "phone off" switch
        delete r.phone; delete r.focus;
        codes(r);
        return r;
      }
    } catch { /* fall through */ }
    return blank();
  }
  /** Every chat gets a four-digit code; phones open a chat with it. */
  function newCode(store = C) {
    const used = new Set(store.chats.map((c) => c.code));
    let k;
    do k = String(Math.floor(Math.random() * 10000)).padStart(4, '0'); while (used.has(k));
    return k;
  }
  function codes(store) {
    store.chats.forEach((c) => { delete c.mobile; if (!/^\d{4}$/.test(c.code || '')) c.code = newCode(store); });
    return store;
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(C));
    sync();
    push();
  }

  /* ---------- pictures: the faces CHAR//GEN cut from the rulebook ---------- */
  function loadFaces() {
    return new Promise((ok) => {
      try {
        const r = indexedDB.open('netrun-cg', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onerror = () => ok();
        r.onsuccess = () => {
          try {
            const q = r.result.transaction('kv').objectStore('kv').get('faces');
            q.onsuccess = () => {
              const list = q.result?.v === 1 ? q.result.list : [];
              faces = new Map(list.map((f) => [f.id, f]));
              ok();
            };
            q.onerror = () => ok();
          } catch { ok(); }
        };
      } catch { ok(); }
    });
  }

  /* ---------- lookups ---------- */
  const chatOf = (id) => C.chats.find((c) => c.id === id) || null;
  // NETRUN's Netrunner name (app.js keeps it in `state`); other pages have no such name
  const crewName = () => (typeof state !== 'undefined' && state && typeof state.runner === 'string' && state.runner) || t('ncCrew');
  const pic = (c) => c.src || (c.face && faces.get(c.face)?.src) || '';
  const V = ChatView.make({ C: () => C, pic, crew: crewName, t });
  const { contactOf, nameOf, mainOf, titleOf, av } = V;
  const hhmm = ChatView.hhmm;
  const lastSent = (ch) => ch.msgs.reduce((i, m, j) => (m.sent ? j : i), -1);
  function move(ch, m, to) {
    ch.msgs.splice(ch.msgs.indexOf(m), 1);
    ch.msgs.splice(to(), 0, m);
  }

  /* =========================================================
     PHONE (player screen)
     ========================================================= */
  /** Notice newly sent messages and let them arrive one by one, with "… is typing". */
  function sync() {
    const sent = [];
    C.chats.forEach((ch) => ch.msgs.forEach((m) => { if (m.sent) sent.push([ch, m]); }));
    const ids = new Set(sent.map(([, m]) => m.id));
    [...P.known].forEach((id) => { if (!ids.has(id)) { P.known.delete(id); P.hold.delete(id); } });
    P.queue = P.queue.filter((q) => ids.has(q.id));
    const fresh = P.init ? sent.filter(([, m]) => !P.known.has(m.id)).sort((a, b) => a[1].sent - b[1].sent) : [];
    sent.forEach(([, m]) => P.known.add(m.id));
    P.init = true;
    fresh.forEach(([ch, m]) => {
      P.hold.add(m.id);
      P.queue.push({ ch: ch.id, id: m.id, from: m.from, len: m.text.length });
    });
    renderPhone();
    renderQR();
    pump();
  }
  function pump() {
    if (P.busy || !P.queue.length) return;
    const q = P.queue.shift();
    P.busy = true;
    const typedLive = P.live && P.live.ch === q.ch && Date.now() - P.live.at < 5000;
    const wait = q.ch !== C.active || q.from === CREW || contactOf(q.from)?.player || typedLive ? 120 : Math.min(2200, 550 + q.len * 22);
    P.live = null;
    P.typing = q.from === CREW || contactOf(q.from)?.player ? null : { ch: q.ch, from: q.from };
    renderPhone();
    setTimeout(() => {
      P.hold.delete(q.id);
      P.typing = null;
      P.busy = false;
      if (q.ch === C.active) blip();
      renderPhone();
      pump();
    }, wait);
  }
  /** A short two-tone ping in the player window. */
  let actx = null;
  function blip() {
    if (!IS_PLAYER) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      [880, 1320].forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        const t0 = actx.currentTime + i * 0.09;
        o.type = 'square'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
        o.connect(g).connect(actx.destination);
        o.start(t0); o.stop(t0 + 0.09);
      });
    } catch { /* no sound */ }
  }

  /** The phone shows the one chat the GM put on the player screen; players cannot switch. */
  function renderPhone() {
    let el = document.getElementById('ncPhone');
    const ch = chatOf(C.active);
    const typing = P.typing || (P.live && Date.now() - P.live.at < 3500 ? P.live : null);
    const typingHere = typing && ch && typing.ch === ch.id ? typing : null;
    if (!ch || (!V.shown(ch, P.hold).length && !typingHere)) { el?.remove(); return; }
    if (!el) {
      el = document.createElement('aside');
      el.id = 'ncPhone';
      el.className = 'nc-phone';
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.style.setProperty('--nc', ch.color || COLORS[0]);
    el.innerHTML = `<header><span class="nc-ph-t"><span class="nc-dot"></span>${esc(t('ncPhone'))}</span></header>${V.thread(ch, { hold: P.hold, typing: typingHere })}`;
    const ol = el.querySelector('.nc-msgs');
    if (ol) ol.scrollTop = ol.scrollHeight;
    if (P.live) setTimeout(renderPhone, 3600);
  }

  /** QR code on the player screen: the phone address, with a chat's code if the GM chose one. */
  const qrLink = () => {
    if (!C.qr?.base) return '';
    const ch = C.qr.ch && chatOf(C.qr.ch);
    if (C.qr.ch && !ch) return '';
    return ch ? `${C.qr.base}?c=${ch.code}` : C.qr.base;
  };
  function renderQR() {
    let el = document.getElementById('ncQR');
    const link = qrLink();
    if (!link || !window.QR) { el?.remove(); return; }
    const ch = C.qr.ch && chatOf(C.qr.ch);
    if (el && el.dataset.link === link && el.dataset.lang === GMK.lang()) return;
    if (!el) {
      el = document.createElement('aside');
      el.id = 'ncQR';
      el.className = 'nc-qr';
      document.body.appendChild(el);
    }
    el.dataset.link = link;
    el.dataset.lang = GMK.lang();
    el.style.setProperty('--nc', ch?.color || COLORS[1]);
    let code = '';
    try { code = QR.svg(link); } catch { el.remove(); return; }
    el.innerHTML = `<header><span class="nc-dot"></span>${esc(t(ch ? 'ncQrChat' : 'ncQrAll'))}</header>
      <div class="nc-qr-img">${code}</div>
      ${ch ? `<b class="nc-qr-name">${esc(titleOf(ch, true))}</b><span class="nc-qr-code">${esc(ch.code)}</span>` : `<p>${esc(t('ncQrAllHint'))}</p>`}
      <small>${esc(link)}</small>`;
  }

  /* ---------- phones in the same network (chat-server.py) ---------- */
  /** What the server may hand out: sent messages only; it gives each phone just the chat of its code. */
  function pub() {
    const chats = C.chats.map((ch) => ({
      id: ch.id, code: ch.code, title: titleOf(ch, true), color: ch.color || COLORS[0], write: !!ch.write,
      msgs: ch.msgs.filter((m) => m.sent).map(({ id, from, text, sent }) => ({ id, from, text, sent })),
    }));
    const used = new Set(chats.flatMap((ch) => ch.msgs.map((m) => m.from)));
    const contacts = C.contacts.filter((c) => used.has(c.id)).map((c) => ({ id: c.id, name: c.name, handle: c.handle || '', color: c.color, src: pic(c), player: !!c.player }));
    const live = P.live && chats.some((ch) => ch.id === P.live.ch) ? P.live : null;
    return { chats, contacts, crew: crewName(), typing: live };
  }
  let pushT = 0;
  function push() {
    if (!SRV || IS_PLAYER) return;
    clearTimeout(pushT);
    pushT = setTimeout(() => {
      fetch(`${BASE}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pub()) })
        .catch(() => { SRV = null; if (!document.getElementById('chatModal')?.hidden) renderEd(); });
    }, 150);
  }
  /* ---------- what players write on their phones ---------- */
  let inboxSeq = -1, inboxRun = 0;
  async function inbox() {
    const me = ++inboxRun;
    inboxSeq = -1;
    while (SRV && me === inboxRun) {
      try {
        const r = await fetch(`${BASE}/api/inbox?since=${inboxSeq}`, { cache: 'no-store' });
        if (me !== inboxRun) return;
        if (r.status === 200) { const j = await r.json(); inboxSeq = j.seq; adopt(j.items || []); }
        else if (r.status !== 204) throw new Error(r.status);
      } catch { await new Promise((ok) => setTimeout(ok, 2500)); }
    }
  }
  /** Take players' messages into their chats, each sender once as a phone sender. */
  function adopt(items) {
    C = load(); // another open page may have taken some over already
    const have = new Set(C.chats.flatMap((c) => c.msgs.map((m) => m.id)));
    let n = 0, last = null;
    for (const it of items) {
      const ch = chatOf(it.ch);
      if (!ch || have.has(it.id) || !it.text) continue;
      let c = C.contacts.find((x) => x.player && x.name === it.name);
      if (!c) { c = { id: uid(), name: it.name, handle: '', color: COLORS[1], player: true }; C.contacts.push(c); }
      ch.msgs.splice(lastSent(ch) + 1, 0, { id: it.id, from: c.id, text: it.text, sent: Date.now() });
      have.add(it.id);
      n++; last = { name: it.name, chat: titleOf(ch) };
    }
    if (!n) return;
    save();
    if (!document.getElementById('chatModal')?.hidden) renderEd();
    toast(t('ncFromPhone', { name: last.name, chat: last.chat }));
  }

  /** "localhost:8000" → "http://localhost:8000" */
  const normAddr = (a) => { a = String(a || '').trim().replace(/\/+$/, ''); return a && !/^https?:\/\//i.test(a) ? `http://${a}` : a; };
  async function tryServer(base) {
    const r = await fetch(`${base}/api/info`, { cache: 'no-store', signal: AbortSignal.timeout?.(2500) });
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    if (!d?.url) throw new Error('no chat-server');
    return d;
  }
  /** The page's own server first (opened from chat-server.py), then the address the GM entered. */
  async function findServer(addr) {
    if (IS_PLAYER) return false;
    const list = addr != null ? [normAddr(addr)]
      : [...(/^https?:$/.test(location.protocol) && !location.hostname.endsWith('github.io') ? [''] : []), ...(localStorage.getItem(SRV_KEY) ? [normAddr(localStorage.getItem(SRV_KEY))] : [])];
    for (const base of list) {
      try {
        SRV = await tryServer(base);
        BASE = base;
        if (base) localStorage.setItem(SRV_KEY, base.replace(/^http:\/\//, ''));
        push();
        inbox();
        if (!document.getElementById('chatModal')?.hidden) renderEd();
        return true;
      } catch { /* next */ }
    }
    return false;
  }
  async function connect() {
    const inp = document.getElementById('ncSrv');
    const addr = inp?.value.trim() || 'localhost:8000';
    if (await findServer(addr)) return toast(t('ncSrvOk'));
    const host = (() => { try { return new URL(normAddr(addr)).hostname; } catch { return ''; } })();
    const https = location.protocol === 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(host);
    toast(t(https ? 'ncSrvHttps' : 'ncSrvFail', { addr }), true);
  }

  /* =========================================================
     EDITOR (GM)
     ========================================================= */
  function modal() {
    let m = document.getElementById('chatModal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'chatModal';
    m.className = 'gen-modal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.hidden = true;
    document.body.appendChild(m);
    m.addEventListener('click', onClick);
    m.addEventListener('input', onInput);
    m.addEventListener('change', onChange);
    m.addEventListener('keydown', (e) => {
      if (e.target.id === 'ncLive' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); liveSend(); }
      if (e.target.id === 'ncSrv' && e.key === 'Enter') { e.preventDefault(); connect(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || m.hidden) return;
      if (E.av) { E.av = null; renderEd(); } else close();
    });
    return m;
  }
  function open() {
    if (!chatOf(E.chat)) E.chat = C.active && chatOf(C.active) ? C.active : C.chats[0]?.id || null;
    renderEd();
    setTimeout(() => document.getElementById('ncLive')?.focus(), 0);
  }
  function close() { const m = document.getElementById('chatModal'); if (m) m.hidden = true; E.av = null; }

  const senderOpts = (sel) => C.contacts.map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name || t('ncUnknown'))}${c.handle ? ` (${esc(c.handle)})` : ''}</option>`).join('')
    + `<option value="${CREW}" ${sel === CREW ? 'selected' : ''}>${esc(t('ncCrewOpt', { name: crewName() }))}</option>`;

  function avPop(c) {
    const fl = [...faces.values()];
    return `<div class="nc-avpop">
      <div class="nc-colors">${COLORS.map((col) => `<button data-nc="av-color" data-id="${c.id}" data-v="${col}" style="--c:${col}" class="${!c.face && c.color === col ? 'on' : ''}" title="${esc(t('ncInitials'))}"></button>`).join('')}</div>
      ${fl.length ? `<div class="nc-faces">${fl.map((f) => `<button data-nc="av-face" data-id="${c.id}" data-v="${esc(f.id)}" class="${c.face === f.id ? 'on' : ''}" title="${esc(f.label || '')}"><img src="${f.src}" alt="" loading="lazy"></button>`).join('')}</div>`
        : `<p class="gen-p muted">${esc(t('ncNoFaces'))}</p>`}
    </div>`;
  }

  function renderEd() {
    const m = modal();
    m.hidden = false;
    // keep focus and scroll across the redraw
    const a = document.activeElement;
    const keep = a && m.contains(a) ? (a.id ? `#${a.id}` : a.dataset.ncf ? `[data-ncf="${a.dataset.ncf}"][data-id="${a.dataset.id}"]` : null) : null;
    const caret = keep && 'selectionStart' in a ? [a.selectionStart, a.selectionEnd] : null;
    const scroll = m.querySelector('.nc-ed')?.scrollTop;
    const draft = document.getElementById('ncLive')?.value || '';

    const ch = chatOf(E.chat);
    const chats = C.chats.length ? C.chats.map((c) => {
      const s = c.msgs.filter((x) => x.sent).length, p = c.msgs.length - s;
      return `<li><button class="de-item nc-item ${c.id === E.chat ? 'on' : ''}" data-nc="pick" data-id="${c.id}" style="--nc:${c.color || COLORS[0]}">
        ${av(mainOf(c) ?? CREW, 'sm')}<span><b>${esc(titleOf(c))}</b><small>${esc(t('ncCount', { s, p }))}</small></span>
        ${c.id === C.active ? `<i class="nc-live" title="${esc(t('ncShown'))}">◉</i>` : ''}</button></li>`;
    }).join('') : `<li class="gen-p muted">${esc(t('ncNoChats'))}</li>`;
    const contacts = C.contacts.map((c) => `<li class="nc-contact">
        <button class="nc-avbtn" data-nc="av" data-id="${c.id}" title="${esc(t('ncAvatar'))}">${av(c.id)}</button>
        <input data-ncf="cname" data-id="${c.id}" value="${esc(c.name)}" placeholder="${esc(t('ncName'))}" aria-label="${esc(t('ncName'))}">
        <input data-ncf="chandle" data-id="${c.id}" value="${esc(c.handle || '')}" placeholder="${esc(t('ncHandlePh'))}" aria-label="${esc(t('ncHandle'))}">
        <button class="mini" data-nc="del-contact" data-id="${c.id}" title="${esc(t('ncDel'))}">✕</button>
        ${c.player ? `<span class="nc-tag" title="${esc(t('ncPlayerT'))}">${esc(t('ncPlayer'))}</span>` : ''}
        ${E.av === c.id ? avPop(c) : ''}</li>`).join('');

    let main = `<p class="gen-p muted nc-pick">${esc(t(C.chats.length ? 'ncPick' : 'ncIntro'))}</p>`;
    if (ch) {
      if (!E.from || (E.from !== CREW && !contactOf(E.from))) E.from = mainOf(ch) ?? C.contacts[0]?.id ?? CREW;
      const ls = lastSent(ch);
      const rows = ch.msgs.map((x, i) => {
        const div = !x.sent && i === ls + 1 && ls >= 0 ? `<li class="nc-div"><span>${esc(t('ncPlannedDiv'))}</span></li>` : '';
        const btns = x.sent
          ? `<button class="mini" data-nc="unsend" data-id="${x.id}" title="${esc(t('ncUnsendT'))}">↶</button>`
          : `<button class="mini nc-go" data-nc="send" data-id="${x.id}" title="${esc(t('ncSendT'))}">▶ ${esc(t('ncSend'))}</button>
             <button class="mini" data-nc="up" data-id="${x.id}" title="${esc(t('ncUp'))}" ${i === ls + 1 ? 'disabled' : ''}>↑</button>
             <button class="mini" data-nc="down" data-id="${x.id}" title="${esc(t('ncDown'))}" ${i === ch.msgs.length - 1 ? 'disabled' : ''}>↓</button>`;
        return `${div}<li class="nc-m ${x.sent ? 'sent' : 'plan'} ${x.from === CREW ? 'crew' : ''}">
          ${av(x.from, 'sm')}
          <div class="nc-m-body">
            <div class="nc-m-top"><select data-ncf="mfrom" data-id="${x.id}" aria-label="${esc(t('ncFrom'))}">${senderOpts(x.from)}</select>
              <span class="nc-st">${esc(x.sent ? t('ncSent', { t: hhmm(x.sent) }) : t('ncPlanned'))}</span>
              <span class="nc-btns">${btns}<button class="mini" data-nc="del" data-id="${x.id}" title="${esc(t('ncDel'))}">✕</button></span></div>
            <textarea data-ncf="mtext" data-id="${x.id}" rows="1">${esc(x.text)}</textarea>
          </div></li>`;
      }).join('');
      main = `<div class="nc-chathead">
          <input data-ncf="title" data-id="${ch.id}" value="${esc(ch.title || '')}" placeholder="${esc(t('ncTitlePh', { name: mainOf(ch) ? nameOf(mainOf(ch)) : t('ncChatUnnamed') }))}" aria-label="${esc(t('ncChatTitle'))}">
          <span class="nc-colors nc-chatcol" title="${esc(t('ncColor'))}">${COLORS.map((col) => `<button data-nc="chat-color" data-v="${col}" style="--c:${col}" class="${(ch.color || COLORS[0]) === col ? 'on' : ''}" aria-label="${esc(t('ncColor'))} ${col}"></button>`).join('')}</span>
          <span class="nc-code" title="${esc(t('ncCodeT'))}">${esc(t('ncCode'))} <b>${esc(ch.code)}</b>
            <button class="mini" data-nc="new-code" title="${esc(t('ncNewCodeT'))}">↻</button>
            ${SRV ? `<label class="toggle nc-write" title="${esc(t('ncWriteT'))}"><input type="checkbox" data-ncf="write" ${ch.write ? 'checked' : ''}><span>${esc(t('ncWrite'))}</span></label>` : ''}
            ${SRV ? `<button class="mini" data-nc="copy-link" title="${esc(t('ncCopyLinkT'))}">⧉</button>
              <button class="mini ${C.qr?.ch === ch.id ? 'on' : ''}" data-nc="qr-chat" title="${esc(t('ncQrChatT'))}">QR</button>` : ''}</span>
          <button class="btn ${ch.id === C.active ? 'on' : ''}" data-nc="show" title="${esc(t(ch.id === C.active ? 'ncHideT' : 'ncShowT'))}">${esc(t(ch.id === C.active ? 'ncShown' : 'ncShow'))}</button>
          <button class="link danger" data-nc="del-chat">${esc(t('ncDelChat'))}</button>
        </div>
        <ol class="nc-ed">${rows || `<li class="gen-p muted">${esc(t('ncEmpty'))}</li>`}</ol>
        <div class="nc-compose">
          <div class="nc-compose-from">${av(E.from, 'sm')}<select id="ncFrom" aria-label="${esc(t('ncFrom'))}">${senderOpts(E.from)}</select></div>
          <textarea id="ncLive" rows="2" placeholder="${esc(t('ncLivePh'))}">${esc(draft)}</textarea>
          <div class="nc-compose-btns">
            <button class="btn btn-hot" data-nc="live" title="${esc(t('ncLiveT'))}">${esc(t('ncLiveSend'))}</button>
            <button class="btn" data-nc="plan" title="${esc(t('ncPlanT'))}">${esc(t('ncPlan'))}</button>
          </div>
        </div>`;
    }

    m.innerHTML = `<div class="gen-box nc-box">
      <header><h2>${esc(t('ncTitle'))}</h2><button class="btn" data-nc="close">✕</button></header>
      <div class="nc-grid">
        <aside class="nc-side">
          <div class="nc-h"><h4>${esc(t('ncChats'))}</h4><button class="mini" data-nc="new-chat">${esc(t('ncNewChat'))}</button></div>
          <ul class="nc-list">${chats}</ul>
          <div class="nc-h"><h4>${esc(t('ncContacts'))}</h4><button class="mini" data-nc="new-contact">${esc(t('ncNewContact'))}</button></div>
          <ul class="nc-contacts">${contacts || `<li class="gen-p muted">${esc(t('ncNoContacts'))}</li>`}</ul>
        </aside>
        <section class="nc-main" style="--nc:${ch?.color || COLORS[0]}">${main}</section>
      </div>
      <footer class="nc-foot">
        <span class="nc-onair">${C.active && chatOf(C.active)
          ? `<i class="nc-live">◉</i> ${esc(t('ncOnAir', { name: titleOf(chatOf(C.active)) }))} <button class="btn" data-nc="hide-all">${esc(t('ncHideAll'))}</button>`
          : `<span class="muted">${esc(t('ncOffAir'))}</span>`}
          ${C.qr ? `<span class="nc-qr-on">▣ ${esc(t('ncQrOn'))} <button class="link" data-nc="qr-off">${esc(t('ncQrOff'))}</button></span>` : ''}</span>
        <span class="nc-srv">${SRV
          ? `${esc(t('ncSrvOn'))} <button class="link nc-url" data-nc="copy-url" title="${esc(t('ncCopyT'))}">${esc(SRV.url)}</button>
             <button class="mini ${C.qr && !C.qr.ch ? 'on' : ''}" data-nc="qr-all" title="${esc(t('ncQrAllT'))}">QR</button>
             ${BASE ? `<button class="link" data-nc="srv-off">${esc(t('ncSrvDisconnect'))}</button>` : ''}`
          : `<span class="muted" title="${esc(t('ncSrvHint'))}">${esc(t('ncSrvOff'))}</span>
             <input id="ncSrv" class="nc-srv-in" value="${esc(localStorage.getItem(SRV_KEY) || 'localhost:8000')}" spellcheck="false" aria-label="${esc(t('ncSrvOff'))}" title="${esc(t('ncSrvHint'))}">
             <button class="btn" data-nc="srv-connect">${esc(t('ncSrvConnect'))}</button>`}</span>
        <span class="nc-foot-r">
          <button class="link" data-nc="export">${esc(t('ncExport'))}</button>
          <button class="link" data-nc="import">${esc(t('ncImport'))}</button>
        </span>
      </footer>
    </div>`;

    m.querySelectorAll('.nc-ed textarea').forEach(fit);
    const ed = m.querySelector('.nc-ed');
    if (ed && scroll != null) ed.scrollTop = scroll;
    if (keep) {
      const el = m.querySelector(keep);
      if (el) { el.focus(); if (caret) try { el.setSelectionRange(...caret); } catch { /* select */ } }
    }
  }
  function fit(ta) { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 2 + 'px'; }
  const toBottom = () => { const ed = document.querySelector('#chatModal .nc-ed'); if (ed) ed.scrollTop = ed.scrollHeight; };

  function liveSend() {
    const ch = chatOf(E.chat), ta = document.getElementById('ncLive');
    const text = ta?.value.trim();
    if (!ch || !text) return;
    ch.msgs.splice(lastSent(ch) + 1, 0, { id: uid(), from: E.from, text, sent: Date.now() });
    ta.value = '';
    save();
    renderEd();
    toBottom();
    document.getElementById('ncLive')?.focus();
  }

  function onClick(e) {
    const m = document.getElementById('chatModal');
    if (e.target === m) return close();
    if (E.av && !e.target.closest('.nc-avpop, [data-nc="av"]')) { E.av = null; renderEd(); }
    const b = e.target.closest('[data-nc]');
    if (!b) return;
    const k = b.dataset.nc, id = b.dataset.id, ch = chatOf(E.chat);
    const msg = ch && ch.msgs.find((x) => x.id === id);
    switch (k) {
      case 'close': return close();
      case 'pick': E.chat = id; E.from = null; break;
      case 'new-chat': {
        if (!C.contacts.length) C.contacts.push({ id: uid(), name: t('ncUnknown'), handle: '', color: COLORS[0] });
        const c = { id: uid(), title: '', msgs: [], code: newCode() };
        C.chats.push(c);
        if (!chatOf(C.active)) C.active = c.id;
        E.chat = c.id; E.from = C.contacts[0].id;
        break;
      }
      case 'del-chat':
        if (!ch || !confirm(t('ncConfirmDel', { name: titleOf(ch) }))) return;
        C.chats = C.chats.filter((c) => c !== ch);
        if (C.active === ch.id) C.active = null;
        E.chat = C.chats[0]?.id || null;
        break;
      case 'chat-color': if (ch) ch.color = b.dataset.v; break;
      case 'show':
        if (!ch) return;
        C.active = C.active === ch.id ? null : ch.id;
        toast(t(C.active ? 'ncShownToast' : 'ncHiddenToast', { name: titleOf(ch) }));
        break;
      case 'qr-chat':
        if (!ch || !SRV) return;
        C.qr = C.qr?.ch === ch.id ? null : { ch: ch.id, base: SRV.url };
        break;
      case 'qr-all':
        if (!SRV) return;
        C.qr = C.qr && !C.qr.ch ? null : { ch: '', base: SRV.url };
        break;
      case 'qr-off': C.qr = null; break;
      case 'hide-all':
        C.active = null;
        C.qr = null;
        toast(t('ncHiddenAll'));
        break;
      case 'new-code':
        if (!ch || !confirm(t('ncNewCodeQ'))) return;
        ch.code = newCode();
        toast(t('ncNewCodeDone', { code: ch.code }));
        break;
      case 'copy-link':
        if (!ch || !SRV) return;
        navigator.clipboard?.writeText(`${SRV.url}?c=${ch.code}`).then(() => toast(t('ncCopied')), () => {});
        return;
      case 'srv-connect': connect(); return;
      case 'srv-off':
        SRV = null; BASE = ''; inboxRun++;
        localStorage.removeItem(SRV_KEY);
        break;
      case 'copy-url':
        navigator.clipboard?.writeText(SRV?.url || '').then(() => toast(t('ncCopied')), () => {});
        return;
      case 'new-contact':
        C.contacts.push({ id: uid(), name: '', handle: '', color: COLORS[C.contacts.length % COLORS.length] });
        save(); renderEd();
        document.querySelector('#chatModal .nc-contacts li:last-child input')?.focus();
        return;
      case 'del-contact': {
        const c = contactOf(id);
        const used = C.chats.some((x) => x.msgs.some((y) => y.from === id));
        if (!c || (used && !confirm(t('ncConfirmDelC', { name: c.name || t('ncUnknown') })))) return;
        C.contacts = C.contacts.filter((x) => x !== c);
        break;
      }
      case 'av': E.av = E.av === id ? null : id; return renderEd();
      case 'av-color': { const c = contactOf(id); if (c) { c.color = b.dataset.v; delete c.face; } E.av = null; break; }
      case 'av-face': { const c = contactOf(id); if (c) c.face = b.dataset.v; E.av = null; break; }
      case 'send':
        if (!msg || !msg.text.trim()) return toast(t('ncEmptyMsg'), true);
        msg.sent = Date.now();
        move(ch, msg, () => lastSent(ch) + 1);
        break;
      case 'unsend':
        if (!msg) return;
        msg.sent = null;
        move(ch, msg, () => lastSent(ch) + 1);
        break;
      case 'up': case 'down': {
        if (!msg) return;
        const i = ch.msgs.indexOf(msg), j = i + (k === 'up' ? -1 : 1);
        if (j < 0 || j >= ch.msgs.length || ch.msgs[j].sent) return;
        [ch.msgs[i], ch.msgs[j]] = [ch.msgs[j], ch.msgs[i]];
        break;
      }
      case 'del':
        if (!msg) return;
        ch.msgs.splice(ch.msgs.indexOf(msg), 1);
        break;
      case 'live': return liveSend();
      case 'plan': {
        const ta = document.getElementById('ncLive');
        const text = ta?.value.trim();
        if (!ch || !text) return toast(t('ncEmptyMsg'), true);
        ch.msgs.push({ id: uid(), from: E.from, text, sent: null });
        ta.value = '';
        save(); renderEd(); toBottom();
        document.getElementById('ncLive')?.focus();
        return;
      }
      case 'export': return exportChats();
      case 'import': return importChats();
      default: return;
    }
    save();
    renderEd();
  }

  let pingT = 0;
  function onInput(e) {
    const el = e.target, f = el.dataset.ncf, id = el.dataset.id;
    if (el.id === 'ncLive') {
      // "… is typing" on the player screen while the GM types live
      if (E.from !== CREW && el.value.trim() && Date.now() - pingT > 1200) {
        pingT = Date.now();
        const ping = { typing: E.chat, from: E.from, at: Date.now() };
        chan?.postMessage(ping);
        onPing(ping);
      }
      return;
    }
    const ch = chatOf(E.chat);
    if (f === 'title' && ch) ch.title = el.value;
    else if (f === 'cname' && contactOf(id)) contactOf(id).name = el.value;
    else if (f === 'chandle' && contactOf(id)) contactOf(id).handle = el.value;
    else if (f === 'mtext' && ch) { const x = ch.msgs.find((y) => y.id === id); if (x) x.text = el.value; fit(el); }
    else return;
    save();
  }
  function onChange(e) {
    const el = e.target, f = el.dataset.ncf;
    if (el.id === 'ncFrom') { E.from = el.value; return renderEd(); }
    if (f === 'mfrom') {
      const x = chatOf(E.chat)?.msgs.find((y) => y.id === el.dataset.id);
      if (x) { x.from = el.value; save(); renderEd(); }
      return;
    }
    // names and titles show in the lists and sender menus: redraw once the field is left
    if (f === 'write') { const ch = chatOf(E.chat); if (ch) { ch.write = el.checked; save(); toast(t(ch.write ? 'ncWriteOn' : 'ncWriteOff')); } return; }
    if (f === 'title' || f === 'cname' || f === 'chandle') setTimeout(renderEd, 0);
  }

  function exportChats() {
    const blob = new Blob([JSON.stringify({ app: 'netrun-gm-chat', version: 1, chat: C }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `netrun-chats-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function importChats() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = async () => {
      try {
        const d = JSON.parse(await inp.files[0].text());
        const c = d?.chat;
        if (d?.app !== 'netrun-gm-chat' || !Array.isArray(c?.chats) || !Array.isArray(c?.contacts)) throw new Error('bad');
        if ((C.chats.length || C.contacts.length) && !confirm(t('ncConfirmImport'))) return;
        C = codes(Object.assign(blank(), c));
        delete C.phone; delete C.focus;
        E.chat = null;
        save();
        open();
        toast(t('ncImported', { n: C.chats.length }));
      } catch { toast(t('ncBadFile'), true); }
    };
    inp.click();
  }

  /* ---------- live typing from the GM ---------- */
  function onPing(d) {
    if (!d?.typing || !chatOf(d.typing)) return;
    P.live = { ch: d.typing, from: d.from, at: d.at || Date.now() };
    renderPhone();
    push();
  }

  /* ---------- hooks ---------- */
  GMK.tool('chat', open);
  chan && (chan.onmessage = (e) => onPing(e.data));
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      C = load();
      sync();
      if (!IS_PLAYER && !document.getElementById('chatModal')?.hidden) renderEd();
    } else if (e.key === 'netrun-gm:lang' || e.key === 'netrun-gm:state:v1') { renderPhone(); renderQR(); }
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-lang]')) return;
    setTimeout(() => { renderPhone(); renderQR(); if (!document.getElementById('chatModal')?.hidden) renderEd(); }, 0);
  });

  sync();
  loadFaces().then(() => { renderPhone(); push(); });
  findServer();
  window.NetChat = { open, close, sync };
})();
