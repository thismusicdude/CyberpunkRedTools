/* =========================================================
   Chat view: shared by the phone on the NETRUN player screen
   (net-chat.js) and the phone page chat.html (chat-phone.js).
   ChatView.make(ctx) → helpers bound to a chat store:
     ctx.C()      the store { contacts, chats }
     ctx.pic(c)   picture of a contact, or ''
     ctx.crew()   name shown for crew replies
     ctx.t(k, v)  translation
   ========================================================= */
'use strict';

(function (root) {
  const CREW = 'crew';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const initials = (s) => String(s || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  const hhmm = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

  function make(ctx) {
    const contactOf = (id) => ctx.C().contacts.find((c) => c.id === id) || null;
    const nameOf = (from) => (from === CREW ? ctx.crew() : contactOf(from)?.name || ctx.t('ncUnknown'));
    /** The first sender in a chat who is not the crew: the chat's face. */
    const mainOf = (ch, sentOnly) => ch.msgs.find((m) => m.from !== CREW && !contactOf(m.from)?.player && (!sentOnly || m.sent))?.from ?? null;
    const titleOf = (ch, sentOnly) => ch.title || (mainOf(ch, sentOnly) ? nameOf(mainOf(ch, sentOnly)) : ctx.t('ncChatUnnamed'));
    function av(from, cls = '') {
      if (from === CREW) return `<span class="nc-av crew ${cls}">${esc(initials(ctx.crew()))}</span>`;
      const c = contactOf(from);
      const src = c && ctx.pic(c);
      if (src) return `<span class="nc-av ${cls}"><img src="${src}" alt=""></span>`;
      return `<span class="nc-av ${cls}" style="--c:${c?.color || '#7d8597'}">${esc(initials(c?.name || '?'))}</span>`;
    }
    /** Sent messages of a chat in the order they were sent, without those still held back. */
    const shown = (ch, hold) => ch.msgs.filter((m) => m.sent && !(hold && hold.has(m.id))).sort((a, b) => a.sent - b.sent);
    /** Crew replies and players writing from their phones stand on the right. */
    const outDefault = (m) => m.from === CREW || !!contactOf(m.from)?.player;
    /** Head (who) and message list of one chat. typing: { from } or null; isOut(m): right-hand side. */
    function thread(ch, { hold = null, typing = null, isOut = outDefault } = {}) {
      const msgs = shown(ch, hold);
      const main = mainOf(ch, true);
      const handle = main && contactOf(main)?.handle;
      const who = `<div class="nc-who">${av(main ?? CREW, 'lg')}<span><b>${esc(titleOf(ch, true))}</b>${handle ? `<small>${esc(handle)}</small>` : ''}</span></div>`;
      const list = msgs.map((m, i) => {
        const same = i && msgs[i - 1].from === m.from;
        const out = isOut(m);
        return `<li class="${out ? 'out' : 'in'} ${same ? 'cont' : ''} ${m.pending ? 'pending' : ''}">
          ${out ? '' : same ? '<span class="nc-av sm ghost"></span>' : av(m.from, 'sm')}
          <div>${same ? '' : `<small>${esc(nameOf(m.from))} · ${hhmm(m.sent)}</small>`}<p>${esc(m.text)}</p></div></li>`;
      }).join('');
      const dots = typing && typing.from !== CREW
        ? `<li class="in typing">${av(typing.from, 'sm')}<div><small>${esc(ctx.t('ncTyping', { name: nameOf(typing.from) }))}</small><p><i></i><i></i><i></i></p></div></li>` : '';
      return `${who}<ol class="nc-msgs">${list}${dots}</ol>`;
    }
    return { contactOf, nameOf, mainOf, titleOf, av, shown, thread, outDefault };
  }

  root.ChatView = { make, CREW, esc, initials, hhmm };
})(window);
