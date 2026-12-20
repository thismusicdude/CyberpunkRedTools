/* =========================================================
   Mobile layout shared by NETRUN//GM, SOLO//MODE and TERMS//DB
   (CHAR//GEN has its own burger and column bar in chargen.js / cg-play.js
   and only uses the tool links below):
   - the toolbar folds into a burger menu at the top right; it slides in from the
     right on every screen size (see style.css),
   - below 800 px the page's columns are reached through a bar at the bottom.

   Markup: <nav class="mnav" data-panes-for="#layout" data-default="1">
             <button data-pane="0" data-meta="#someMeta">…</button> …
           </nav>
           and data-pane="n" on each column inside #layout.
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);

  /* ---------------- burger menu ---------------- */
  const bar = $('.topbar');
  const tools = bar && $('.toolbar', bar);
  if (bar && tools && !$('.burger', bar)) {
    tools.id = tools.id || 'toolbar';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'burger';
    b.setAttribute('aria-controls', tools.id);
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-label', document.documentElement.lang === 'en' ? 'Menu' : 'Menü');
    b.innerHTML = '<i></i><i></i><i></i>';
    bar.insertBefore(b, tools);
    const set = (open) => { bar.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open)); };
    b.addEventListener('click', (e) => { e.stopPropagation(); set(!bar.classList.contains('open')); });
    document.addEventListener('click', (e) => {
      if (!bar.classList.contains('open') || e.target.closest('.burger')) return;
      if (!e.target.closest('.toolbar')) return set(false);
      // an action closes the menu; opening a submenu, toggles, sliders and the language switch keep it open
      const act = e.target.closest('button, [data-act]');
      if (act && !act.matches('[data-act="toggle-menu"]') && !act.closest('.lang-switch')) set(false);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }

  /* ---------------- tool links in the menu ---------------- */
  // CHAR NETRUN SOLO TERMS: on mobile the top bar only has room for the brand and the burger,
  // so the links also sit as the first row of the menu (style.css shows one or the other).
  const links = bar && $(':scope > .tool-nav', bar);
  if (links && tools && !$('.tool-nav', tools)) {
    const g = document.createElement('div');
    g.className = 'group tool-group';
    const copy = links.cloneNode(true);
    copy.removeAttribute('aria-label');
    copy.setAttribute('aria-label', 'Tools');
    g.appendChild(copy);
    tools.insertBefore(g, tools.firstChild);
    if (links.classList.contains('gm-only')) g.classList.add('gm-only');
  }

  /* ---------------- column bar ---------------- */
  const nav = $('.mnav[data-panes-for]');
  const host = nav && $(nav.dataset.panesFor);
  if (nav && host) {
    const key = 'mobile-pane:' + location.pathname;
    const show = (n, scroll) => {
      host.dataset.on = n;
      nav.querySelectorAll('[data-pane]').forEach((x) => {
        x.classList.toggle('on', x.dataset.pane === n);
        x.toggleAttribute('aria-current', x.dataset.pane === n);
      });
      try { sessionStorage.setItem(key, n); } catch { /* private mode */ }
      if (scroll) window.scrollTo({ top: 0 });
    };
    let start = nav.dataset.default || '0';
    try { start = sessionStorage.getItem(key) || start; } catch { /* private mode */ }
    show(start, false);
    nav.addEventListener('click', (e) => {
      const x = e.target.closest('[data-pane]');
      if (x) show(x.dataset.pane, true);
    });
    // short status under each label, copied from the column's own header (e.g. "3 floors")
    nav.querySelectorAll('[data-meta]').forEach((x) => {
      const src = $(x.dataset.meta);
      const out = $('small', x);
      if (!src || !out) return;
      const copy = () => { out.textContent = src.textContent.trim(); };
      copy();
      new MutationObserver(copy).observe(src, { childList: true, characterData: true, subtree: true });
    });
  }

  /* height of the top bar, for columns that keep their own scroll area */
  const fit = () => { if (bar) document.documentElement.style.setProperty('--topbar-h', bar.offsetHeight + 'px'); };
  fit();
  addEventListener('resize', fit);
  if (bar && window.ResizeObserver) new ResizeObserver(fit).observe(bar);
})();
