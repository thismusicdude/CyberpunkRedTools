/* =========================================================
   NETRUN//CHAT — the phone page (chat.html), served by
   chat-server.py. A player types a chat's four-digit code and
   sees that one chat, live. Read only: the GM writes in NETRUN//GM.
   A link with ?c=1234 fills in the code.
   ========================================================= */
'use strict';

(function () {
  const L = {
    de: {
      ncPhone: 'Nachrichten', ncTyping: '{name} schreibt …', ncUnknown: 'Unbekannt', ncChatUnnamed: 'Chat', ncCrew: 'Crew',
      enterT: 'Chat-Code', enter: 'Gib den vierstelligen Code ein, den du vom GM bekommen hast.', open: 'Öffnen',
      bad: 'Unbekannter Code.', short: 'Der Code hat vier Ziffern.', other: 'Anderer Code',
      lost: 'Keine Verbindung zum GM. Neuer Versuch …', empty: 'Noch keine Nachrichten.',
    },
    en: {
      ncPhone: 'Messages', ncTyping: '{name} is typing …', ncUnknown: 'Unknown', ncChatUnnamed: 'Chat', ncCrew: 'Crew',
      enterT: 'Chat code', enter: 'Type the four-digit code the GM gave you.', open: 'Open',
      bad: 'Unknown code.', short: 'The code has four digits.', other: 'Other code',
      lost: 'No connection to the GM. Trying again …', empty: 'No messages yet.',
    },
  };
  const lang = /^de\b/i.test(navigator.language || '') ? 'de' : 'en';
  document.documentElement.lang = lang;
  const t = (k, v) => String(L[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v?.[n] ?? '');
  const esc = ChatView.esc;

  const KEY = 'netrun-chat:code';
  let code = new URLSearchParams(location.search).get('c') || localStorage.getItem(KEY) || '';
  if (!/^\d{4}$/.test(code)) code = '';
  let D = null; // { chat, contacts, crew, typing }
  let v = -1, lost = false, err = '', typing = null, typingT = 0, run = 0;
  const V = ChatView.make({ C: () => ({ contacts: D?.contacts || [], chats: D ? [D.chat] : [] }), pic: (c) => c.src || '', crew: () => D?.crew || t('ncCrew'), t });
  const el = document.getElementById('phone');

  function render() {
    const ch = D?.chat;
    el.style.setProperty('--nc', ch?.color || '#ff2a3d');
    if (!ch) {
      el.innerHTML = `<header><span class="nc-ph-t"><span class="nc-dot"></span>${esc(t('enterT'))}</span></header>
        <form class="nc-enter" autocomplete="off">
          <p>${esc(t('enter'))}</p>
          <input id="code" inputmode="numeric" pattern="[0-9]*" maxlength="4" value="${esc(code)}" aria-label="${esc(t('enterT'))}">
          <span class="nc-err">${esc(err)}</span>
          <button class="btn btn-hot">${esc(t('open'))}</button>
        </form>`;
      const inp = el.querySelector('#code');
      inp.focus();
      inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 4); });
      return;
    }
    const tp = typing && typing.ch === ch.id ? typing : null;
    el.innerHTML = `<header>
        <button class="nc-ph-b" data-k="other" title="${esc(t('other'))}" aria-label="${esc(t('other'))}">◂</button>
        <span class="nc-ph-t"><span class="nc-dot"></span>${esc(t('ncPhone'))}</span></header>
      ${lost ? `<p class="nc-lost">${esc(t('lost'))}</p>` : ''}${V.thread(ch, { typing: tp })}`;
    const ol = el.querySelector('.nc-msgs');
    if (!ch.msgs.length && !tp) ol.innerHTML = `<li class="nc-none">${esc(t('empty'))}</li>`;
    ol.scrollTop = ol.scrollHeight;
  }

  el.addEventListener('submit', (e) => {
    e.preventDefault();
    const k = el.querySelector('#code').value.trim();
    if (!/^\d{4}$/.test(k)) { err = t('short'); return render(); }
    start(k);
  });
  el.addEventListener('click', (e) => {
    if (!e.target.closest('[data-k="other"]')) return;
    localStorage.removeItem(KEY);
    history.replaceState(null, '', location.pathname);
    run++; D = null; err = ''; code = '';
    render();
  });

  function apply(data) {
    const before = D?.chat?.id === data.chat.id ? D.chat.msgs.length : null;
    D = data;
    const grew = before != null && D.chat.msgs.length > before;
    if (grew) navigator.vibrate?.(60);
    // "… is typing" for a few seconds after each ping from the GM
    const tp = D.typing;
    if (tp && tp.at !== typing?.at) {
      typing = tp;
      clearTimeout(typingT);
      typingT = setTimeout(() => { typing = null; render(); }, 3500);
    }
    if (grew && typing) { typing = null; clearTimeout(typingT); }
    render();
  }

  /** Follow one chat by its code; a new start() ends the old loop. */
  async function start(k) {
    const me = ++run;
    code = k; v = -1; err = ''; lost = false;
    for (;;) {
      try {
        const r = await fetch(`/api/chat?code=${encodeURIComponent(k)}&v=${v}`, { cache: 'no-store' });
        if (me !== run) return;
        if (r.status === 404) {
          D = null; err = t('bad'); localStorage.removeItem(KEY);
          return render();
        }
        if (r.status === 200) {
          const j = await r.json();
          if (me !== run) return;
          v = j.v; lost = false;
          localStorage.setItem(KEY, k);
          apply(j.data);
        } else if (r.status === 204) { if (lost) { lost = false; render(); } }
        else throw new Error(r.status);
      } catch {
        if (me !== run) return;
        if (!lost) { lost = true; if (!D) err = t('lost'); render(); }
        await new Promise((ok) => setTimeout(ok, 2500));
      }
    }
  }

  render();
  if (code) start(code);
})();
