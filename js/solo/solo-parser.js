/* Single Player Mode – table parser.
 * Turns positioned text items (from pdf.js) into roll tables.
 * No table content lives in this file: everything comes from the user's PDF.
 * Works in the browser (window.SoloParser) and in Node (module.exports). */
(function (root) {
  'use strict';

  const DICE_RE = /^(\d*)d(\d+)$/i;
  const KEY_RE = /^\d+(?:\s*[–-]\s*\d+)?\+?$/;

  function prep(items) {
    const seen = new Map();
    const out = [];
    for (const i of items) {
      const s = i.s.replace(/\s+/g, ' ');
      if (!s.trim()) continue;
      const k = s + '|' + Math.round(i.x) + '|' + Math.round(i.y);
      // decorative pull quotes are rendered twice: keep one copy, flagged
      if (seen.has(k)) { seen.get(k).dup = true; continue; }
      const it = { s, x: i.x, y: i.y, w: i.w, h: i.h, dup: false };
      seen.set(k, it);
      out.push(it);
    }
    out.sort((a, b) => a.y - b.y || a.x - b.x);
    return out;
  }

  // group into visual lines (same baseline ± 2.5pt)
  function lines(items) {
    const ls = [];
    for (const it of items) {
      let l = null;
      for (let j = ls.length - 1; j >= 0 && j >= ls.length - 4; j--) {
        if (Math.abs(ls[j].y - it.y) <= 2.5) { l = ls[j]; break; }
      }
      if (l) l.items.push(it); else ls.push({ y: it.y, items: [it] });
    }
    for (const l of ls) l.items.sort((a, b) => a.x - b.x);
    return ls;
  }

  // join pieces of text that may be split mid-word
  function joinText(items) {
    const srt = items.slice().sort((a, b) => (Math.abs(a.y - b.y) > 2.5 ? a.y - b.y : a.x - b.x));
    let s = '', prev = null;
    for (const it of srt) {
      if (prev) {
        const newLine = Math.abs(it.y - prev.y) > 2.5;
        if (newLine) {
          if (/[A-Za-z]-$/.test(s) && /^[a-z]/.test(it.s)) s = s.slice(0, -1);
          else s += ' ';
        } else if (it.x - (prev.x + prev.w) > 1.2) s += ' ';
      }
      s += it.s;
      prev = it;
    }
    return tidy(s);
  }

  function tidy(s) {
    return s.replace(/\s+/g, ' ')
      .replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/\s*[–]\s*(?=\d)/g, (m) => m.trim())
      .trim();
  }

  const isBig = (it) => it.h >= 13 && it.h <= 15.5;
  const isSmall = (it) => it.h >= 9 && it.h <= 10.6;

  /* Headings are set in a small-caps face: capitals at ~14pt, the rest at ~10pt.
   * Table titles start with an "X" ornament. A line can hold two headings. */
  function headings(ls) {
    const out = [];
    for (const l of ls) {
      // split the line into horizontal segments first (two columns per page)
      const chunks = [];
      for (const it of l.items) {
        const c = chunks[chunks.length - 1];
        const p = c && c[c.length - 1];
        if (!c || it.x - (p.x + p.w) > 25) chunks.push([it]); else c.push(it);
      }
      for (const its of chunks) headingSegs(its, l.y, out);
    }
    return out;
  }

  function headingSegs(its, y, out) {
    {
      if (!its.some(isBig) || its.some((i) => i.dup)) return;
      if (its.some((i) => !isBig(i) && !isSmall(i))) return;
      if (!its.some(isSmall) && !(its.length >= 2 && its[0].s === 'X')) return;
      let seg = null;
      const segs = [];
      const l = { y };
      for (let k = 0; k < its.length; k++) {
        const it = its[k];
        const gap = seg ? it.x - (seg.last.x + seg.last.w) : 0;
        const ornament = it.s === 'X' && isBig(it) && its[k + 1] && its[k + 1].x - (it.x + it.w) > 3;
        if (!seg || ornament || gap > 25) {
          seg = { x: it.x, y: l.y, table: false, parts: [], last: it };
          segs.push(seg);
        }
        if (ornament) { seg.table = true; seg.last = it; continue; }
        seg.parts.push(it);
        seg.last = it;
      }
      for (const sg of segs) {
        if (!sg.parts.length) continue;
        let s = smallCaps(sg.parts);
        if (s.length < 2 || !/[A-Za-z]/.test(s)) continue;
        const continued = /continued/i.test(s);
        s = s.replace(/\s*[-–]\s*continued\s*(?=\))/i, '').replace(/\s*\(continued\)\s*/i, ' ').trim();
        out.push({ title: s, x: sg.x, y: sg.y, table: sg.table, continued });
      }
    }
  }

  /* Rebuild proper casing from the small-caps rendering: a big glyph that starts
   * a text item is a capital; everything else is lower case. Words with two or
   * more capitals are acronyms (NPCs, ICE). */
  function smallCaps(parts) {
    const chars = [];
    let prev = null;
    for (const p of parts) {
      if (prev && p.x - (prev.x + prev.w) > 2) chars.push({ c: ' ' });
      [...p.s].forEach((c, k) => chars.push({ c, cap: isBig(p) && k === 0 && /[A-Za-z]/.test(c), big: isBig(p) }));
      prev = p;
    }
    let out = '', word = [];
    const flush = () => {
      if (!word.length) return;
      const caps = word.filter((w) => w.cap).length;
      const bigRun = word.length > 1 && word.every((w) => w.big);
      if (caps >= 2 || bigRun) {
        out += word.map((w, k) => (k === word.length - 1 && w.c.toLowerCase() === 's' && !w.big && k > 1 ? 's' : w.c.toUpperCase())).join('');
      } else {
        out += word.map((w, k) => (k === 0 ? w.c.toUpperCase() : w.c.toLowerCase())).join('');
      }
      word = [];
    };
    for (const ch of chars) {
      if (/[A-Za-z’']/.test(ch.c)) word.push(ch);
      else { flush(); out += ch.c; }
    }
    flush();
    return out.replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
      .replace(/\b(And|Or|Of|To|The|By|On|In|A|An|For)\b/g, (m, w, i) => (i === 0 ? m : m.toLowerCase())).trim();
  }

  function parseKey(s) {
    const t = s.replace(/\s+/g, '').replace(/[—-]/g, '–');
    let m = t.match(/^(\d+)–(\d+)$/);
    if (m) return [+m[1], +m[2]];
    m = t.match(/^(\d+)\+?$/);
    if (m) return [+m[1], +m[1]];
    return null;
  }

  /* Find dice header rows, i.e. "1d100  Verb  1d100  Verb …". */
  function headerBlocks(ls) {
    const blocks = [];
    for (const l of ls) {
      const its = l.items;
      const dice = its.filter((i) => DICE_RE.test(i.s.trim()) && i.h >= 10 && i.h <= 12.5);
      if (!dice.length) continue;
      // a header row consists of dice tokens and short labels only
      if (its.some((i) => i.s.length > 40)) continue;
      const di = dice.map((d) => its.indexOf(d));
      if (its.indexOf(dice[0]) !== 0) continue;
      for (let k = 0; k < dice.length; k++) {
        const from = di[k] + 1, to = k + 1 < dice.length ? di[k + 1] : its.length;
        const labels = [];
        for (const i of its.slice(from, to)) {
          if (parseKey(i.s) || i.h > 12.5 || i.dup || (labels.length && i.x - (labels[labels.length - 1].x + labels[labels.length - 1].w) > 120)) break;
          labels.push(i);
        }
        if (!labels.length) continue;
        const m = dice[k].s.trim().match(DICE_RE);
        blocks.push({
          dice: { n: +(m[1] || 1), s: +m[2], label: dice[k].s.trim() },
          x: dice[k].x, y: l.y, line: l, items: [dice[k], ...labels],
          labels: labels.map((i) => ({ x: i.x, s: i.s.trim() })),
        });
      }
    }
    return blocks;
  }

  function parsePage(items, pageNo, pageW) {
    const its = prep(items);
    const ls = lines(its);
    const heads = headings(ls);
    const blocks = headerBlocks(ls);
    const headerItems = new Set(blocks.flatMap((b) => b.items));

    // pass 1: key column & vertical extent of every block
    for (const b of blocks) {
      const keyMaxX = b.labels[0].x - 3;
      const stops = heads.filter((h) => h.y > b.y + 2 && h.x < keyMaxX + 30 && h.x + 200 > b.x).map((h) => h.y);
      const nextHdr = blocks.filter((o) => o !== b && o.y > b.y + 2 && Math.abs(o.x - b.x) < 30).map((o) => o.y);
      const limit = Math.min(...stops, ...nextHdr, Infinity);
      const keyItems = its.filter((i) => !i.dup && i.y > b.y + 4 && i.y < limit - 2 && i.x >= b.x - 8 && i.x < keyMaxX && /^[\d–—\s+-]+$/.test(i.s));
      // merge key fragments on the same line ("1" "–3")
      const keyLines = lines(keyItems).map((l) => ({ y: l.y, s: l.items.map((i) => i.s).join('') }));
      const keys = [];
      let lastY = b.y;
      for (const kl of keyLines) {
        const r = parseKey(kl.s);
        if (!r) break;
        if (kl.y - lastY > 75) break;
        keys.push({ y: kl.y, range: r, raw: tidy(kl.s) });
        lastY = kl.y;
      }
      b.keys = keys;
      b.keyItems = new Set(keyItems.filter((i) => keys.some((k) => Math.abs(k.y - i.y) <= 2.5)));
      b.limit = limit;
      b.endY = keys.length ? keys[keys.length - 1].y : b.y;
    }
    // pass 2: right edge = nearest block to the right that overlaps vertically
    for (const b of blocks) {
      const right = blocks.filter((o) => o !== b && o.x > b.x + 30 && o.y <= b.endY + 5 && o.endY >= b.y - 5).map((o) => o.x - 8);
      b.right = Math.min(...right, pageW + 1);
    }
    // pass 3: cells
    for (const b of blocks) {
      if (!b.keys.length) { b.rows = []; continue; }
      const cand = its.filter((i) =>
        !b.keyItems.has(i) && i.x >= b.x - 8 && i.x < b.right && i.y > b.y + 4 && i.y < b.limit - 2 &&
        i.h >= 9 && i.h <= 12.5 && !i.dup && !headerItems.has(i));
      const rows = b.keys.map((k) => ({ key: k, items: [] }));
      let tailY = b.endY;
      for (const i of cand) {
        // top-aligned rows: last key whose baseline is at/above this item
        let r = -1;
        for (let k = 0; k < rows.length; k++) if (rows[k].key.y <= i.y + 4) r = k;
        if (r < 0) { if (b.keys[0].y - i.y < 8) r = 0; else continue; }
        if (r === rows.length - 1 && i.y > b.endY + 4) {
          if (i.y - tailY > 16) continue; // wrapped lines only
          tailY = Math.max(tailY, i.y);
        }
        rows[r].items.push(i);
      }
      b.rows = rows.map((r) => {
        const cols = b.labels.map(() => []);
        for (const i of r.items) {
          let c = 0;
          for (let k = 0; k < b.labels.length; k++) if (b.labels[k].x <= i.x + 6) c = k;
          cols[c].push(i);
        }
        return { range: r.key.range, key: r.key.raw, cells: cols.map(joinText) };
      });
    }
    return { heads, blocks };
  }

  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  /* Parse the whole document. pages: [{ num, width, items:[{s,x,y,w,h}] }] */
  function parseDocument(pages) {
    const tables = [];
    const byKey = new Map();
    let section = '';
    let lastTable = null;
    let oracle = null, morale = null;

    for (const pg of pages) {
      const { heads, blocks } = parsePage(pg.items, pg.num, pg.width);
      const its = prep(pg.items);
      // special matrix tables (no dice header): Oracle & Morale
      for (const h of heads) {
        if (!h.table) continue;
        const n = norm(h.title);
        if (!oracle && /oracle/.test(n)) oracle = parseOracle(its, h);
        if (!morale && /morale/.test(n)) morale = parseMorale(its, h);
      }

      const sortedHeads = heads.slice().sort((a, b) => a.y - b.y || a.x - b.x);
      let prevOnLine = null;
      for (const b of blocks.sort((p, q) => p.y - q.y || p.x - q.x)) {
        if (!b.rows || !b.rows.length) { prevOnLine = null; continue; }
        // title: nearest heading above in this column
        const own = sortedHeads.filter((h) => h.y < b.y && Math.abs(h.x - b.x) <= 16).pop();
        const sameLinePrev = prevOnLine && prevOnLine.y === b.y && prevOnLine.dice.label === b.dice.label;
        let title, sec;
        const secHead = sortedHeads.filter((h) => !h.table && h.y < b.y && h.x <= b.x + 16).pop();
        if (secHead) section = secHead.title;
        if (own && (!sameLinePrev || own !== prevOnLine.own)) {
          title = own.title;
          b.titleY = own.y; b.own = own;
        } else if (sameLinePrev) {
          title = prevOnLine.title; b.titleY = prevOnLine.titleY; b.own = prevOnLine.own;
        } else {
          const anyAbove = sortedHeads.filter((h) => h.y < b.y && h.x <= b.x + 16).pop();
          if (anyAbove) { title = anyAbove.title; b.titleY = anyAbove.y; }
          else if (lastTable) { title = lastTable.title; b.titleY = -1; }
          else continue;
        }
        sec = section;
        b.title = title;
        const labelSig = b.labels.map((l) => norm(l.s)).join('|');
        const key = norm(title) + '#' + b.dice.label + '#' + labelSig;
        let t = byKey.get(key);
        if (!t) {
          t = {
            id: '', title, section: sec, page: pg.num,
            dice: b.dice, columns: b.labels.map((l) => l.s), rows: [],
          };
          byKey.set(key, t);
          tables.push(t);
        }
        for (const r of b.rows) t.rows.push(r);
        lastTable = t;
        prevOnLine = b;
      }
    }

    // finalize: sort rows, drop blank templates, dedupe ids
    const ids = new Map();
    const out = [];
    for (const t of tables) {
      t.rows.sort((a, b) => a.range[0] - b.range[0]);
      t.rows = t.rows.filter((r, i, a) => !i || r.range[0] !== a[i - 1].range[0]);
      if (!t.rows.length) continue;
      // fill-in-the-blank templates ("Thing 1 (20%)")
      if (t.rows.filter((r) => /^\S+ \d+ \([\d.]+%\)/.test(r.cells[0])).length >= t.rows.length * 0.6) continue;
      const min = t.dice.n, max = t.dice.n * t.dice.s;
      const covered = new Set();
      for (const r of t.rows) for (let v = r.range[0]; v <= r.range[1]; v++) covered.add(v);
      let missing = 0;
      for (let v = min; v <= max; v++) if (!covered.has(v)) missing++;
      t.complete = missing === 0;
      t.missing = missing;
      let id = norm(t.title).replace(/ /g, '-') || 'table';
      if (ids.has(id)) { ids.set(id, ids.get(id) + 1); id += '-' + ids.get(id); } else ids.set(id, 1);
      t.id = id;
      out.push(t);
    }
    return { tables: out, oracle, morale };
  }

  /* Closed Question Oracle: a label column plus five d100 ranges per row. */
  function parseOracle(its, h) {
    const below = its.filter((i) => i.y > h.y + 4 && i.y < h.y + 160);
    const ls = lines(below);
    let header = null;
    const rows = [];
    for (const l of ls) {
      const ranges = l.items.filter((i) => parseKey(i.s));
      const text = l.items.filter((i) => !parseKey(i.s));
      if (!header) {
        if (!ranges.length && text.length >= 4) header = l.items.map((i) => ({ x: i.x, s: i.s.trim() }));
        continue;
      }
      if (ranges.length < 3) { if (rows.length) break; continue; }
      rows.push({ label: joinText(text), ranges: ranges.map((r) => ({ x: r.x, range: parseKey(r.s) })) });
    }
    if (!header || !rows.length) return null;
    const outcomes = header.slice(1).map((c) => c.s);
    const probs = rows.map((r) => {
      const res = [];
      for (const rg of r.ranges) {
        // nearest outcome column by x (ranges are centred under the label)
        let best = 0, bd = Infinity;
        header.slice(1).forEach((c, k) => {
          const d = Math.abs(rg.x - c.x);
          if (d < bd) { bd = d; best = k; }
        });
        res.push({ outcome: best, range: rg.range });
      }
      res.sort((a, b) => a.range[0] - b.range[0]);
      res.forEach((r, k) => { r.outcome = k; });
      return { label: r.label, results: res };
    });
    return { title: h.title, probability: header[0].s, outcomes, rows: probs };
  }

  /* Morale: multi-line description + "end fight" range + "keep fighting" range. */
  function parseMorale(its, h) {
    const below = its.filter((i) => i.y > h.y + 4 && i.y < h.y + 240 && i.h >= 9 && i.h <= 12.5);
    const ls = lines(below);
    if (!ls.length) return null;
    const header = ls[0].items.map((i) => ({ x: i.x, s: i.s.trim() }));
    if (header.length < 3) return null;
    const rangeLines = [];
    for (const l of ls.slice(1)) {
      const rs = l.items.filter((i) => parseKey(i.s) && i.x > header[1].x - 40);
      if (rs.length >= 2) rangeLines.push({ y: l.y, a: parseKey(rs[0].s), b: parseKey(rs[1].s) });
    }
    if (!rangeLines.length) return null;
    const desc = below.filter((i) => i.x < header[1].x - 40 && i.y > ls[0].y + 4);
    const rows = rangeLines.map((r) => ({ y: r.y, items: [], end: r.a, keep: r.b }));
    for (const i of desc) {
      let best = 0, bd = Infinity;
      rows.forEach((r, k) => { const d = Math.abs(r.y - i.y); if (d < bd) { bd = d; best = k; } });
      if (bd < 30) rows[best].items.push(i);
    }
    const last = rangeLines[rangeLines.length - 1].y;
    return {
      title: h.title,
      columns: header.map((c) => c.s),
      rows: rows.map((r) => ({ label: joinText(r.items), end: r.end, keep: r.keep })),
      _end: last,
    };
  }

  const api = { parseDocument, parsePage, headings, lines, prep, joinText, parseKey, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SoloParser = api;
})(typeof window !== 'undefined' ? window : globalThis);
