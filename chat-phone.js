/* =========================================================
   NETRUN//CHAT — the phone page (chat.html), served by
   chat-server.py. Shows the chats the GM shared; players pick one.
   Read only: the GM writes in NETRUN//GM.
   ========================================================= */
'use strict';

(function () {
  const L = {
    de: {
      ncPhone: 'Nachrichten', ncTyping: '{name} schreibt …', ncUnknown: 'Unbekannt', ncChatUnnamed: 'Chat', ncCrew: 'Crew',
      pick: 'Chat wählen', none: 'Noch keine Chats freigegeben. Der GM gibt sie im Chat-Editor fürs Handy frei.',
      lost: 'Keine Verbindung zum GM. Neuer Versuch …', back: 'Alle Chats', empty: 'Noch keine Nachrichten.',
    },
    en: {
      ncPhone: 'Messages', ncTyping: '{name} is typing …', ncUnknown: 'Unknown', ncChatUnnamed: 'Chat', ncCrew: 'Crew',
      pick: 'Pick a chat', none: 'No chats shared yet. The GM shares them for phones in the chat editor.',
      lost: 'No connection to the GM. Trying again …', back: 'All chats', empty: 'No messages yet.',
    },
  };
  const lang = /^de\b/i.test(navigator.language || '') ? 'de' : 'en';
  document.documentElement.lang = lang;
  const t = (k, v) => String(L[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v?.[n] ?? '');
  const esc = ChatView.esc;

  const SEL = 'netrun-chat:sel';
  const SEEN = 'netrun-chat:seen';
  let D = { chats: [], contacts: [], crew: '', typing: null };
  let v = -1, lost = false, typing = null, typingT = 0;
  let sel = localStorage.getItem(SEL) || null;
  const seen = (() => { try { return JSON.parse(localStorage.getItem(SEEN) || '{}') || {}; } catch { return {}; } })();
  const V = ChatView.make({ C: () => D, pic: (c) => c.src || '', crew: () => D.crew || t('ncCrew'), t });
  const el = document.getElementById('phone');

  const chatOf = (id) => D.chats.find((c) => c.id === id) || null;
  const unread = (ch) => Math.max(0, ch.msgs.length - (seen[ch.id] || 0));
  function markSeen(ch) {
    seen[ch.id] = ch.msgs.length;
    localStorage.setItem(SEEN, JSON.stringify(seen));
  }

  function render() {
    const ch = chatOf(sel);
    el.style.setProperty('--nc', ch?.color || '#ff2a3d');
    const head = `<header>
      ${ch ? `<button class="nc-ph-b" data-k="back" title="${esc(t('back'))}" aria-label="${esc(t('back'))}">◂</button>` : ''}
      <span class="nc-ph-t"><span class="nc-dot"></span>${esc(ch ? t('ncPhone') : t('pick'))}</span></header>`;
    const warn = lost ? `<p class="nc-lost">${esc(t('lost'))}</p>` : '';
    if (ch) {
      markSeen(ch);
      const tp = typing && typing.ch === ch.id ? typing : null;
      el.innerHTML = head + warn + V.thread(ch, { typing: tp });
      if (!ch.msgs.length && !tp) el.querySelector('.nc-msgs').innerHTML = `<li class="nc-none">${esc(t('empty'))}</li>`;
      const ol = el.querySelector('.nc-msgs');
      ol.scrollTop = ol.scrollHeight;
      return;
    }
    const list = D.chats.map((c) => {
      const last = c.msgs[c.msgs.length - 1], n = unread(c);
      return `<li><button data-k="open" data-id="${esc(c.id)}" style="--nc:${esc(c.color || '#ff2a3d')}">${V.av(V.mainOf(c, true) ?? ChatView.CREW)}
        <span><b>${esc(c.title)}</b><small>${last ? esc(last.text.slice(0, 80)) : ''}</small></span>
        ${n ? `<i class="nc-badge">${n}</i>` : `<time>${last ? ChatView.hhmm(last.sent) : ''}</time>`}</button></li>`;
    }).join('');
    el.innerHTML = head + warn + (list ? `<ul class="nc-convs">${list}</ul>` : `<p class="nc-none">${esc(t('none'))}</p>`);
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    sel = b.dataset.k === 'open' ? b.dataset.id : null;
    if (sel) localStorage.setItem(SEL, sel); else localStorage.removeItem(SEL);
    render();
  });

  function apply(data) {
    const before = new Map(D.chats.map((c) => [c.id, c.msgs.length]));
    D = data || D;
    if (sel && !chatOf(sel)) sel = null;
    // a new message in the open chat: buzz
    const cur = chatOf(sel);
    if (cur && before.has(cur.id) && cur.msgs.length > before.get(cur.id)) navigator.vibrate?.(60);
    // "… is typing" for a few seconds after each ping from the GM
    const tp = D.typing;
    if (tp && tp.at !== typing?.at) {
      typing = tp;
      clearTimeout(typingT);
      typingT = setTimeout(() => { typing = null; render(); }, 3500);
    }
    if (typing && cur && cur.msgs.length > (before.get(cur.id) ?? 0)) { typing = null; clearTimeout(typingT); }
    render();
  }

  async function poll() {
    for (;;) {
      try {
        const r = await fetch(`/api/chat?v=${v}`, { cache: 'no-store' });
        if (r.status === 200) { const j = await r.json(); v = j.v; lost = false; apply(j.data); }
        else if (r.status === 204) { if (lost) { lost = false; render(); } }
        else throw new Error(r.status);
      } catch {
        if (!lost) { lost = true; render(); }
        await new Promise((ok) => setTimeout(ok, 2500));
      }
    }
  }
  render();
  poll();
})();
