/* =========================================================
   NETRUN//CHAT — the phone page (chat.html), served by
   chat-server.py. A player picks a name, adds chats by their
   four-digit codes and follows them live; where the GM allows it,
   the player writes back. A link with ?c=1234 adds that chat.
   ========================================================= */
'use strict';

(function () {
  const L = {
    de: {
      ncPhone: 'Nachrichten', ncTyping: '{name} schreibt …', ncUnknown: 'Unbekannt', ncChatUnnamed: 'Chat', ncCrew: 'Crew',
      nameT: 'Dein Name', nameP: 'Unter diesem Namen schreibst du in den Chats.', namePh: 'z. B. V', go: 'Weiter',
      chats: 'Meine Chats', add: 'Chat hinzufügen', addP: 'Vierstelliger Code vom GM', open: 'Hinzufügen',
      none: 'Noch keine Chats. Gib den Code ein, den du vom GM bekommen hast.',
      bad: 'Unbekannter Code: {code}', short: 'Der Code hat vier Ziffern.', dup: 'Den Chat hast du schon.',
      remove: 'Chat entfernen', removeQ: '„{name}“ aus deiner Liste entfernen?', back: 'Meine Chats', rename: 'Namen ändern',
      lost: 'Keine Verbindung zum GM. Neuer Versuch …', empty: 'Noch keine Nachrichten.',
      writePh: 'Nachricht …', send: 'Senden', closed: 'In diesem Chat kannst du gerade nicht schreiben.', slow: 'Nicht so schnell.',
      sendFail: 'Nachricht nicht angekommen.',
    },
    en: {
      ncPhone: 'Messages', ncTyping: '{name} is typing …', ncUnknown: 'Unknown', ncChatUnnamed: 'Chat', ncCrew: 'Crew',
      nameT: 'Your name', nameP: 'You write in the chats under this name.', namePh: 'e.g. V', go: 'Go on',
      chats: 'My chats', add: 'Add chat', addP: 'Four-digit code from the GM', open: 'Add',
      none: 'No chats yet. Type the code the GM gave you.',
      bad: 'Unknown code: {code}', short: 'The code has four digits.', dup: 'You already have this chat.',
      remove: 'Remove chat', removeQ: 'Remove "{name}" from your list?', back: 'My chats', rename: 'Change name',
      lost: 'No connection to the GM. Trying again …', empty: 'No messages yet.',
      writePh: 'Message …', send: 'Send', closed: 'You cannot write in this chat right now.', slow: 'Not so fast.',
      sendFail: 'The message did not arrive.',
    },
  };
  const lang = /^de\b/i.test(navigator.language || '') ? 'de' : 'en';
  document.documentElement.lang = lang;
  const t = (k, v) => String(L[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v?.[n] ?? '');
  const esc = ChatView.esc;
  const uid = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);

  /* ---------- what this phone keeps ---------- */
  const K = { codes: 'netrun-chat:codes', name: 'netrun-chat:name', seen: 'netrun-chat:seen' };
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  let codes = read(K.codes, []).filter((c) => /^\d{4}$/.test(c));
  const old = localStorage.getItem('netrun-chat:code'); // one code from the earlier version
  if (old && /^\d{4}$/.test(old) && !codes.includes(old)) codes.push(old);
  localStorage.removeItem('netrun-chat:code');
  let name = localStorage.getItem(K.name) || '';
  const seen = read(K.seen, {});
  const saveCodes = () => localStorage.setItem(K.codes, JSON.stringify(codes));

  const link = new URLSearchParams(location.search).get('c');
  let sel = null;          // code of the open chat
  if (link && /^\d{4}$/.test(link)) {
    if (!codes.includes(link)) codes.push(link);
    sel = link;
    saveCodes();
    history.replaceState(null, '', location.pathname);
  }

  let D = { chats: [], contacts: [], crew: '', typing: null };
  let v = -1, lost = false, err = '', typing = null, typingT = 0, run = 0, renaming = false, draft = '';
  const V = ChatView.make({ C: () => D, pic: (c) => c.src || '', crew: () => D.crew || t('ncCrew'), t });
  const el = document.getElementById('phone');
  const chatOf = (code) => D.chats.find((c) => c.code === code) || null;
  const mine = (m) => { const c = V.contactOf(m.from); return !!c?.player && c.name === name; };
  const unread = (ch) => Math.max(0, ch.msgs.length - (seen[ch.code] || 0));

  /* ---------- screens ---------- */
  function render() {
    const prevDraft = el.querySelector('#say');
    if (prevDraft) draft = prevDraft.value;
    const ch = sel && chatOf(sel);
    el.style.setProperty('--nc', ch?.color || '#ff2a3d');
    const warn = lost ? `<p class="nc-lost">${esc(t('lost'))}</p>` : '';

    if (!name || renaming) {
      el.innerHTML = `<header><span class="nc-ph-t"><span class="nc-dot"></span>${esc(t('nameT'))}</span></header>
        <form class="nc-enter" data-f="name" autocomplete="off">
          <p>${esc(t('nameP'))}</p>
          <input id="name" class="nc-name-in" maxlength="24" value="${esc(name)}" placeholder="${esc(t('namePh'))}" aria-label="${esc(t('nameT'))}">
          <button class="btn btn-hot">${esc(t('go'))}</button>
        </form>`;
      el.querySelector('#name').focus();
      return;
    }

    if (ch) {
      seen[ch.code] = ch.msgs.length;
      localStorage.setItem(K.seen, JSON.stringify(seen));
      const tp = typing && typing.ch === ch.id ? typing : null;
      el.innerHTML = `<header>
          <button class="nc-ph-b" data-k="back" title="${esc(t('back'))}" aria-label="${esc(t('back'))}">◂</button>
          <span class="nc-ph-t"><span class="nc-dot"></span>${esc(t('ncPhone'))}</span>
          <button class="nc-ph-me" data-k="rename" title="${esc(t('rename'))}">${esc(name)}</button></header>
        ${warn}${V.thread(ch, { typing: tp, isOut: mine })}
        ${ch.write
          ? `<form class="nc-say" data-f="say"><textarea id="say" rows="1" maxlength="500" placeholder="${esc(t('writePh'))}" aria-label="${esc(t('writePh'))}">${esc(draft)}</textarea>
              <button class="btn btn-hot" aria-label="${esc(t('send'))}">▶</button></form>${err ? `<p class="nc-lost">${esc(err)}</p>` : ''}`
          : `<p class="nc-closed">${esc(t('closed'))}</p>`}`;
      const ol = el.querySelector('.nc-msgs');
      if (!ch.msgs.length && !tp) ol.innerHTML = `<li class="nc-none">${esc(t('empty'))}</li>`;
      ol.scrollTop = ol.scrollHeight;
      return;
    }

    const list = codes.map((code) => {
      const c = chatOf(code);
      if (!c) return '';
      const last = c.msgs[c.msgs.length - 1], n = unread(c);
      return `<li><button data-k="open" data-code="${code}" style="--nc:${esc(c.color || '#ff2a3d')}">${V.av(V.mainOf(c, true) ?? ChatView.CREW)}
          <span><b>${esc(c.title)}</b><small>${last ? esc(last.text.slice(0, 80)) : ''}</small></span>
          ${n ? `<i class="nc-badge">${n}</i>` : `<time>${last ? ChatView.hhmm(last.sent) : ''}</time>`}</button>
        <button class="nc-del" data-k="remove" data-code="${code}" title="${esc(t('remove'))}" aria-label="${esc(t('remove'))}">✕</button></li>`;
    }).join('');
    el.innerHTML = `<header><span class="nc-ph-t"><span class="nc-dot"></span>${esc(t('chats'))}</span>
        <button class="nc-ph-me" data-k="rename" title="${esc(t('rename'))}">${esc(name)}</button></header>
      ${warn}${list ? `<ul class="nc-convs">${list}</ul>` : `<p class="nc-none">${esc(t('none'))}</p>`}
      <form class="nc-add" data-f="add" autocomplete="off">
        <label for="code">${esc(t('add'))}</label>
        <div><input id="code" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="0000" aria-label="${esc(t('addP'))}">
          <button class="btn btn-hot">${esc(t('open'))}</button></div>
        <span class="nc-err">${esc(err)}</span>
      </form>`;
    el.querySelector('#code').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });
  }

  /* ---------- actions ---------- */
  el.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target.dataset.f;
    if (f === 'name') {
      const n = el.querySelector('#name').value.trim().slice(0, 24);
      if (!n) return;
      name = n; renaming = false;
      localStorage.setItem(K.name, name);
      return render();
    }
    if (f === 'add') {
      const k = el.querySelector('#code').value.trim();
      if (!/^\d{4}$/.test(k)) { err = t('short'); return render(); }
      if (codes.includes(k)) { err = t('dup'); return render(); }
      codes.push(k); saveCodes(); err = '';
      sel = k;
      return follow();
    }
    if (f === 'say') return say();
  });
  el.addEventListener('keydown', (e) => {
    if (e.target.id === 'say' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); say(); }
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const k = b.dataset.k;
    if (k === 'open') { sel = b.dataset.code; err = ''; draft = ''; }
    else if (k === 'back') { sel = null; err = ''; }
    else if (k === 'rename') renaming = true;
    else if (k === 'remove') {
      const c = chatOf(b.dataset.code);
      if (!confirm(t('removeQ', { name: c?.title || b.dataset.code }))) return;
      codes = codes.filter((x) => x !== b.dataset.code); saveCodes();
      return follow();
    } else return;
    render();
  });

  async function say() {
    const ta = el.querySelector('#say');
    const text = ta?.value.trim();
    if (!text || !sel) return;
    ta.value = ''; draft = ''; err = '';
    try {
      const r = await fetch('/api/say', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: sel, name, text, id: uid() }) });
      if (r.status === 403) err = t('closed');
      else if (r.status === 429) { err = t('slow'); draft = text; }
      else if (!r.ok) { err = t('sendFail'); draft = text; }
    } catch { err = t('sendFail'); draft = text; }
    if (err) render();
    el.querySelector('#say')?.focus();
  }

  function apply(data, unknown) {
    const cur = sel && chatOf(sel);
    const before = cur ? cur.msgs.length : null;
    D = data;
    if (unknown?.length) {
      err = t('bad', { code: unknown.join(', ') });
      codes = codes.filter((c) => !unknown.includes(c)); saveCodes();
      if (unknown.includes(sel)) sel = null;
    }
    const now = sel && chatOf(sel);
    const grew = now && before != null && now.msgs.length > before;
    if (grew && !mine(now.msgs[now.msgs.length - 1])) navigator.vibrate?.(60);
    // "… is typing" for a few seconds after each ping from the GM
    const tp = D.typing;
    if (tp && tp.at !== typing?.at) {
      typing = tp;
      clearTimeout(typingT);
      typingT = setTimeout(() => { typing = null; render(); }, 3500);
    }
    if (grew && typing) { typing = null; clearTimeout(typingT); }
    // keep focus and caret in the text field across updates
    const ta = el.querySelector('#say'), focused = document.activeElement === ta, pos = ta?.selectionStart;
    render();
    if (focused) { const n = el.querySelector('#say'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* */ } } }
  }

  /** Follow all codes of this phone; a new call ends the old loop. */
  async function follow() {
    const me = ++run;
    v = -1; lost = false;
    if (!codes.length) { D = { chats: [], contacts: [], crew: '', typing: null }; return render(); }
    render();
    for (;;) {
      try {
        const r = await fetch(`/api/chat?codes=${codes.join(',')}&v=${v}`, { cache: 'no-store' });
        if (me !== run) return;
        if (r.status === 200) {
          const j = await r.json();
          if (me !== run) return;
          v = j.v; lost = false;
          apply(j.data, j.unknown);
        } else if (r.status === 204) { if (lost) { lost = false; render(); } }
        else throw new Error(r.status);
      } catch {
        if (me !== run) return;
        if (!lost) { lost = true; render(); }
        await new Promise((ok) => setTimeout(ok, 2500));
      }
    }
  }

  follow();
})();
