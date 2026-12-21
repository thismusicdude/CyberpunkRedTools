/* =========================================================
   CHAR//GEN — skill and stat checks (ATT + Fertigkeit + 1W10)
   in a terminal overlay with a "decrypting" animation.
   The rules (critical faces, difficulty values) are handed in by
   chargen.js, which reads them from the rulebook PDF.
   ========================================================= */
(function (root) {
  'use strict';
  const GLYPHS = '0123456789ABCDEF#$%&*+=<>/\\|{}[]ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = (n) => 1 + Math.floor(Math.random() * n);
  const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
  const hex = (n) => Array.from({ length: n }, () => '0123456789ABCDEF'[rnd(16) - 1]).join('');
  const STOP = Symbol('stop');

  let el = null, raf = 0, token = 0, fast = false, last = null, busy = false;
  const q = (s) => el.querySelector(s);

  function build() {
    el = document.createElement('div');
    el.className = 'ck';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Probe');
    el.innerHTML = `<canvas class="ck-rain" aria-hidden="true"></canvas>
      <div class="ck-term">
        <header><span class="ck-title">// PROBE.EXE</span><span class="ck-id"></span><button class="ck-x" data-ck="close" aria-label="Schließen">×</button></header>
        <pre class="ck-log" aria-hidden="true"></pre>
        <div class="ck-row">
          <div class="ck-dice"></div>
          <div class="ck-total"><small>ERGEBNIS</small><b>--</b><span class="ck-formula"></span></div>
        </div>
        <div class="ck-crit" hidden></div>
        <ol class="ck-dv"></ol>
        <p class="ck-out" role="status" aria-live="polite"></p>
        <footer><span class="ck-hint">Klick überspringt die Animation</span>
          <button class="btn btn-hot" data-ck="next" hidden></button><button class="btn" data-ck="again">Nochmal <kbd>Leertaste</kbd></button><button class="btn" data-ck="close">Schließen <kbd>Esc</kbd></button></footer>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ck]');
      if (b?.dataset.ck === 'close') return close();
      if (b?.dataset.ck === 'again') return run(last);
      if (b?.dataset.ck === 'next') return follow();
      if (busy) fast = true;
      else if (e.target === el) close();
    });
    document.addEventListener('keydown', (e) => {
      if (el.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (busy) fast = true; else run(last); }
      else if (e.key.toLowerCase() === (last?.next?.key || '').toLowerCase()) { e.preventDefault(); follow(); }
    });
  }

  /* ---------- background: falling glyphs ---------- */
  function startRain() {
    const cv = q('.ck-rain');
    const ctx = cv.getContext('2d');
    const fs = 16;
    const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
    size();
    let drops = Array.from({ length: Math.ceil(cv.width / fs) }, () => Math.random() * -40);
    let prev = 0;
    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      if (t - prev < 45) return;
      prev = t;
      if (drops.length !== Math.ceil(cv.width / fs)) { size(); drops = Array.from({ length: Math.ceil(cv.width / fs) }, () => Math.random() * -40); }
      ctx.fillStyle = 'rgba(5,6,9,.16)';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.font = `${fs}px "Share Tech Mono", monospace`;
      drops.forEach((d, i) => {
        const r = Math.random();
        ctx.fillStyle = r < 0.02 ? '#f4e900' : r < 0.05 ? '#ff2a3d' : 'rgba(25,240,255,.55)';
        ctx.fillText(glyph(), i * fs, d * fs);
        drops[i] = d * fs > cv.height && Math.random() > 0.97 ? 0 : d + 1;
      });
    };
    cancelAnimationFrame(raf);
    ctx.fillStyle = '#050609';
    ctx.fillRect(0, 0, cv.width, cv.height);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) raf = requestAnimationFrame(frame);
  }

  /* ---------- helpers that honour "skip" and "cancel" ---------- */
  function sleep(ms, my) {
    if (my !== token) return Promise.reject(STOP);
    return fast ? Promise.resolve() : new Promise((ok) => setTimeout(ok, ms));
  }
  async function type(text, cls, my) {
    const log = q('.ck-log');
    const span = document.createElement('span');
    if (cls) span.className = cls;
    log.appendChild(span);
    for (let i = 0; i < text.length; i += 2) {
      span.textContent = text.slice(0, i + 2);
      log.scrollTop = log.scrollHeight;
      if (!fast) await sleep(9, my);
    }
    span.textContent = text;
    log.appendChild(document.createTextNode('\n'));
    log.scrollTop = log.scrollHeight;
    await sleep(40, my);
  }
  /** Scramble the text of a node, then settle on the final value. */
  async function decrypt(node, final, ms, my, digits) {
    final = String(final);
    const end = Date.now() + ms;
    node.classList.add('scr');
    while (!fast && Date.now() < end) {
      node.textContent = Array.from({ length: Math.max(final.length, 1) }, () => (digits ? rnd(10) % 10 : glyph())).join('');
      await sleep(45, my);
    }
    node.textContent = final;
    node.classList.remove('scr');
    node.classList.add('lock');
    setTimeout(() => node.classList.remove('lock'), 400);
  }
  const dots = (label, value, w = 34) => `${label} ${'.'.repeat(Math.max(2, w - label.length - String(value).length))} ${value}`;

  /* ---------- the rolls: worked out once, then shown animated or only logged ---------- */
  const LS_ANIM = 'netrun-cg:diceanim';
  let quietOk = false; // only a page with a roll log (CHAR//GEN) may switch the animation off
  const animOn = () => { if (!quietOk) return true; try { return localStorage.getItem(LS_ANIM) !== 'off'; } catch { return true; } };
  function setAnim(on) { try { if (on) localStorage.removeItem(LS_ANIM); else localStorage.setItem(LS_ANIM, 'off'); } catch { /* private mode */ } }

  function calcCheck(o) {
    const hi = o.crit?.hi?.face ?? 10, lo = o.crit?.lo?.face ?? 1;
    const d1 = rnd(10);
    const d2 = d1 === hi || d1 === lo ? rnd(10) : null;
    const base = o.parts.reduce((a, p) => a + (+p.value || 0), 0);
    const total = base + d1 + (d1 === hi ? d2 : d1 === lo ? -d2 : 0);
    const good = d2 != null && d1 === hi;
    const c = d2 == null ? null : good ? o.crit?.hi : o.crit?.lo;
    const critName = d2 == null ? '' : c?.name || (good ? 'Kritischer Erfolg' : 'Kritischer Fehlschlag');
    const best = (o.dv || []).filter((d) => total > d.dv).pop() || null;
    const formula = `${o.parts.map((p, i) => `${i ? (p.value < 0 ? ' − ' : ' + ') : ''}${p.short || p.label} ${i && p.value < 0 ? -p.value : p.value}`).join('')} + W10 ${d1}${d2 != null ? (good ? ` + ${d2}` : ` − ${d2}`) : ''}`;
    const out = `${o.title}: ${total}${critName ? ` – ${critName}` : ''}${best ? ` – übertrifft SG ${best.dv} (${best.name})` : (o.dv || []).length ? ' – unter jedem Schwierigkeitsgrad' : ''}${o.note ? ` · ${o.note}` : ''}${o.page ? ` · Regeln S. ${o.page}` : ''}`;
    const res = `${total}${critName ? ` – ${critName}` : ''}${best ? ` – übertrifft SG ${best.dv} (${best.name})` : (o.dv || []).length ? ' – unter jedem SG' : ''}`;
    return { kind: 'check', hi, lo, d1, d2, base, total, good, c, critName, formula, out, res, cls: d2 == null ? '' : good ? 'hot' : 'bad' };
  }
  function calcDamage(o) {
    const { n, s } = o.dice;
    const dice = o.roll ? o.roll(() => rnd(s)) : Array.from({ length: n }, () => rnd(s)); // o.roll: own dice, e.g. reroll an injury already taken
    const sum = dice.reduce((a, d) => a + d, 0);
    const div = o.dice.div || 0;
    const plus = Math.round(+o.dice.plus || 0); // bonus (or malus) on top, e.g. the dice tool
    const total = (div ? (o.dice.up === false ? Math.floor : Math.ceil)(sum / div) : sum) + plus;
    const pl = plus ? ` ${plus < 0 ? '−' : '+'} ${Math.abs(plus)}` : '';
    const label = o.label || 'SCHADEN', unit = o.unit ?? 'Schaden';
    const ci = o.critInjury;
    const hits = ci ? dice.filter((d) => d === ci.face).length : 0;
    const crit = !!ci && hits >= ci.count;
    const vd = o.verdict?.(total, dice) || null; // what the roll means, e.g. a death save passed or failed
    const formula = `${n}W${s}: ${dice.join(' + ')}${div ? ` = ${sum}, ÷ ${div} ${o.dice.up === false ? 'abgerundet' : 'aufgerundet'}` : ''}${pl ? `${pl} Bonus` : ''}`;
    const out = `${o.title}: ${total}${unit ? ' ' + unit : ''}${crit ? ` – ${ci.name}` : ''}${vd ? ` – ${vd.head}` : ''}${o.note ? ` · ${o.note}` : ''}${o.page ? ` · Regeln S. ${o.page}` : ''}`;
    const res = `${total}${unit ? ' ' + unit : ''}${crit ? ` – ${ci.name}` : ''}${vd ? ` – ${vd.head}` : ''}`;
    return { kind: 'dice', n, s, dice, sum, div, pl, total, label, unit, ci, hits, crit, vd, formula, out, res, cls: vd ? (vd.ok ? 'hot' : 'bad') : crit ? 'hot' : '' };
  }
  /** Every roll goes to the roll log (event 'cg-roll'), and to o.onLog, e.g. the NetMode log. */
  function record(o, r) {
    const e = { t: Date.now(), title: o.title, total: r.total, formula: r.formula, res: r.res, text: r.out, cls: r.cls, next: o.next || null };
    try { o.onLog?.(e); } catch (err) { console.warn(err); }
    document.dispatchEvent(new CustomEvent('cg-roll', { detail: e }));
  }

  /* ---------- the check ---------- */
  async function run(o) {
    if (!o) return;
    last = o;
    if (!animOn()) { // animation off: the roll only shows up in the log
      const r = o.dice ? calcDamage(o) : calcCheck(o);
      record(o, r);
      o.onResult?.(r.total, r.dice);
      return r;
    }
    if (!el) build();
    const my = ++token;
    fast = matchMedia('(prefers-reduced-motion: reduce)').matches;
    busy = true;
    el.hidden = false;
    el.className = 'ck';
    q('.ck-term').className = 'ck-term';
    q('.ck-log').textContent = '';
    q('.ck-id').textContent = `0x${hex(6)}`;
    q('.ck-dice').innerHTML = '<div class="ck-die"><small>W10</small><b>?</b></div><div class="ck-die ck-die2" hidden><small>W10</small><b>?</b></div>';
    q('.ck-total b').textContent = '--';
    q('.ck-total small').textContent = 'ERGEBNIS';
    q('.ck-dice').classList.remove('many');
    q('.ck-formula').textContent = '';
    q('.ck-crit').hidden = true;
    q('.ck-dv').innerHTML = '';
    q('.ck-out').textContent = '';
    const nx = q('[data-ck="next"]');
    nx.hidden = !o.next;
    if (o.next) nx.innerHTML = `${esc(o.next.label)}${o.next.key ? ` <kbd>${esc(o.next.key.toUpperCase())}</kbd>` : ''}`;
    q('[data-ck="again"]').focus({ preventScroll: true });
    startRain();
    if (o.dice) return damage(o, my);

    const r = calcCheck(o);
    const { d1, d2, base, total } = r;
    try {
      await type(`> jack-in ${hex(4)}:${hex(4)} … verbunden`, 'dim', my);
      await type(`> ziel: ${o.title}`, 'hot', my);
      for (const p of o.parts) await type(`> lade ${dots(p.label, p.value)}`, '', my);
      await type(`> basis ${'.'.repeat(28)} ${base}`, 'hot', my);
      await type('> entschlüssle W10 …', 'dim', my);
      q('.ck-term').classList.add('spin');
      await decrypt(q('.ck-die b'), d1, 750, my, true);
      q('.ck-term').classList.remove('spin');
      if (d2 != null) {
        const good = r.good, c = r.c;
        q('.ck-term').classList.add(good ? 'crit-hi' : 'crit-lo');
        await type(`> !! ${r.critName.toUpperCase()} !! zweiter W10 ${good ? 'addiert' : 'abgezogen'}`, good ? 'hot' : 'bad', my);
        const box = q('.ck-crit');
        box.hidden = false;
        box.className = `ck-crit ${good ? 'hi' : 'lo'}`;
        box.innerHTML = `<b>${esc(c?.name || '')}</b>${c?.text ? ` <span>${esc(c.text)}</span>` : ''}`;
        q('.ck-die2').hidden = false;
        await decrypt(q('.ck-die2 b'), (good ? '+' : '−') + d2, 650, my, true);
      }
      await type(`> summe ${'.'.repeat(28)} ${total}`, 'hot', my);
      q('.ck-formula').textContent = r.formula;
      await decrypt(q('.ck-total b'), total, 500, my, true);
      q('.ck-term').classList.add('done');

      // difficulty ladder: a check succeeds when it beats the value
      const ol = q('.ck-dv');
      for (const d of o.dv || []) {
        const ok = total > d.dv;
        const li = document.createElement('li');
        li.className = ok ? 'ok' : 'no';
        li.title = d.desc || '';
        li.innerHTML = `<span>SG ${d.dv}</span><b>${esc(d.name)}</b><i>${ok ? (o.dvHit || 'GESCHAFFT') : '—'}</i>`;
        ol.appendChild(li);
        await sleep(70, my);
      }
      q('.ck-out').textContent = r.out;
      record(o, r);
      o.onResult?.(total);
    } catch (e) {
      if (e !== STOP) throw e;
    } finally {
      if (my === token) busy = false;
    }
  }
  /** Damage roll: n dice, critical injury when enough of them show the given face. */
  async function damage(o, my) {
    const r = calcDamage(o);
    const { n, s, dice, div, pl, total, label, ci, hits, crit, vd } = r;
    q('.ck-dice').innerHTML = dice.map(() => `<div class="ck-die sm"><small>W${s}</small><b>?</b></div>`).join('');
    q('.ck-dice').classList.add('many');
    try {
      await type(`> jack-in ${hex(4)}:${hex(4)} … verbunden`, 'dim', my);
      await type(`> ziel: ${o.title}`, 'hot', my);
      await type(`> lade würfel ${'.'.repeat(22)} ${n}W${s}${div ? '/' + div : ''}${pl.replace(/ /g, '')}`, '', my);
      await type('> entschlüssle …', 'dim', my);
      q('.ck-term').classList.add('spin');
      const boxes = [...el.querySelectorAll('.ck-dice b')];
      await Promise.all(boxes.map((b, i) => decrypt(b, dice[i], 450 + i * 120, my, true)));
      boxes.forEach((b, i) => b.parentElement.classList.toggle('six', !!ci && dice[i] === ci.face));
      q('.ck-term').classList.remove('spin');
      if (crit) {
        q('.ck-term').classList.add('crit-hi');
        await type(`> !! ${ci.name.toUpperCase()} !! ${hits}× ${ci.face}`, 'hot', my);
        const box = q('.ck-crit');
        box.hidden = false;
        box.className = 'ck-crit hi';
        box.innerHTML = `<b>${esc(ci.name)}</b> <span>${esc(ci.text || '')}</span>`;
      }
      await type(`> ${label.toLowerCase()} ${'.'.repeat(Math.max(2, 33 - label.length))} ${total}`, 'hot', my);
      q('.ck-total small').textContent = label;
      q('.ck-formula').textContent = r.formula;
      await decrypt(q('.ck-total b'), total, 450, my, true);
      q('.ck-term').classList.add('done');
      if (vd) {
        q('.ck-term').classList.add(vd.ok ? 'crit-hi' : 'crit-lo');
        await type(`> ${vd.head.toLowerCase()}`, vd.ok ? 'hot' : 'bad', my);
        const box = q('.ck-crit');
        box.hidden = false;
        box.className = `ck-crit ${vd.ok ? 'hi' : 'lo'}`;
        box.innerHTML = `<b>${esc(vd.head)}</b>${vd.text ? ` <span>${esc(vd.text)}</span>` : ''}`;
      }
      q('.ck-out').textContent = r.out;
      record(o, r);
      o.onResult?.(total, dice);
    } catch (e) {
      if (e !== STOP) throw e;
    } finally {
      if (my === token) busy = false;
    }
  }
  /** The follow-up roll offered after a check, e.g. damage after an attack. */
  function follow() {
    const n = last?.next;
    if (!n) return;
    fast = true;
    n.run();
  }
  function close() {
    token++;
    busy = false;
    cancelAnimationFrame(raf);
    if (el) el.hidden = true;
  }
  /** A page with a switch #diceAnimToggle (System menu) can turn the animation off; it logs its rolls itself. */
  function wireToggle() {
    const tg = document.getElementById('diceAnimToggle');
    if (!tg) return;
    quietOk = true;
    tg.checked = animOn();
    tg.addEventListener('change', () => { setAnim(tg.checked); document.dispatchEvent(new CustomEvent('cg-anim', { detail: tg.checked })); });
  }
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireToggle); else wireToggle(); }
  root.CgCheck = { run, close, animOn, setAnim };
})(typeof window !== 'undefined' ? window : globalThis);
