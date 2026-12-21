/* =========================================================
   Death saves ("Traumaproben") and critical injuries, shared by CHAR//GEN and SOLO//MODE.
   Every rule value comes from the user's own rulebook, read by cg-parser.js:
     info.deathSave   { n, die, stat, fail, step, hitStep, critBonus, page, text }
     info.critTables  { body|head: { title, page, dice, rows[{ roll, name, effect, quick, treat, base, mod{all,stats} }] } }
   Without that data (book not scanned again since this was added) nothing is rolled.

   State on a character or stat block: o.trauma = { pen, crits[{ loc, roll }], dead }
     pen    the penalty that grows with every save and every hit while mortally wounded;
            it falls back to 0 once the character is stabilised (1 HP or more again)
     crits  the critical injuries taken; their "base" raises the penalty for good, until healed
   Uses CgCheck (cg-check.js) for the rolls.
   ========================================================= */
(function (root) {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const LOC = { body: 'Körper', head: 'Kopf' };

  const rules = (info) => info?.deathSave || null;
  const tables = (info) => info?.critTables || {};
  const ready = (info) => !!(rules(info) && tables(info).body && tables(info).head);

  function state(o) {
    if (!o.trauma || typeof o.trauma !== 'object') o.trauma = { pen: +o.deathPen || 0, crits: [], dead: false };
    if (!Array.isArray(o.trauma.crits)) o.trauma.crits = [];
    delete o.deathPen;
    return o.trauma;
  }
  const row = (info, c) => tables(info)[c.loc]?.rows.find((r) => r.roll === c.roll) || null;
  /** The injuries taken, with their table rows. */
  const injuries = (o, info) => state(o).crits.map((c, i) => ({ ...c, i, row: row(info, c) })).filter((c) => c.row);
  /** Base penalty from the worst injuries ("Der Grundmalus für die Traumaprobe steigt um 1"). */
  const base = (o, info) => injuries(o, info).reduce((a, c) => a + (c.row.base || 0), 0);
  /** Everything added to the save roll right now. */
  const penalty = (o, info) => base(o, info) + (+state(o).pen || 0);
  /** Check penalties of the injuries: "–2 auf alle Aktionen", "BEW –4 (Minimum 1)". */
  function mods(o, info) {
    const out = { all: 0, stats: {}, list: [] };
    for (const c of injuries(o, info)) {
      const m = c.row.mod || {};
      if (!m.all && !Object.keys(m.stats || {}).length) continue;
      out.all += m.all || 0;
      for (const [k, v] of Object.entries(m.stats || {})) out.stats[k] = (out.stats[k] || 0) + v;
      out.list.push({ name: c.row.name, all: m.all || 0, stats: m.stats || {} });
    }
    return out;
  }
  /** Head hits multiplied by more than 2 ("… mit 3 statt mit 2"), or null. */
  function headMult(o, info) {
    for (const c of injuries(o, info)) {
      const m = c.row.effect.match(/Kopf multiplizieren[^.]*?mit (\d+) statt mit (\d+)/);
      if (m) return +m[1];
    }
    return null;
  }
  /** Back to 1 HP or more: the running penalty is gone, the base from the injuries stays. */
  function stabilise(o) { const s = state(o); s.pen = 0; }
  /** Hit while mortally wounded: the penalty rises (and a critical injury follows). */
  function hit(o, info) { const s = state(o); s.pen = (+s.pen || 0) + (rules(info)?.hitStep || 0); }

  /** Roll a death save. value: the save value (the stat, KRA in the German book). */
  function roll(o, { info, value, title, page, onDone }) {
    const R = rules(info);
    if (!R || typeof CgCheck === 'undefined') return false;
    let pen = penalty(o, info); // read again at every roll ("Nochmal" in the dialog rolls the next save)
    CgCheck.run({
      title, dice: { n: R.n, s: R.die }, label: 'TRAUMAPROBE', unit: '', page,
      note: `${R.n}W${R.die}${pen ? ` + Malus ${pen}` : ''} muss unter ${R.stat} ${value} liegen, eine ${R.fail} scheitert immer`,
      verdict: (v, dice) => {
        pen = penalty(o, info);
        const nat = dice.length === 1 ? dice[0] : v;
        const ok = nat !== R.fail && v + pen < value;
        return { ok, head: ok ? 'Am Leben' : 'Traumaprobe gescheitert', text: nat === R.fail ? `Eine ${R.fail} scheitert immer.` : `${v}${pen ? ` + ${pen} = ${v + pen}` : ''} ${ok ? 'liegt unter' : 'liegt nicht unter'} ${value}.${ok ? ` Nächste Probe mit +${R.step} mehr.` : ''}` };
      },
      onResult: (v, dice) => {
        const nat = dice?.length === 1 ? dice[0] : v;
        const ok = nat !== R.fail && v + pen < value;
        const s = state(o);
        s.pen = (+s.pen || 0) + R.step;
        if (!ok) s.dead = true;
        onDone?.(ok, v, pen);
      },
    });
    return true;
  }

  /** Roll on a critical injury table (2W6), rerolling injuries the character already has. */
  function rollCrit(o, { info, loc, title, page, onDone }) {
    const T = tables(info)[loc];
    if (!T || typeof CgCheck === 'undefined') return false;
    const have = new Set(state(o).crits.filter((c) => c.loc === loc).map((c) => c.roll));
    if (have.size >= T.rows.length) { onDone?.(null); return false; }
    let picked = null;
    CgCheck.run({
      title, dice: T.dice, label: 'VERLETZUNG', unit: '', page,
      roll: (d) => { let r; for (let k = 0; k < 200; k++) { r = Array.from({ length: T.dice.n }, d); if (!have.has(r.reduce((a, x) => a + x, 0))) break; } return r; },
      verdict: (v) => { picked = T.rows.find((r) => r.roll === v); return picked ? { ok: false, head: picked.name, text: picked.effect } : null; },
      onResult: (v) => {
        if (!picked) return;
        state(o).crits.push({ loc, roll: v });
        onDone?.(picked, rules(info)?.critBonus || 0);
      },
    });
    return true;
  }
  function add(o, loc, roll) {
    const s = state(o);
    if (!s.crits.some((c) => c.loc === loc && c.roll === roll)) s.crits.push({ loc, roll });
  }
  function remove(o, i) { state(o).crits.splice(i, 1); }

  /** The injury list (and, unless print, the controls). act: prefix of the data-act names. */
  function html(o, info, { act = 'tr', printed = (p) => p, extra = '', compact = false } = {}) {
    if (!ready(info)) return `<p class="cgn tr-miss">Traumaproben und Kritische Verletzungen brauchen die Tabellen aus dem Regelwerk: PDF bitte noch einmal scannen.</p>`;
    const list = injuries(o, info);
    const T = tables(info);
    const opts = (loc) => T[loc].rows.map((r) => `<option value="${loc}:${r.roll}">${r.roll} · ${esc(r.name)}</option>`).join('');
    return `<ul class="tr-list">${list.map((c) => `<li><b>${esc(c.row.name)}</b> <small>${LOC[c.loc]}${c.row.base ? ` · Traumaprobe +${c.row.base}` : ''}</small>
        ${compact ? '' : `<span>${esc(c.row.effect)}</span><em>Schnelllösung: ${esc(c.row.quick || '–')} · Behandlung: ${esc(c.row.treat || '–')}</em>`}
        <button class="mini" data-act="${act}-del" data-i="${c.i}" title="Verletzung geheilt: entfernen">×</button></li>`).join('')
      || '<li class="muted">Keine Kritischen Verletzungen.</li>'}</ul>
      <div class="frow wrap tr-ctl"><button class="btn" data-act="${act}-crit" data-loc="body" title="2W6 auf „${esc(T.body.title)}“ (S. ${printed(T.body.page)})">Krit. Körper</button>
        <button class="btn" data-act="${act}-crit" data-loc="head" title="2W6 auf „${esc(T.head.title)}“ (S. ${printed(T.head.page)})">Krit. Kopf</button>
        <select class="field sm" data-act-change="${act}-add" aria-label="Kritische Verletzung von Hand eintragen"><option value="">+ eintragen …</option>
          <optgroup label="${LOC.body}">${opts('body')}</optgroup><optgroup label="${LOC.head}">${opts('head')}</optgroup></select>${extra}</div>`;
  }

  root.CgTrauma = { rules, tables, ready, state, injuries, base, penalty, mods, headMult, stabilise, hit, roll, rollCrit, add, remove, html, LOC };
})(typeof window !== 'undefined' ? window : globalThis);
