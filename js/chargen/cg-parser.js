/* =========================================================
   CHAR//GEN – reads the character creation chapter of the user's own
   German Cyberpunk RED core rulebook PDF (text layer via pdf.js).
   Nothing from the book is shipped: tables are rebuilt at runtime.

   Output:
     roles[]    { name, key, ability, stats[10][10], skills[], weapons[], outfit[], cyber{items,loss,emp}, lifepath[] }
     lifepath[] general lifepath tables in book order
     skillAtt   { skill name -> STAT }
   A table: { id, page, title, intro, dice, columns[], rows[{ key, range[], cells[] }], perColumn, minus }
   ========================================================= */
(function (root) {
  'use strict';

  const STATS = ['INT', 'REF', 'GES', 'TCH', 'COO', 'WIL', 'GLK', 'BEW', 'KRA', 'EMP'];
  const KEY_RE = /^(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?$/;
  const WATERMARK = /\(Order\s*#\s*\d+\)/i; // personalised footer of the PDF – never read

  const letters = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
  const tidy = (s) => String(s).replace(/\s+/g, ' ').replace(/(\p{Ll})- (?!(?:oder|und|bzw)\b)(\p{Ll})/gu, '$1$2').replace(/ ([,.:;!?)])/g, '$1').replace(/\( /g, '(').trim();

  /* ---------- page items ---------- */
  async function pageItems(page) {
    const tc = await page.getTextContent();
    const vp = page.getViewport({ scale: 1 });
    const seen = new Set();
    const items = [];
    for (const i of tc.items) {
      if (!i.str || !i.str.trim() || WATERMARK.test(i.str)) continue;
      const it = { o: items.length, s: i.str, x: i.transform[4], y: vp.height - i.transform[5], w: i.width, h: Math.round(i.height), f: i.fontName };
      const k = it.s + '|' + Math.round(it.x) + '|' + Math.round(it.y);
      if (seen.has(k)) continue; // doubled shadow text
      seen.add(k);
      items.push(it);
    }
    items.sort((a, b) => a.y - b.y || a.x - b.x);
    return { items, width: vp.width, height: vp.height };
  }
  function lines(items, tol = 2.5) {
    const out = [];
    for (const it of items) {
      const l = out.find((L) => Math.abs(L.y - it.y) <= tol);
      if (l) l.items.push(it); else out.push({ y: it.y, items: [it] });
    }
    for (const l of out) l.items.sort((a, b) => a.x - b.x);
    return out.sort((a, b) => a.y - b.y);
  }
  const textOf = (its) => tidy(its.slice().sort((a, b) => (Math.abs(a.y - b.y) > 3 ? a.y - b.y : a.x - b.x)).map((i) => i.s).join(' '));

  /** Split a line into runs of items separated by wide gaps. */
  function segments(row) {
    const out = [];
    let cur = [], end = -1e9;
    for (const i of row.slice().sort((p, q) => p.x - q.x)) {
      if (cur.length && i.x - end > 20) { out.push(cur); cur = []; }
      cur.push(i);
      end = Math.max(end, i.x + i.w);
    }
    if (cur.length) out.push(cur);
    return out.map((c) => tidy(c.map((i) => i.s).join(' ')));
  }
  /** Text of a line starting at item a, stopping at a wide gap (side bar). */
  function lineFrom(items, a) {
    const row = items.filter((i) => Math.abs(i.y - a.y) < 3 && i.x >= a.x - 2).sort((p, q) => p.x - q.x);
    const out = [];
    let end = a.x;
    for (const i of row) {
      if (out.length && i.x - end > 20) break;
      out.push(i);
      end = Math.max(end, i.x + i.w);
    }
    return tidy(out.map((i) => i.s).join(' '));
  }

  /* ---------- headings "▶ … ◀" ---------- */
  function headings(items) {
    const out = [];
    for (const a of items.filter((i) => i.s.trim() === '▶')) {
      const close = items.filter((i) => i.s.trim() === '◀' && i.x > a.x && i.y >= a.y - 3 && i.y <= a.y + 30)
        .sort((p, q) => Math.round((p.y - a.y) / 6) - Math.round((q.y - a.y) / 6) || p.x - q.x)[0];
      let parts;
      if (close) {
        parts = items.filter((i) => i !== a && i !== close && !/[▶◀]/.test(i.s) && Math.abs(i.h - a.h) <= 1
          && i.y >= a.y - 3 && i.y <= close.y + 3 && i.x > a.x - 60 && i.x < close.x);
      } else {
        // small-caps heading without closing mark: "▶ r o C kster"
        parts = items.filter((i) => i !== a && !/[▶◀]/.test(i.s) && Math.abs(i.y - a.y) <= 6 && i.x > a.x && i.x < a.x + 260 && i.h >= 9);
      }
      if (!parts.length) continue;
      let text;
      if (close) text = textOf(parts);
      else {
        text = parts.sort((p, q) => p.x - q.x).map((p) => p.s).join('').replace(/\s+/g, '');
        text = text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
      }
      // readable form of a small-caps heading: a gap starts a word, the tall letters are capitals
      let nice = '';
      if (!close) {
        const wide = items.filter((i) => i !== a && !/[▶◀]/.test(i.s) && Math.abs(i.y - a.y) <= 6 && i.x > a.x && i.h >= 9).sort((p, q) => p.x - q.x);
        const tall = Math.max(...wide.map((q) => q.h));
        let end = -1e9;
        for (const p of wide) {
          if (nice && p.x - end > 30) break;
          if (nice && p.x - end > 2) nice += ' ';
          const big = p.h >= tall - 1;
          nice += big ? p.s.charAt(0).toUpperCase() + p.s.slice(1).toLowerCase() : p.s.toLowerCase();
          end = p.x + p.w;
        }
      }
      out.push({ text: tidy(text), nice: tidy(nice) || tidy(text), x: a.x, x2: close ? close.x : a.x + 200, y: a.y, small: !close });
    }
    return out;
  }

  /* ---------- dice tables ("Wurf" header) ---------- */
  function diceTables(pg, pageNo) {
    const { items, width } = pg;
    const heads = headings(items);
    const wurfs = items.filter((i) => i.s.trim() === 'Wurf' && i.h >= 9 && i.h <= 11);
    const tables = [];
    for (const W of wurfs) {
      const right = wurfs.filter((o) => o !== W && o.x > W.x + 40 && Math.abs(o.y - W.y) < 60).sort((p, q) => p.x - q.x)[0];
      const left = wurfs.filter((o) => o !== W && o.x < W.x - 40 && Math.abs(o.y - W.y) < 60).sort((p, q) => q.x - p.x)[0];
      const L = left ? W.x - 12 : 0, R = right ? right.x - 12 : width;
      const inReg = (i) => i.x >= L && i.x < R;
      const isKey = (i) => KEY_RE.test(i.s.trim()) && i.x >= W.x - 10 && i.x <= W.x + W.w + 8;
      // keys below the header
      const cand = items.filter((i) => inReg(i) && isKey(i) && i.y > W.y + 8 && i.h <= 11).sort((p, q) => p.y - q.y);
      const keys = [];
      for (const k of cand) {
        const m = k.s.trim().match(KEY_RE);
        const lo = +m[1], hi = +(m[2] || m[1]);
        const prev = keys[keys.length - 1];
        if (prev && (lo <= prev.hi || k.y - prev.it.y > 70)) break;
        if (!prev && k.y - W.y > 70) break;
        if (prev && Math.abs(k.y - prev.it.y) < 3) continue;
        keys.push({ it: k, lo, hi });
      }
      if (keys.length < 3) continue;
      const lastKeyY = keys[keys.length - 1].it.y;
      // a heading inside the key range ends the table
      const cut = heads.filter((h) => h.y > W.y && h.y < lastKeyY && h.x < R && h.x2 > L).sort((p, q) => p.y - q.y)[0];
      const ks = cut ? keys.filter((k) => k.it.y < cut.y) : keys;
      if (ks.length < 3) continue;
      // header columns
      const hdr = items.filter((i) => i !== W && inReg(i) && Math.abs(i.y - W.y) <= 12 && i.h <= 11 && !isKey(i) && i.x > W.x);
      const cols = [];
      for (const h of hdr.sort((p, q) => p.x - q.x)) {
        const c = cols.find((c) => h.x <= c.r + 4 && h.x + h.w >= c.l - 4);
        if (c) { c.l = Math.min(c.l, h.x); c.r = Math.max(c.r, h.x + h.w); c.its.push(h); } else cols.push({ l: h.x, r: h.x + h.w, its: [h] });
      }
      // a side bar (worked example) runs far beyond the table: drop such columns
      const yTop = W.y - 20, yBot = ks[ks.length - 1].it.y + 20;
      for (let ci = cols.length - 1; ci >= 0; ci--) {
        const c = cols[ci];
        const outside = items.filter((i) => Math.abs(i.x - c.l) <= 2.5 && i.h <= 11 && (i.y < yTop || i.y > yBot)
          && !/^\d{1,2}$/.test(i.s.trim()) && !STATS.includes(i.s.trim())).length;
        if (outside >= 4 && ci > 0) cols.splice(ci, 1);
      }
      if (!cols.length) continue;
      cols.sort((p, q) => p.l - q.l);
      const mid = (c) => (c.l + c.r) / 2;
      const bounds = cols.slice(1).map((c, i) => (mid(cols[i]) + mid(c)) / 2);
      const maxR = Math.max(...cols.map((c) => c.r));
      const keyR = Math.max(...ks.map((k) => k.it.x + k.it.w)) + 2;
      const gaps = ks.slice(1).map((k, i) => k.it.y - ks[i].it.y).sort((p, q) => p - q);
      const med = gaps[Math.floor(gaps.length / 2)] || 14;
      const rows = ks.map((k, i) => {
        const top = i ? (ks[i - 1].it.y + k.it.y) / 2 : k.it.y - med / 2;
        const bot = i < ks.length - 1 ? (k.it.y + ks[i + 1].it.y) / 2 : k.it.y + med / 2;
        const cells = cols.map(() => []);
        for (const it of items) {
          if (it.y < top || it.y >= bot || !inReg(it) || it.x < keyR || it.x > maxR + 25 || it.h > 11 || it.h < 8 || /[▶◀]/.test(it.s) || it === k.it) continue;
          let ci = bounds.findIndex((b) => it.x + it.w / 2 < b);
          if (ci < 0) ci = cols.length - 1;
          cells[ci].push(it);
        }
        return { key: k.lo === k.hi ? String(k.lo) : `${k.lo}–${k.hi}`, range: [k.lo, k.hi], cells: cells.map(textOf) };
      });
      // title: nearest heading above, overlapping the region
      const tl = W.x - 30, tr = maxR + 30;
      const head = heads.filter((h) => h.y < W.y && h.x2 > tl && h.x < tr && h.x < R).sort((p, q) => q.y - p.y)[0];
      // instruction "Wirf 1W10 …" between heading and table
      const instr = items.filter((i) => /^(Wirf|Wähle)/.test(i.s.trim()) && i.y < W.y && (!head || i.y > head.y) && i.x < tr && i.x + i.w > tl && i.x < R)
        .sort((p, q) => q.y - p.y)[0];
      const intro = instr ? lineFrom(items, instr) : '';
      const dm = intro.match(/(\d*)W(\d+)/);
      const hiKey = ks[ks.length - 1].hi;
      tables.push({
        id: `p${pageNo}-${Math.round(W.x)}-${Math.round(W.y)}`,
        page: pageNo,
        y: W.y, x: W.x,
        title: head ? head.text : '',
        smallTitle: head ? head.small : false,
        intro,
        dice: dm ? { n: +(dm[1] || 1), s: +dm[2] } : { n: 1, s: hiKey <= 6 ? 6 : 10 },
        columns: cols.map((c) => textOf(c.its)),
        rows: rows.filter((r) => r.cells.some(Boolean)),
        perColumn: /jede Spalte/i.test(intro),
        minus: +(intro.match(/ziehe\s+(\d+)\s+ab/i) || [])[1] || 0,
      });
    }
    return tables;
  }

  /* ---------- role grids (skills, weapons, outfit, cyberware) ---------- */
  function roleGrids(pg, roleOf) {
    const { items } = pg;
    const big = items.filter((i) => i.h >= 9.5 && i.h <= 11);
    const ls = lines(big);
    const grids = [];
    ls.forEach((l, li) => {
      const rs = l.items.filter((i) => roleOf(i.s.trim()));
      if (rs.length < 4 || rs.length !== l.items.length) return;
      const cols = rs.map((i) => ({ role: roleOf(i.s.trim()), c: i.x + i.w / 2 }));
      const bounds = cols.slice(1).map((c, i) => (cols[i].c + c.c) / 2);
      // sub header lines (within 32 px)
      const sub = ls.slice(li + 1).filter((m) => m.y - l.y <= 32);
      const subText = sub.map((m) => m.items.map((i) => i.s).join(' ')).join(' ');
      const kind = /Stufe/.test(subText) ? 'skills' : /Cyberware/.test(subText) ? 'cyber' : /Outfit/.test(subText) ? 'outfit' : /Waffen|Panzerung/.test(subText) ? 'weapons' : null;
      if (!kind) return;
      const startY = (sub.length ? sub[sub.length - 1].y : l.y) + 3;
      const nextHdr = ls.slice(li + 1).find((m) => m.y > startY && m.items.filter((i) => roleOf(i.s.trim())).length >= 4);
      const headAfter = headings(items).filter((h) => h.y > startY).sort((p, q) => p.y - q.y)[0];
      const endY = Math.min(nextHdr ? nextHdr.y - 3 : 1e9, headAfter ? headAfter.y - 3 : 1e9);
      // the grid ends at the first vertical gap > 45 px
      const ys = [...new Set(items.filter((i) => i.y >= startY && i.y < endY && i.h >= 8.5 && i.h <= 11).map((i) => Math.round(i.y)))].sort((p, q) => p - q);
      let stopY = endY;
      for (let k = 1; k < ys.length; k++) if (ys[k] - ys[k - 1] > 45) { stopY = ys[k] - 1; break; }
      const colItems = cols.map(() => []);
      for (const it of items) {
        if (it.y < startY || it.y >= stopY || it.h < 8.5 || it.h > 11) continue;
        const c = it.x + it.w / 2;
        if (c < cols[0].c - 80 || c > cols[cols.length - 1].c + 80) continue;
        let ci = bounds.findIndex((b) => c < b);
        if (ci < 0) ci = cols.length - 1;
        colItems[ci].push(it);
      }
      grids.push({ kind, cols: cols.map((c, i) => ({ role: c.role, items: colItems[i] })) });
    });
    return grids;
  }
  function skillsFrom(its) {
    const nums = its.filter((i) => /^\d{1,2}$/.test(i.s.trim()));
    const names = lines(its.filter((i) => !nums.includes(i)));
    const rows = nums.sort((p, q) => p.y - q.y).map((n) => ({ y: n.y, lvl: +n.s.trim(), parts: [] }));
    for (const l of names) {
      const t = tidy(l.items.map((i) => i.s).join(' '));
      if (!t || /^(Fertigkeit|Stufe)$/.test(t)) continue;
      let best = null;
      for (const r of rows) if (!best || Math.abs(r.y - l.y) < Math.abs(best.y - l.y)) best = r;
      if (best && Math.abs(best.y - l.y) <= 14) best.parts.push({ y: l.y, t });
    }
    const out = [];
    for (const r of rows.filter((x) => x.parts.length)) {
      const name = tidy(r.parts.sort((p, q) => p.y - q.y).map((p) => p.t).join(' '))
        .replace(/(\p{L})- (\p{Ll})/gu, '$1$2').replace(/ - /g, '').replace(/\/ /g, '/');
      if (out.some((o) => o.name === name)) break; // a worked example below the grid repeats skills
      out.push({ name, lvl: r.lvl });
    }
    return out;
  }
  const JOIN_END = /(\boder|\bfür|[,:/]|\bSehr|\bSchwere|\bLeichte|\bVerspiegelte|\bBasismunition|-)$/;
  const JOIN_START = /^(\p{Ll}|x\d|\(|oder\b|Pistole x|Gewehr x|Schrotpatrone x|Patrone x|Körperschutz|Kopfschutz|Musik|Sonnenbrille)/u;
  function itemsFrom(its) {
    const out = [];
    for (const l of lines(its)) {
      const t = tidy(l.items.map((i) => i.s).join(' '));
      if (!t) continue;
      const prev = out[out.length - 1];
      if (prev && (JOIN_END.test(prev) || JOIN_START.test(t))) out[out.length - 1] = tidy(prev.replace(/\/$/, '/') + (prev.endsWith('/') ? '' : ' ') + t);
      else out.push(t);
    }
    return out.map((t) => ((t.match(/\(/g) || []).length > (t.match(/\)/g) || []).length ? t + ')' : t));
  }

  /* ---------- vector shapes: cell fills and cell borders ----------
     The price lists are drawn as tables: a red header row, then rows that alternate between a
     tinted and a white background, each with its own cell borders. These shapes split the
     rows far more reliably than the text positions do. */
  async function pageShapes(page, OPS) {
    const ol = await page.getOperatorList();
    const H = page.getViewport({ scale: 1 }).height;
    const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
    const color = (a) => (typeof a[0] === 'string' ? a[0] : Array.from(a).slice(0, 3).map((v) => Math.round(+v)).join(','));
    const stack = [];
    let ctm = [1, 0, 0, 1, 0, 0], fill = '0,0,0', path = null;
    const fills = [], hl = [], vl = [];
    for (let i = 0; i < ol.fnArray.length; i++) {
      const fn = ol.fnArray[i], a = ol.argsArray[i];
      if (fn === OPS.save || fn === OPS.paintFormXObjectBegin) {
        stack.push([ctm, fill]);
        if (fn === OPS.paintFormXObjectBegin && a?.[0]) ctm = mul(ctm, a[0]);
      } else if (fn === OPS.restore || fn === OPS.paintFormXObjectEnd) {
        const s = stack.pop();
        if (s) [ctm, fill] = s;
      } else if (fn === OPS.transform) ctm = mul(ctm, a);
      else if (fn === OPS.setFillRGBColor) fill = color(a);
      else if (fn === OPS.constructPath) path = { ops: a[0], co: a[1], ctm };
      else if (path && (fn === OPS.fill || fn === OPS.eoFill || fn === OPS.stroke || fn === OPS.fillStroke || fn === OPS.closeStroke)) {
        const m = path.ctm, C = path.co;
        const boxes = [];
        let k = 0, cur = null;
        for (const op of path.ops) {
          if (op === OPS.rectangle) { boxes.push([C[k], C[k + 1], C[k] + C[k + 2], C[k + 1] + C[k + 3]]); k += 4; }
          else if (op === OPS.moveTo) { cur = [C[k], C[k + 1], C[k], C[k + 1]]; boxes.push(cur); k += 2; }
          else if (op === OPS.lineTo) { if (cur) { cur[0] = Math.min(cur[0], C[k]); cur[1] = Math.min(cur[1], C[k + 1]); cur[2] = Math.max(cur[2], C[k]); cur[3] = Math.max(cur[3], C[k + 1]); } k += 2; }
          else if (op === OPS.curveTo) k += 6;
          else if (op === OPS.curveTo2 || op === OPS.curveTo3) k += 4;
        }
        for (const [x0, y0, x1, y1] of boxes) {
          const xs = [m[0] * x0 + m[2] * y0 + m[4], m[0] * x1 + m[2] * y1 + m[4]];
          const ys = [H - (m[1] * x0 + m[3] * y0 + m[5]), H - (m[1] * x1 + m[3] * y1 + m[5])];
          const r = { x: Math.min(...xs), y: Math.min(...ys), w: Math.abs(xs[1] - xs[0]), h: Math.abs(ys[1] - ys[0]) };
          if (fn === OPS.stroke || fn === OPS.closeStroke) {
            if (r.h < 1.5 && r.w > 5) hl.push(r);
            else if (r.w < 1.5 && r.h > 5) vl.push(r);
          } else if (r.w > 4 && r.h > 4) fills.push({ ...r, c: fill });
        }
        path = null;
      }
    }
    return { fills, hl, vl };
  }
  const near = (a, b, d = 1.6) => Math.abs(a - b) <= d;
  /** Text of a table cell: lines top to bottom, hyphenation joined. */
  const cellText = (its) => tidy(its.slice().sort((a, b) => (Math.abs(a.y - b.y) > 3 ? a.y - b.y : a.x - b.x)).map((i) => i.s).join(' '))
    .replace(/(\p{L})- (\p{Lu})/gu, '$1-$2');

  /** Price lists drawn with cell shapes. Returns null when the page has no such header. */
  function gridTables(pg, sh, pageNo) {
    const out = [];
    const heads = headings(pg.items);
    for (const P of pg.items.filter((i) => /^Preis\b/.test(i.s.trim()))) {
      const cx = P.x + P.w / 2, cy = P.y;
      const hc = sh.fills.find((f) => cx >= f.x && cx <= f.x + f.w && cy >= f.y - 3 && cy <= f.y + f.h + 3);
      if (!hc) continue;
      // the header row: cells of the same height lined up next to each other
      const same = sh.fills.filter((f) => near(f.y, hc.y) && near(f.h, hc.h) && f.c === hc.c).sort((a, b) => a.x - b.x);
      const row = [hc];
      for (let f = same.indexOf(hc) - 1; f >= 0 && same[f].x + same[f].w >= row[0].x - 3; f--) row.unshift(same[f]);
      for (let f = same.indexOf(hc) + 1; f < same.length && same[f].x <= row[row.length - 1].x + row[row.length - 1].w + 3; f++) row.push(same[f]);
      if (row.length < 2) continue;
      const L = row[0].x, R = row[row.length - 1].x + row[row.length - 1].w, top = hc.y, hb = hc.y + hc.h;
      if (out.some((t) => near(t.L, L, 3) && near(t.top, top, 3))) continue;
      const inBox = (i, x1, x2, y1, y2) => i.x + i.w / 2 >= x1 && i.x + i.w / 2 <= x2 && i.y >= y1 && i.y <= y2;
      const cols = row.map((f) => ({ x1: f.x, x2: f.x + f.w, label: cellText(pg.items.filter((i) => inBox(i, f.x, f.x + f.w, top - 2, hb + 2))) }));
      // rows: the cell borders at the left edge, else the fills, top to bottom without a gap
      let segs = sh.vl.filter((v) => near(v.x, L, 2.5) && v.y >= hb - 2).map((v) => [v.y, v.y + v.h]);
      if (segs.length < 2) segs = sh.fills.filter((f) => near(f.x, L, 2.5) && f.y >= hb - 2 && f !== hc).map((f) => [f.y, f.y + f.h]);
      segs.sort((a, b) => a[0] - b[0]);
      const bands = [];
      for (const s of segs) {
        const last = bands[bands.length - 1];
        if (last && s[0] < last[1] - 2) { last[1] = Math.max(last[1], s[1]); continue; } // overlapping: same row
        if (last && s[0] - last[1] > 9) break; // the table ends
        if (!last && s[0] - hb > 9) break;
        bands.push([s[0], s[1]]);
      }
      const fillAt = (y) => sh.fills.find((f) => f.x <= L + 40 && f.x + f.w >= L + 40 && y >= f.y && y <= f.y + f.h);
      const rows = [];
      for (const [y1, y2] of bands) {
        const its = pg.items.filter((i) => inBox(i, L - 2, R + 2, y1 - 1, y2 + 1) && !/[▶◀]/.test(i.s));
        if (!its.length) continue;
        const cells = cols.map((c) => cellText(its.filter((i) => i.x + i.w / 2 >= c.x1 && i.x + i.w / 2 < c.x2)));
        const all = cellText(its);
        const f = fillAt((y1 + y2) / 2);
        const prev = rows[rows.length - 1];
        // "Alternative Feuermodi & Besonderheiten: …" bands belong to the row above them
        if (prev && /^Alternative\b/.test(all)) { prev.extra = all.replace(/^[^:]*:\s*/, ''); continue; }
        rows.push({ name: cells[0], cells, bg: f ? f.c : '', y: y1 });
      }
      const head = heads.filter((h) => h.y < top && top - h.y < 120 && h.x2 > L && h.x < R).sort((a, b) => b.y - a.y)[0];
      const example = pg.items.some((i) => /^Beispiel\b/.test(i.s.trim()) && i.y < top && top - i.y < 40 && i.x + i.w > L && i.x < R);
      if (rows.length) out.push({ page: pageNo, y: top, L, top, title: head ? head.nice : '', cols: cols.map((c) => c.label), rows, example });
    }
    return out;
  }

  /* ---------- price lists (weapons, armour, gear, fashion, cyberware) ----------
     A table whose header row ends in "Preis". Names sit in the header font in the first
     column; the other cells are matched to the header columns by their centre.
     Used for pages without cell shapes. */
  function priceTables(pg, pageNo) {
    const out = [];
    const heads = pg.items.filter((i) => /^Preis$/.test(i.s.trim()));
    for (const P of heads) {
      const hf = P.f;
      const hdr = pg.items.filter((i) => i.f === hf && Math.abs(i.y - P.y) <= 20);
      if (hdr.length < 3) continue;
      // header columns: cluster header items by their centre
      const cols = [];
      for (const h of hdr.slice().sort((a, b) => a.x - b.x)) {
        const c = h.x + h.w / 2;
        const col = cols.find((k) => Math.abs(k.c - c) < 28 || (h.x < k.x2 && h.x + h.w > k.x1));
        if (col) { col.items.push(h); col.x1 = Math.min(col.x1, h.x); col.x2 = Math.max(col.x2, h.x + h.w); col.c = (col.x1 + col.x2) / 2; } else cols.push({ c, x1: h.x, x2: h.x + h.w, items: [h] });
      }
      cols.sort((a, b) => a.c - b.c);
      cols.forEach((k) => { k.label = tidy(k.items.sort((a, b) => a.y - b.y || a.x - b.x).map((i) => i.s).join(' ')); });
      if (cols.length < 3) continue;
      const hBottom = Math.max(...hdr.map((h) => h.y));
      const left = Math.min(...hdr.map((h) => h.x)) - 14, right = Math.max(...hdr.map((h) => h.x + h.w)) + 30; // side bars stay out
      const priceCol = cols.find((k) => k.items.includes(P));
      const anchors = pg.items.filter((i) => i.y > hBottom + 4 && i.f !== hf && /Euro/.test(i.s) && i.x + i.w / 2 > priceCol.x1 - 40);
      // stop at the next table header below
      const nextHead = heads.filter((h) => h.y > P.y + 30).map((h) => h.y).sort((a, b) => a - b)[0] ?? Infinity;
      const rows = [];
      for (const a of anchors.filter((x) => x.y < nextHead - 20).sort((p, q) => p.y - q.y)) {
        if (rows.some((r) => Math.abs(r.y - a.y) < 14)) continue;
        rows.push({ y: a.y });
      }
      rows.forEach((r, k) => {
        const top = k ? (rows[k - 1].y + r.y) / 2 : hBottom + 4;
        const bot = k + 1 < rows.length ? (r.y + rows[k + 1].y) / 2 : r.y + 24;
        const band = pg.items.filter((i) => i.y > top && i.y <= bot && i.y < nextHead - 20 && i.x >= left && i.x <= right);
        // "Alternative Feuermodi & Besonderheiten: …" lines belong to the row above them
        const labels = band.filter((i) => i.f === hf && /^Alternative/.test(i.s.trim()));
        const label = labels.find((l) => l.y > r.y);
        const body = band.filter((i) => !labels.some((l) => Math.abs(i.y - l.y) < 3));
        const vals = body.filter((i) => i.f !== hf);
        const firstVal = Math.min(...vals.map((i) => i.x), Infinity);
        r.name = tidy(body.filter((i) => i.f === hf && i.x < firstVal).sort((a, b) => a.y - b.y || a.x - b.x).map((i) => i.s).join(' '));
        r.cells = cols.map(() => []);
        for (const v of vals) {
          const c = v.x + v.w / 2;
          let best = 1, d = Infinity;
          cols.forEach((k, ci) => { if (ci && Math.abs(k.c - c) < d) { d = Math.abs(k.c - c); best = ci; } });
          r.cells[best].push(v);
        }
        r.cells = r.cells.map((cs) => tidy(cs.sort((a, b) => a.y - b.y || a.x - b.x).map((i) => i.s).join(' ')));
        if (label) r.extra = tidy(band.filter((i) => Math.abs(i.y - label.y) < 3 && i.x > label.x).map((i) => i.s).join(' ').replace(/^:\s*/, ''));
      });
      const good = rows.filter((r) => r.name && r.name.length < 60);
      if (good.length >= 2) out.push({ page: pageNo, y: P.y, cols: cols.map((k) => k.label), rows: good.map((r) => ({ name: r.name, cells: r.cells, extra: r.extra })) });
    }
    return out;
  }

  /* ---------- fashion: a matrix of clothing styles × garments with prices ---------- */
  function fashionTable(pg, pageNo) {
    const priceLines = lines(pg.items.filter((i) => /^\d[\d.]*\s*Euro$/.test(i.s.trim()))).filter((l) => l.items.length >= 6);
    if (priceLines.length < 3) return null;
    const cols = priceLines[0].items.map((i) => i.x + i.w / 2);
    const x0 = Math.min(...priceLines[0].items.map((i) => i.x));
    const colOf = (i) => { const c = i.x + i.w / 2; let best = -1, d = 26; cols.forEach((x, k) => { if (Math.abs(x - c) < d) { d = Math.abs(x - c); best = k; } }); return best; };
    const top = priceLines[0].y;
    const hdr = pg.items.filter((i) => i.y < top - 12 && i.y > top - 80 && i.h <= 9 && colOf(i) >= 0);
    const garments = cols.map((_, k) => tidy(hdr.filter((i) => colOf(i) === k).sort((a, b) => a.y - b.y || a.x - b.x).map((i) => i.s).join(' ')).replace(/\s*-\s+(?=\p{Ll})/gu, ''));
    if (!garments.some((g) => /kleidung/i.test(g))) return null;
    const bottom = priceLines[priceLines.length - 1].y + 60;
    // left column: a bold style name opens a block, the lighter words below describe it
    const lab = pg.items.filter((i) => i.x >= x0 - 110 && i.x + i.w < x0 - 4 && i.y > top - 30 && i.y < bottom && !/Euro|\(/.test(i.s)).sort((a, b) => a.y - b.y);
    const boldF = lab.length ? lab.reduce((m, i) => (i.h > m.h ? i : m)).f : '';
    const blocks = [];
    let prevBold = false;
    for (const i of lab) {
      const bold = i.f === boldF;
      if (bold && !prevBold) blocks.push({ name: [], tags: [] });
      if (blocks.length) blocks[blocks.length - 1][bold ? 'name' : 'tags'].push(i.s.trim());
      prevBold = bold;
    }
    const rows = priceLines.map((l, k) => {
      const costs = pg.items.filter((i) => /^\(/.test(i.s.trim()) && i.y > l.y && i.y < l.y + 16);
      return {
        style: blocks[k] ? tidy(blocks[k].name.join(' ')).replace(/-\s+/g, '-') : '',
        tags: blocks[k] ? blocks[k].tags : [],
        prices: cols.map((_, c) => +((l.items.find((i) => colOf(i) === c)?.s || '').replace(/\D/g, '')) || null),
        costs: cols.map((_, c) => (costs.find((i) => colOf(i) === c)?.s || '').replace(/[()]/g, '')),
      };
    }).filter((r) => r.style);
    return rows.length ? { page: pageNo, garments, rows } : null;
  }

  /** Price list rows as typed items: weapons (skill, damage, magazine), armour (SW), cyberware (humanity loss),
      ammunition, programs and gear. The same item in the creation chapter and in the shopping chapter becomes
      one entry that keeps the longer description and every page it appears on. */
  function catalogItems(tables, info, skillAtt, flow) {
    const off = info.pageOffset || 0;
    const lists = (info.lists || []).map((l) => ({ ...l, pdf: l.page + off })).sort((a, b) => a.pdf - b.pdf);
    const modeL = lists.findIndex((l) => /^mode/i.test(l.name));
    const modeFrom = modeL >= 0 ? lists[modeL].pdf : Infinity, modeTo = modeL >= 0 && lists[modeL + 1] ? lists[modeL + 1].pdf - 1 : modeFrom + 5;
    const skills = Object.keys(skillAtt);
    const out = [];
    const byKey = new Map();
    let lastTitle = {};
    for (const t of tables) {
      const L = t.cols.map((c) => c.toLowerCase().replace(/\s*-\s*/g, ''));
      const col = (re) => L.findIndex((c) => re.test(c));
      const iPrice = col(/^preis/), iDmg = col(/schaden$|^schaden/), iSkill = col(/fertigkeit/), iMag = col(/magazin/), iRof = col(/^af$/), iHands = col(/hände/),
        iHide = col(/verbergen/), iSp = col(/schutzwert|\(sw\)/), iPen = col(/malus/), iDesc = col(/beschreibung|angaben|effekt/), iEx = col(/beispiel/),
        iHl = col(/^mv$/), iInst = col(/einbau/), iCls = col(/^klasse$/), iTp = col(/trefferpunkte/);
      const first = L[0] || '';
      if (iPrice < 0 || /^(sg|preis|stockwerke|höchster|typischer|w\d)/.test(first) || /dämon|dienstleist|therapie|bioforming|immobilie|zubehör/.test(first)) continue;
      if (col(/interface|netaktionen/) >= 0 || t.example) continue; // NET architecture, worked examples
      const cat = iDmg >= 0 || /^waffe/.test(first) ? 'weapon' : iSp >= 0 || iTp >= 0 ? 'armor' : iHl >= 0 || iInst >= 0 ? 'cyber' : /munition/.test(first) ? 'ammo'
        : t.page >= modeFrom && t.page <= modeTo ? 'mode' : 'gear';
      const kind = iCls >= 0 ? 'program' : /^droge/.test(first) ? 'drug' : /fahrzeug/.test(first) ? 'vehicle' : '';
      // a table that continues on the next page keeps the section title of the one before it
      const sig = L.join('|');
      const group = t.title || (lastTitle[sig] && t.page - lastTitle[sig].page <= 1 ? lastTitle[sig].title : '');
      lastTitle[sig] = { title: group, page: t.page };
      for (const r of t.rows) {
        let name = tidy(r.name.replace(/(\p{L})- (\p{Lu})/gu, '$1-$2').replace(/β\s*\(Sigma\)/, 'Σ (Sigma)'));
        name = name.replace(/^(\p{Lu}\p{Ll}{3,}) (\p{Ll}{4,})$/u, '$1$2'); // "Granat werfer"
        if (!name || name.length > 60 || /^(name|gegenstand)$/i.test(name)) continue;
        const c = (i) => (i >= 0 ? r.cells[i] || '' : '');
        const pm = c(iPrice).match(/(\d[\d.]*)\s*Euro(?:\s*\(([^)]+)\))?/);
        const it = { name, cat, page: t.page, pages: [t.page], price: pm ? +pm[1].replace(/\./g, '') : null, cost: pm?.[2] || '', desc: c(iDesc), descPage: c(iDesc) ? t.page : null };
        if (group) it.group = group;
        if (kind) it.kind = kind;
        if (iEx >= 0 && c(iEx)) it.alias = c(iEx).split(/\s*,\s*/).filter(Boolean);
        if (cat === 'weapon' && iDmg >= 0) {
          it.dmg = c(iDmg);
          it.rof = +c(iRof) || 1;
          it.hands = c(iHands);
          it.hide = /^ja/i.test(c(iHide));
          it.skill = c(iSkill) || skills.find((k) => letters(name).includes(letters(k).replace(/n$/, ''))) || '';
          const m = c(iMag).match(/^(\d+|—|–)?\s*\(([^)]+)\)/);
          if (m) { it.mag = +m[1] || 0; it.ammo = m[2]; }
          if (r.extra) it.extra = r.extra;
        }
        if (cat === 'armor') {
          it.sp = +(c(iSp).match(/\d+/) || [])[0] || 0;
          it.pen = c(iPen);
          if (iTp >= 0) { it.shield = +(c(iTp).match(/\d+/) || [])[0] || 0; it.slot = 'Schild'; }
        }
        if (cat === 'cyber') {
          const h = c(iHl).match(/(\d+)\s*(?:\(([^)]*)\))?/);
          if (h) { it.hl = +h[1]; it.hlRoll = h[2] || ''; } else it.hl = 0;
          it.inst = c(iInst);
        }
        if (kind === 'program') {
          // Programs: ANG/VER/ITG; Black ICE also WAH/TEM
          for (const [k, re] of [['atk', /^ang$/], ['def', /^ver$/], ['rez', /^itg$/], ['per', /^wah$/], ['spd', /^tem$/]]) {
            const v = c(col(re)).match(/^\d+/);
            if (v) it[k] = +v[0];
          }
          if (c(iCls)) it.cls = tidy(c(iCls).replace(/-\s+/g, '-'));
        }
        if (!it.desc && it.alias) it.desc = `Beispiele: ${it.alias.join(', ')}.`;
        const key = cat + ':' + letters(name.replace(/\s(und|oder)\s/g, ' '));
        const old = byKey.get(key);
        if (old) {
          if (!old.pages.includes(t.page)) old.pages.push(t.page);
          if (it.desc.length > (old.desc || '').length) { old.desc = it.desc; old.descPage = t.page; }
          for (const k of ['dmg', 'mag', 'ammo', 'extra', 'skill', 'hlRoll', 'inst', 'pen', 'group', 'cost', 'alias', 'cls']) if (!old[k] && it[k]) old[k] = it[k];
          for (const k of ['atk', 'def', 'rez', 'per', 'spd']) if (old[k] == null && it[k] != null) old[k] = it[k];
          if (old.price == null && it.price != null) old.price = it.price;
          continue;
        }
        byKey.set(key, it);
        out.push(it);
      }
    }
    describe(out, flow, tables, skillAtt);
    // Cyberdeck hardware: "Ein Cyberdeck mit …" / "Solange es in einem Cyberdeck eingebaut ist …"
    for (const it of out) {
      if (it.cat !== 'gear' || it.kind || !/^(Ein Cyberdeck mit|Solange es in einem Cyberdeck)/.test(it.desc || '')) continue;
      it.kind = 'hardware';
      const m = it.desc.match(/Nimmt (\d+) Hardware/);
      it.size = m ? +m[1] : 1;
    }
    // the complete price list repeats some cyberware as plain items: keep only the cyberware then
    const cyber = new Set(out.filter((x) => x.cat === 'cyber').map((x) => letters(x.name)));
    return out.filter((x) => !(x.cat === 'gear' && !x.desc && cyber.has(letters(x.name))));
  }

  /** Book text for catalog items: "▶ Name ◀ Preis: … text" blocks and "Name: text" paragraphs next to the lists. */
  function describe(items, flow, tables, skillAtt = {}) {
    // the same name can be gear and cyberware ("Audiorekorder"): running text describes the gear
    const byKey = new Map();
    for (const it of items) { const k = letters(it.name); if (!byKey.has(k) || byKey.get(k).cat === 'cyber') byKey.set(k, it); }
    const near = new Set();
    for (const t of tables) for (let p = t.page - 1; p <= t.page + 5; p++) near.add(p);
    const set = (it, text, page) => {
      text = cutStop(tidy(text).replace(/(\p{Ll}) - (\p{Ll})/gu, '$1$2'));
      if (text.length < 25 || text.length <= (it.desc || '').length) return;
      it.desc = text.length > 1600 ? cutStop(text.slice(0, 1600)) : text;
      it.descPage = page;
      if (!it.pages.includes(page)) it.pages.push(page);
    };
    // blocks under a heading that start with the price
    flow.forEach((txt, i) => {
      if (!near.has(i + 1)) return;
      for (const chunk of txt.split('▶').slice(1)) {
        const m = chunk.match(/^\s*(.{2,90}?)\s*◀?\s*Preis:\s*(.+)$/s);
        if (!m) continue;
        const it = byKey.get(letters(m[1]));
        if (!it) continue;
        const body = 'Preis: ' + m[2].split('◀')[0];
        const av = body.match(/Verfügbare Munitionsarten\s*:\s*([^.]+)\./);
        if (av) it.fits = tidy(av[1]);
        set(it, body, i + 1);
      }
    });
    // "Agent: Mit einer selbstanpassenden KI …" – the name of a catalog item followed by a colon
    const names = [...byKey.values()].filter((it) => it.cat !== 'cyber').map((it) => ({ it, re: new RegExp(`(?:^|[.!?)“]\\s+|\\s)(${[...it.name].map((ch) => (/\s/.test(ch) ? '\\s*' : ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:-\\s)?')).join('')})\\s*:\\s+(?=\\p{Lu})`, 'gu') }));
    flow.forEach((txt, i) => {
      if (!near.has(i + 1)) return;
      const hits = [];
      for (const { it, re } of names) {
        re.lastIndex = 0;
        const m = re.exec(txt);
        if (m) hits.push({ it, at: m.index + m[0].indexOf(m[1]), body: m.index + m[0].length });
      }
      hits.sort((a, b) => a.at - b.at);
      hits.forEach((h, k) => {
        const end = Math.min(k + 1 < hits.length ? hits[k + 1].at : txt.length, h.body + 1600, ...['▶'].map((c) => { const j = txt.indexOf(c, h.body); return j < 0 ? Infinity : j; }));
        set(h.it, txt.slice(h.body, end), i + 1);
      });
    });
    // exotic weapons without a damage column: take the values of the weapon type named in the text
    const types = items.filter((x) => x.cat === 'weapon' && x.dmg).sort((a, b) => b.name.length - a.name.length);
    for (const it of items.filter((x) => x.cat === 'weapon' && !x.dmg && x.desc)) {
      const ty = types.find((x) => letters(it.desc).includes(letters(x.name)));
      if (ty) for (const k of ['dmg', 'rof', 'skill', 'mag', 'ammo', 'hands']) if (it[k] == null || it[k] === '') it[k] = ty[k];
      // "Schrotflinte, die Brandpatronen verschießt. Wird mit der Fertigkeit Schwere Waffen abgefeuert."
      const fs = it.desc.match(/mit der Fertigkeit ([\p{L}/ ]+?) (?:abgefeuert|eingesetzt|benutzt|verwendet|statt)/u);
      if (fs && skillAtt[tidy(fs[1])]) it.skill = tidy(fs[1]);
      const d = it.desc.match(/\((\d+W6)[^)]*?AF\s*(\d)/);
      if (d) { it.dmg = d[1]; it.rof = +d[2]; }
    }
  }

  /* ---------- NPC stat blocks ("Wichte und Schläger") ----------
     Each block: a row "▶ INT ▶ REF …" with big numbers below, "▶ Trefferpunkte …", "▶ Armor" (weapons left,
     armor right), "▶ Fertigkeitsbasen", "▶ Cyberware & besondere Ausrüstung", the NPC's name in a big font.
     The book's layout file also holds an invisible English template layer ("Armor: Kevlar", "Flinte 5W6")
     in a 12 pt font; real content is set in 10 pt, so only that size is read for weapons, skills and gear. */
  const NPC_KEYS = [['int', 'INT'], ['ref', 'REF'], ['ges', 'GES'], ['tch', 'TCH'], ['coo', 'COO'], ['wil', 'WIL'], ['glk', 'GLK'], ['bew', 'BEW'], ['kra', 'KRA'], ['emp', 'EMP'],
    ['trefferpunkte', 'hp'], ['schwerverwundet', 'wound'], ['traumaprobe', 'death'], ['armor', 'armor'], ['panzerung', 'armor'],
    ['fertigkeits', 'skills'], ['cyberdeck', 'progs'], ['cyberware', 'gear']];
  const body = (i) => i.h >= 9 && i.h <= 11; // 10 pt running text
  /** Join items of one line, with a space only where there is a gap ("Panze" "r" "ung" → "Panzerung"). */
  function joinTight(its) {
    let out = '', end = -1e9;
    for (const i of its.slice().sort((a, b) => a.x - b.x)) {
      out += (out && i.x - end > 1.5 ? ' ' : '') + i.s.trim();
      end = Math.max(end, i.x + i.w);
    }
    return out;
  }
  const joinLines = (its) => tidy(lines(its, 4).map((l) => joinTight(l.items)).join(' ')).replace(/(\p{L})- (\p{Lu})/gu, '$1-$2');
  function npcMarkers(items) {
    const arrows = items.filter((i) => i.s.trim() === '▶');
    const out = [];
    for (const a of arrows) {
      const next = arrows.filter((b) => b !== a && Math.abs(b.y - a.y) < 3 && b.x > a.x).sort((p, q) => p.x - q.x)[0];
      const lab = [];
      let end = a.x + a.w;
      for (const i of items.filter((i) => i.h <= 8 && Math.abs(i.y - a.y) < 3 && i.x > a.x && (!next || i.x < next.x) && i.s.trim() !== '▶').sort((p, q) => p.x - q.x)) {
        if (i.x - end > 14) break;
        lab.push(i);
        end = Math.max(end, i.x + i.w);
      }
      const l = letters(lab.map((i) => i.s).join(''));
      const k = NPC_KEYS.find(([p]) => l === p || (p.length > 6 && l.startsWith(p)));
      if (k) out.push({ key: k[1], x: a.x, y: a.y, end });
    }
    return out;
  }
  const numVal = (s) => {
    const m = String(s).match(/(\d+)\s*(?:\((\d+)\))?/);
    return m ? { v: +m[1], alt: m[2] != null ? +m[2] : null } : null;
  };
  /** The big numbers under a row of labels, each under the label to its left. */
  function valuesBelow(items, row) {
    const y0 = row[0].y;
    const vals = items.filter((i) => i.h >= 16 && i.y > y0 && i.y <= y0 + 18);
    const out = {};
    for (const v of vals) {
      const cx = v.x + v.w / 2;
      const m = row.filter((r) => r.x <= cx).sort((a, b) => b.x - a.x)[0];
      if (m && !(m.key in out)) out[m.key] = numVal(v.s);
    }
    return out;
  }
  function npcSkills(text) {
    const out = [];
    for (const m of text.matchAll(/(\p{L}[^0-9]*?)\s*,?\s*(\d+)\s*(?:\((\d+)\))?\s*(?:,|$)/gu)) {
      const name = tidy(m[1].replace(/^[,\s]+/, ''));
      if (name) out.push({ name, v: +m[2], alt: m[3] != null ? +m[3] : null });
    }
    return out;
  }
  const splitList = (s) => {
    const out = [];
    let depth = 0, cur = '';
    for (const c of s) {
      if (c === '(') depth++;
      if (c === ')') depth = Math.max(0, depth - 1);
      if (c === ',' && !depth) { out.push(cur); cur = ''; } else cur += c;
    }
    out.push(cur);
    return out.map(tidy).filter(Boolean);
  };
  function npcBlocks(pg, pageNo) {
    const items = pg.items;
    const marks = npcMarkers(items);
    const starts = marks.filter((m) => m.key === 'INT').sort((a, b) => a.y - b.y);
    const out = [];
    starts.forEach((s, bi) => {
      const top = s.y - 4, bottom = starts[bi + 1] ? starts[bi + 1].y - 4 : pg.height;
      const inB = (y) => y >= top && y < bottom;
      const bm = marks.filter((m) => inB(m.y));
      const first = (k) => bm.find((m) => m.key === k);
      const rowOf = (m) => bm.filter((r) => Math.abs(r.y - m.y) < 3);
      const stats = {};
      for (const m of bm.filter((r) => STATS.includes(r.key))) if (!(m.key in stats)) Object.assign(stats, valuesBelow(items, rowOf(m)));
      for (const k of Object.keys(stats)) if (!STATS.includes(k)) delete stats[k];
      const hpM = first('hp') || first('wound') || first('death');
      const dv = hpM ? valuesBelow(items, rowOf(hpM)) : {};
      const armM = first('armor'), skM = first('skills'), gearM = first('gear'), progM = first('progs');
      const npc = { page: pageNo, y: s.y, stats, hp: dv.hp?.v ?? null, wound: dv.wound?.v ?? null, death: dv.death?.v ?? null, armor: null, weapons: [], skills: [], gear: [], programs: [] };
      if (STATS.filter((k) => stats[k] !== undefined).length < 8) return;

      // armor: the right column, from the label row down to "Körper"
      if (armM && skM) {
        const reg = items.filter((i) => i.y >= armM.y - 8 && i.y < skM.y - 3);
        const kopf = reg.filter((i) => i.s.trim() === 'Kopf').sort((a, b) => b.x - a.x)[0];
        const ax = kopf ? kopf.x - 8 : pg.width;
        if (kopf) {
          const col = reg.filter((i) => i.x >= ax);
          const sp = (lab) => {
            const l = col.find((i) => i.s.trim() === lab);
            if (!l) return null;
            const m = joinTight(col.filter((i) => i !== l && Math.abs(i.y - l.y) < 4)).match(/S[WP]\s*([\d ]+)/);
            return m ? +m[1].replace(/\s/g, '') : null;
          };
          const name = joinLines(col.filter((i) => i.y < kopf.y - 3 && i.h >= 9)).replace(/^Panzerung\s*:\s*/i, '').replace(/®/g, '').trim();
          npc.armor = { name, head: sp('Kopf'), body: sp('Körper') };
        }
        // weapons: "<name> <n>W<s>" in up to two columns left of the armor
        const ws = reg.filter((i) => body(i) && i.x < ax - 4);
        const dmg = ws.filter((i) => /^\d+W\d+$/.test(i.s.trim()));
        const names = ws.filter((i) => !dmg.includes(i));
        const groups = dmg.map(() => []);
        const cy = (i) => i.y + i.h / 2;
        for (const n of names) {
          let best = -1, bd = 1e9;
          dmg.forEach((d, k) => {
            const left = Math.max(-1e9, ...dmg.filter((o) => o.x < d.x - 5 && Math.abs(o.y - d.y) <= 12).map((o) => o.x + o.w));
            const dy = Math.abs(cy(n) - cy(d));
            if (n.x < d.x && n.x >= left - 2 && dy <= 9 && dy + (d.x - n.x) / 1000 < bd) { best = k; bd = dy + (d.x - n.x) / 1000; }
          });
          if (best >= 0) groups[best].push(n);
        }
        dmg.forEach((d, k) => {
          let name = joinLines(groups[k]);
          if (!name) return;
          const poor = /schlechte qualität/i.test(name);
          if (poor) name = tidy(name.replace(/\s*\(?schlechte qualität\)?/i, ''));
          npc.weapons.push({ name, dmg: d.s.trim(), poor, x: d.x, y: d.y });
        });
        npc.weapons.sort((a, b) => Math.round(a.y / 4) - Math.round(b.y / 4) || a.x - b.x).forEach((w) => { delete w.x; delete w.y; });
      }
      // skill bases
      if (skM) {
        const end = Math.min(...[gearM, progM].filter((m) => m && m.y > skM.y).map((m) => m.y - 3), bottom);
        npc.skills = npcSkills(joinLines(items.filter((i) => body(i) && i.y >= skM.y - 3 && i.y < end && i.x > skM.x + 40)));
      }
      const listAfter = (m) => {
        const next = bm.filter((r) => r.y > m.y + 3).sort((a, b) => a.y - b.y)[0];
        const end = Math.min(next ? next.y - 3 : bottom, m.y + 60);
        return splitList(joinLines(items.filter((i) => body(i) && i.y >= m.y - 3 && i.y < end && i.x > m.x + 70 && !(i.x < m.end && Math.abs(i.y - m.y) < 3))));
      };
      if (gearM) npc.gear = listAfter(gearM);
      if (progM) npc.programs = listAfter(progM);
      // name: the biggest type in the block
      const big = items.filter((i) => i.h >= 20 && inB(i.y) && !/^\d+$/.test(i.s.trim()) && /\p{L}/u.test(i.s));
      if (big.length) {
        const top1 = big.sort((a, b) => b.h - a.h)[0];
        npc.name = joinTight(big.filter((i) => Math.abs(i.y - top1.y) < 3)).replace(/(^|[\s-])(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase());
      }
      if (npc.name) out.push(npc);
    });
    return out;
  }
  /** Threat level from the sentences "X, Y und Z … gelten als Wichte (niedrigstufige Gegner)". */
  function npcTiers(npcs, flow) {
    const pages = [...new Set(npcs.flatMap((n) => [n.page - 1, n.page, n.page + 1]))];
    const sents = pages.flatMap((p) => (flow[p - 1] || '').split(/(?<=[.!])\s+/));
    for (const n of npcs) {
      const key = letters(n.name);
      const s = sents.find((x) => letters(x).includes(key) && /gelten als|boss/i.test(x));
      n.tier = !s ? null : /mini-?boss/i.test(s) ? 'Mini-Boss' : /stellvertreter|leutnant/i.test(s) ? 'Lieutenant' : /wicht/i.test(s) ? 'Mook' : /boss/i.test(s) ? 'Boss' : null;
      n.tierText = s ? tidy(s) : '';
    }
    return npcs;
  }

  /* ---------- whole document ---------- */
  async function parse(doc, onPage, OPS) {
    OPS = OPS || root.pdfjsLib?.OPS;
    const pages = [], shapes = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const pg = await pageItems(page);
      pages.push(pg);
      if (OPS && pg.items.some((i) => /^Preis\b/.test(i.s.trim()))) shapes[p - 1] = await pageShapes(page, OPS).catch(() => null);
      page.cleanup?.();
      onPage?.(p, doc.numPages);
    }
    const plain = pages.map((pg) => tidy(lines(pg.items).map((l) => l.items.map((i) => i.s).join(' ')).join(' ')));
    const flow = pages.map(flowText);

    // ----- roles from the stat templates (10 × 10 grid with INT … EMP)
    const roles = [];
    const tablesByPage = pages.map((pg, i) => diceTables(pg, i + 1));
    const all = tablesByPage.flat();
    for (const t of all) {
      const cs = t.columns.map((c) => c.toUpperCase());
      if (STATS.every((s) => cs.includes(s)) && t.rows.length >= 10 && t.title) {
        const idx = STATS.map((s) => cs.indexOf(s));
        const name = t.title.replace(/^Meditech$/i, 'MediTech');
        if (roles.some((r) => r.key === letters(name))) continue;
        roles.push({
          name, key: letters(name), page: t.page,
          stats: t.rows.slice(0, 10).map((r) => idx.map((i) => +r.cells[i] || 0)),
        });
      }
    }
    if (roles.length < 10) throw new Error('templates');
    const roleOf = (s) => {
      const n = letters(s);
      if (n.length < 4) return null;
      return roles.find((r) => n === r.key || n === r.key + 's' || n === r.key + 'n' || r.key === n + 'e' || n === r.key.replace(/e$/, '') + 'en') || null;
    };
    const roleByTitle = (s) => {
      const n = letters(s).slice(0, 5);
      return n.length >= 4 ? roles.find((r) => r.key.slice(0, Math.min(5, r.key.length)) === n.slice(0, Math.min(5, r.key.length)) && n.length >= Math.min(5, r.key.length)) || null : null;
    };

    // ----- role abilities: "Rollenfähigkeit der Solos ist der Kampfsinn."
    for (const txt of plain) {
      for (const m of txt.matchAll(/Rollenfähigkeit der (\p{L}+) ist(?: der| die| das)? [„"]?([^„“".]+?)[.“"]/gu)) {
        const r = roleOf(m[1]);
        if (r && !r.ability) r.ability = tidy(m[2]);
      }
    }

    // ----- general lifepath: from "Kulturelle Herkunft" to "Lebensziele"
    const startI = all.findIndex((t) => /kulturelle herkunft/i.test(t.title));
    const endI = all.findIndex((t, i) => i > startI && /lebensziel/i.test(t.title));
    if (startI < 0 || endI < 0) throw new Error('lifepath');
    const lifepath = all.slice(startI, endI + 1);

    // ----- role lifepaths: pages with a big role title after the general lifepath
    let cur = null;
    for (let p = all[endI].page; p <= Math.min(pages.length, all[endI].page + 30); p++) {
      const pg = pages[p - 1];
      const bigT = pg.items.filter((i) => i.h >= 28).map((i) => i.s).join('');
      const r = bigT ? roleByTitle(bigT) : null;
      if (r) cur = r;
      if (!cur) continue;
      const ts = tablesByPage[p - 1].filter((t) => !(p === all[endI].page && t.y <= all[endI].y) && !STATS.some((s) => t.columns.includes(s)));
      if (!ts.length && p > all[endI].page + 2 && !r) break;
      const hs = headings(pg.items);
      // choices without table: "Wähle Gruppe oder Alleinunterhalter."
      const choices = [];
      for (const h of hs) {
        const below = pg.items.filter((i) => i.y > h.y && i.y < h.y + 40 && /^Wähle\b/.test(i.s.trim()) && i.x > h.x - 60 && i.x < h.x2);
        if (!below.length) continue;
        const txt = lineFrom(pg.items, below[0]);
        const m = txt.match(/^Wähle (?:entweder )?(.+?)\.?$/);
        if (!m) continue;
        const opts = m[1].replace(/\s*\(.*?\)/g, '').split(/,\s*|\s+oder\s+/).map((o) => o.trim()).filter(Boolean);
        if (opts.length >= 2 && !ts.some((t) => t.title === h.text)) choices.push({ id: `c${p}-${Math.round(h.y)}`, page: p, y: h.y, x: h.x, title: h.text, intro: txt, choice: fixSuffixes(opts, h.text) });
      }
      cur.lifepath = (cur.lifepath || []).concat([...ts, ...choices].sort((a, b) => a.page - b.page || colOrder(a, b)));
    }

    // ----- grids: skills, weapons/armour, outfit, cyberware
    pages.forEach((pg) => {
      for (const g of roleGrids(pg, roleOf)) {
        for (const c of g.cols) {
          const r = c.role;
          if (g.kind === 'skills') r.skills = skillsFrom(c.items);
          else if (g.kind === 'cyber') {
            const foot = c.items.filter((i) => /Menschlichkeitsverlust|EMP\)/.test(i.s));
            const body = c.items.filter((i) => !foot.includes(i) && !(foot.length && i.y >= Math.min(...foot.map((f) => f.y)) - 2));
            const fx = foot.map((i) => i.s).join(' ');
            r.cyber = { items: itemsFrom(body), loss: +(fx.match(/(\d+)\s*Menschlichkeitsverlust/) || [])[1] || 0, emp: +(fx.match(/[–-]\s*(\d+)\s*EMP/) || [])[1] || 0 };
          } else if (!r[g.kind]) r[g.kind] = itemsFrom(c.items);
        }
      }
    });

    // ----- skill → stat ("Konzentration ........ WIL")
    // The skill list groups them (S. 82 ff.): a heading "…gruppe" above each run. The group names come from the
    // chapter intro ("Aufmerksamkeitsgruppe: Wahrnehmen deiner Umgebung …"); each skill keeps its group and book order.
    const skillAtt = {};
    const GROUPS = [...new Set([...flow.join(' ').matchAll(/\b([A-ZÄÖÜ][a-zäöüß]{3,}gruppe):/g)].map((m) => m[1]))];
    const groupOf = (txt) => { const k = letters(txt); return k.endsWith('gruppe') ? GROUPS.find((g) => letters(g) === k) || null : null; };
    let grp = null, ord = 0;
    for (const pg of pages) {
      // read column by column (the list is set in two columns, by where each text starts)
      const mid = (pg.width || 600) / 2;
      for (const col of [pg.items.filter((i) => i.x < mid), pg.items.filter((i) => i.x >= mid)]) {
        for (const l of lines(col)) {
          // a heading: the items of one font on the line spell "…gruppe"
          const byFont = new Map();
          for (const i of l.items) byFont.set(i.f, (byFont.get(i.f) || '') + i.s);
          const g = [...byFont.values()].map(groupOf).find(Boolean);
          if (g) { grp = g; continue; }
          const dots = l.items.filter((i) => /\.{4,}/.test(i.s));
          if (!dots.length) continue;
          // skill names share the (bold) font of the dotted leader; descriptions do not
          const fonts = new Set(dots.map((i) => i.f));
          for (const seg of segments(l.items.filter((i) => fonts.has(i.f)))) {
            const m = seg.match(/^([A-ZÄÖÜ][\p{L}/()\- ]{1,40}?)\s*(\(x2\))?\s*\.{3,}\s*(INT|REF|GES|TCH|COO|WIL|GLK|BEW|KRA|EMP)$/u);
            if (m && !skillAtt[tidy(m[1])]) skillAtt[tidy(m[1])] = { att: m[3], x2: !!m[2], group: grp, ord: ord++ };
          }
        }
      }
    }

    // "Elektronik/Sicherheits technik" → known skill name with the stray space removed
    const known = (n) => !!skillAtt[n.replace(/\s*\(x2\)/, '').replace(/\s*\(.*?\)\s*/g, ' ').trim()];
    for (const r of roles) {
      for (const sk of r.skills || []) {
        if (known(sk.name)) continue;
        const sp = [...sk.name.matchAll(/ (?=\p{Ll})/gu)].map((m) => m.index);
        for (const i of sp) {
          const cand = sk.name.slice(0, i) + sk.name.slice(i + 1);
          if (known(cand)) { sk.name = cand; break; }
        }
      }
    }

    const info = bookInfo(flow, roles, skillAtt);
    const priced = pages.flatMap((pg, i) => { const g = shapes[i] ? gridTables(pg, shapes[i], i + 1) : []; return g.length ? g : priceTables(pg, i + 1); });
    info.catalog = catalogItems(priced, info, skillAtt, flow);
    for (let i = 0; i < pages.length && !info.fashion; i++) info.fashion = fashionTable(pages[i], i + 1);
    if (info.fashion) {
      const F = info.fashion;
      for (const r of F.rows) {
        F.garments.forEach((g, k) => {
          if (r.prices[k] == null) return;
          info.catalog.push({ name: `${g} (${r.style})`, cat: 'mode', page: F.page, pages: [F.page], price: r.prices[k], cost: r.costs[k], group: `Mode: ${r.style}`,
            desc: `${r.style}${r.tags.length ? ` – ${r.tags.join(', ')}` : ''}. ${g}, ${r.prices[k]} Euro${r.costs[k] ? ` (${r.costs[k]})` : ''}.`, descPage: F.page });
        });
      }
    }

    info.critTables = {};
    pages.forEach((pg, i) => {
      const t = critTable(pg, i + 1, flow[i]);
      if (t && !info.critTables[t.loc]) info.critTables[t.loc] = t;
    });
    const npcs = npcTiers(pages.flatMap((pg, i) => npcBlocks(pg, i + 1)), flow);
    const strip = (t) => ({ id: t.id, page: t.page, title: t.title, intro: t.intro, dice: t.dice, columns: t.columns, rows: t.rows, perColumn: t.perColumn, minus: t.minus, choice: t.choice });
    return {
      v: 2,
      info,
      roles: roles.map((r) => ({ ...r, lifepath: (r.lifepath || []).map(strip) })),
      lifepath: lifepath.map(strip),
      skillAtt,
      npcs,
    };
  }
  /** A critical injury table ("Wurf (2W6) | Verletzung | Verletzungseffekt | Schnelllösung | Behandlung").
      The columns are found from the header items; a row runs from its roll number to the next one. */
  function critTable(pg, pageNo, flow) {
    const at = flow.indexOf('Wurf (2W6) Verletzung Verletzungseffekt');
    if (at < 0) return null;
    const head = letters(flow.slice(Math.max(0, at - 90), at));
    const loc = /amkorper$/.test(head) ? 'body' : /amkopf$/.test(head) ? 'head' : null;
    if (!loc) return null;
    const its = pg.items.slice().sort((a, b) => a.o - b.o);
    const wi = its.findIndex((i) => i.s.trim() === 'Wurf');
    const hx = (re) => its.slice(wi, wi + 10).find((i) => re.test(i.s.trim()))?.x;
    const xName = hx(/^Verletzung$/), xQuick = hx(/^Schnell/), xTreat = hx(/^Behandlung$/);
    if (wi < 0 || xName == null || xQuick == null || xTreat == null) return null;
    const keys = [];
    for (let k = wi + 1, want = 2; k < its.length && want <= 12; k++) {
      if (its[k].s.trim() === String(want) && Math.abs(its[k].x - its[wi].x) < 25) { keys.push(k); want++; }
    }
    if (keys.length < 11) return null;
    const rows = keys.map((k, n) => {
      const end = n + 1 < keys.length ? keys[n + 1] : its.length;
      const part = { name: [], effect: [], quick: [], treat: [] };
      for (let j = k + 1; j < end; j++) {
        const it = its[j];
        if (n + 1 === keys.length && (Math.abs(it.y - its[k].y) > 40 || it.h !== its[k].h || /^▶/.test(it.s.trim()))) break;
        const col = it.x < xName + 25 ? 'name' : it.x >= xTreat - 12 ? 'treat' : it.x >= xQuick - 12 ? 'quick' : 'effect';
        part[col].push(it.s);
      }
      const effect = tidy(part.effect.join(' '));
      const mod = { all: 0, stats: {} };
      const all = effect.replace(/[−—]/g, '–').match(/[–-]\s?(\d+) auf alle Aktionen(?!\s+mit)/);
      if (all) mod.all = -all[1];
      for (const x of effect.replace(/[−—]/g, '–').matchAll(/\b(INT|REF|GES|TCH|COO|WIL|GLK|BEW|KRA|EMP)\s*[–-]\s?(\d+)/g)) mod.stats[x[1]] = -x[2];
      const up = effect.match(/Grundmalus für die Traumaprobe\s+steigt um (\d+)/);
      return { roll: n + 2, name: tidy(part.name.join(' ')), effect, quick: tidy(part.quick.join(' ')).replace(/^[–-]\.?$/, '–'), treat: tidy(part.treat.join(' ')), base: up ? +up[1] : 0, mod };
    });
    if (rows.some((r) => !r.name || !r.effect)) return null;
    return { loc, page: pageNo, dice: { n: 2, s: 6 }, title: loc === 'body' ? 'Kritische Verletzungen am Körper' : 'Kritische Verletzungen am Kopf', rows };
  }
  /** Running text of a page in the order of the PDF's content stream (keeps columns and side bars apart). */
  const flowText = (pg) => tidy(pg.items.slice().sort((a, b) => a.o - b.o).map((i) => i.s).join(' '));
  /** Cut at the first small-caps heading ("s teuer G ruppe") that runs into a text. */
  const noCaps = (s) => { const m = s.match(/\s\S{1,2} \p{Ll}[\p{Ll} ]*\s\p{Lu} \p{Ll}/u); return m ? s.slice(0, m.index) : s; };
  const cutStop = (s) => { const i = Math.max(s.lastIndexOf('. '), s.lastIndexOf('! '), s.endsWith('.') ? s.length - 1 : -1); return i > 0 ? s.slice(0, i + 1) : s; };
  /** The first sentences of a text, at most n of them and about max characters. */
  function sentences(s, n = 3, max = 420) {
    s = noCaps(tidy(s));
    const parts = s.match(/.+?[.!?](?=\s+[\p{Lu}„(]|$)/gu) || [s];
    let out = '';
    for (const p of parts) {
      if (out && out.length + p.length > max) break;
      out += (out ? ' ' : '') + p.trim();
      if (--n <= 0) break;
    }
    return out;
  }
  const num = (s) => (s == null ? undefined : +String(s).replace(/\./g, ''));
  /** Small-caps heading as one pattern: "Solo" also matches "s olos". */
  const smallCaps = (name) => [...name.toLowerCase()].map((c) => (/\p{L}/u.test(c) ? `[${c}${c.toUpperCase()}]` : '\\' + c)).join('\\s?');

  /** Netrunner role ability "Interface": NET actions per turn, the roll and the Interface Apps
      (name and short text from the role ability table, rules text and example from the Netruns chapter). */
  /** Small-caps heading as the PDF gives it ("e in -/ a usklinken", "p ro G ramm aktivieren / D eaktivieren") → words. */
  function capsWords(s) {
    const words = [];
    let glue = false;
    for (const tk of s.trim().split(/\s+/)) {
      const single = /^\p{L}$/u.test(tk);
      const upper = single && /\p{Lu}/u.test(tk);
      if (words.length && (glue || (upper && /\p{L}$/u.test(words[words.length - 1])))) words[words.length - 1] += tk;
      else words.push(tk);
      glue = single;
    }
    const txt = words.join(' ').toLowerCase().replace(/\s*-\/\s*/g, '-/').replace(/\s*\/\s*/g, '/').replace(/\s+-\s+/g, '-').replace(/\bnet-/g, 'NET-');
    const cap = (txt.charAt(0).toUpperCase() + txt.slice(1)).replace(/(\p{L})-\s+(\p{L})/gu, '$1-$2');
    // compound nouns: "Interface-app" → "Interface-App", "NET-architektur" → "NET-Architektur"
    return cap.replace(/(?<=(?:^|\s)\p{Lu}[\p{L}]*-)\p{Ll}/gu, (c) => c.toUpperCase());
  }
  /** The book's list of NET actions after the Interface table: ▶ entries in two groups,
      first those that take a NET action, then those that do not. IDs by position: na.1 …, frei.1 … */
  function netActList(all, from, clean, pageOf) {
    const seg = all.slice(from, from + 9000);
    const out = [];
    const re = /▶\s*/g;
    let m, group = 0, n = 0, lastEnd = -1;
    const starts = [];
    while ((m = re.exec(seg))) starts.push(m.index + m[0].length);
    for (let k = 0; k < starts.length; k++) {
      const st = starts[k];
      if (lastEnd >= 0) {
        const gap = seg.slice(lastEnd, st - 1).trim();
        if (gap.length > 400) break;              // far away: the list is over (Interface apps follow later)
        if (gap.length > 2) { group++; n = 0; }   // a heading between entries starts the second group
        if (group > 1) break;
      }
      let rest = seg.slice(st, k + 1 < starts.length ? starts[k + 1] - 1 : st + 1500);
      const di = rest.search(/(?<=\s)\p{Lu}\p{Ll}+(?=\s)/u); // description: first normal word in capitals
      if (di < 0) break;
      const head = rest.slice(0, di);
      let desc = rest.slice(di);
      const cut = desc.search(/(?<=[.!?])\s+\p{L} \p{L}/u); // drop-cap heading after the entry
      const end = cut > 0 ? cut : desc.length;
      lastEnd = st + di + end;
      desc = desc.slice(0, end).replace(/\s*▶\s*$/, '');
      n++;
      out.push({ id: `${group ? 'frei' : 'na'}.${n}`, term: capsWords(head), desc: clean(desc), cost: group ? 0 : 1, page: pageOf(seg.slice(st, st + 60)) });
    }
    return out.length >= 2 ? out : [];
  }

  function interfaceApps(flow, all) {
    const out = { apps: [] };
    const pageOf = (snip) => flow.findIndex((t) => t.includes(snip.slice(0, 60))) + 1 || null;
    // "Interface-Rang 1-3 4-6 7-9 10 NET-Aktionen 2 3 4 5"
    const t = all.match(/Interface-Rang\s+((?:\d+(?:\s?-\s?\d+)?\s+){2,8}?)NET-Aktionen\s+((?:\d+\s*){2,8})/);
    if (t) {
      const ranges = t[1].trim().split(/\s+(?=\d)/).map((r) => r.replace(/\s/g, '').split('-').map(Number));
      const vals = t[2].trim().split(/\s+/).map(Number).slice(0, ranges.length);
      out.actions = ranges.map(([a, b], i) => ({ from: a, to: b ?? a, n: vals[i] }));
      out.actionsPage = pageOf(t[0]);
    }
    // "Diese Apps (abgesehen von Schocker) werden folgendermaßen abgewickelt: Interface + 1W10 gegen SG"
    const r = all.match(/Diese Apps\s*\(abgesehen von (\p{L}+)\)[^:]{0,60}:\s*(Interface \+ 1W(\d+) gegen SG)/u);
    if (r) { out.rule = r[2]; out.die = +r[3]; out.except = r[1]; out.rulePage = pageOf(r[0]); }
    // role ability table: "Fähigkeit Angaben Hintertür Erlaubt dem Netrunner, … Schocker Ein einfacher …"
    const ti = all.search(/Fähigkeit Angaben\s+\p{Lu}/u);
    if (ti < 0) return out;
    let seg = all.slice(ti + 18, ti + 2500);
    const stop = seg.search(/\s\p{Ll} \p{Ll}+ \(/u); // next small-caps heading ("b astler (t e C h …")
    if (stop > 0) seg = seg.slice(0, stop);
    const short = [...seg.matchAll(/(?<=^|[.!?]\s)(\p{Lu}\p{Ll}+)\s+(\p{Lu}[^.!?]+[.!?])/gu)].map((m) => ({ name: m[1], short: m[2] }));
    // words of the book, to mend words split by the PDF's soft hyphens ("NET Aktion", "Net runner")
    const freq = new Map();
    for (const w of all.split(/\s+/)) { const k = w.replace(/^[„“"(]+|[,.:;!?)“"]+$/g, ''); if (k) freq.set(k, (freq.get(k) || 0) + 1); }
    const mend = (s) => {
      const tk = s.split(' ');
      const out = [];
      for (let i = 0; i < tk.length; i++) {
        const a = tk[i], b = tk[i + 1];
        if (b != null) {
          const ca = a.replace(/^[„“"(]+/, ''), cb = b.replace(/[,.:;!?)“"]+$/, '');
          if (ca && cb && /\p{L}$/u.test(ca) && /^\p{L}/u.test(cb)) {
            if (!/^\p{Lu}+$/u.test(cb) && (freq.get(`${ca}-${cb}`) || 0) >= 2) { out.push(`${a}-${b}`); i++; continue; }
            const j = freq.get(ca + cb) || 0;
            if (/^\p{Ll}/u.test(cb) && j >= 3 && j > (freq.get(cb) || 0)) { out.push(a + b); i++; continue; }
          }
        }
        out.push(a);
      }
      return out.join(' ');
    };
    const clean = (s) => mend(tidy(s.replace(/\s\d{1,3}(?: \d)? NETRUNS(?=\s)/g, ' ')))
      .replace(/(\p{Lu})- (\p{Lu})/gu, '$1-$2').replace(/„ /g, '„').replace(/ “/g, '“').replace(/\bSG (\d+) (Virus)\b/g, 'SG-$1-$2');
    // the same table stands twice (role chapter and NET chapter): the list of NET actions follows the second one
    for (const m of all.matchAll(/Interface-Rang\s+((?:\d+(?:\s?-\s?\d+)?\s+){2,8}?)NET-Aktionen\s+((?:\d+\s*){2,8})/g)) {
      const list = netActList(all, m.index + m[0].length, clean, pageOf);
      if (list.filter((x) => x.cost).length >= 3 && list.some((x) => !x.cost) && list.every((x) => x.desc.length < 900)) { out.netActs = list; break; }
    }
    for (const { name, short: s } of short) {
      const re = new RegExp(`▶\\s*${smallCaps(name)}\\s`, 'gu');
      let m, hit = null;
      while ((m = re.exec(all))) {
        if (/Beispiel:/.test(all.slice(m.index, m.index + 2500))) { hit = m; break; }
      }
      const app = { name, short: s };
      if (hit) {
        const from = hit.index + hit[0].length;
        let rest = all.slice(from, from + 4000);
        const ends = [rest.indexOf('▶'), rest.search(/(?<=[.!?])\s+\p{L} \p{L}/u)].filter((i) => i > 0);
        if (ends.length) rest = rest.slice(0, Math.min(...ends));
        const bi = rest.indexOf('Beispiel:');
        app.desc = clean(bi > 0 ? rest.slice(0, bi) : rest);
        if (bi > 0) app.example = clean(rest.slice(bi + 9));
        app.page = pageOf(all.slice(from, from + 60));
      }
      out.apps.push(app);
    }
    return out;
  }

  /** Role abilities (chapter "Den Job erledigen"): each one from its heading "kampfsinn (solo-rollenfähigkeit)" to the next.
      Blocks follow the book's ▶ marks: "▶ Heading ◀" starts a section, "▶ heading text" an entry (often a rank).
      Inside: bullets, a few tables and the "… in Aktion" examples. Headings are small caps in the PDF: their words
      take the spelling the book uses most often in its running text. */
  function roleAbilities(flow, roles) {
    const offs = [];
    let all = '';
    flow.forEach((t) => { offs.push(all.length); all += t + ' '; });
    const pageAt = (pos) => { let p = 0; while (p + 1 < offs.length && offs[p + 1] <= pos) p++; return p + 1; };
    const freq = new Map();
    // words of the running text only: a token next to a single letter is a piece of a small-caps word
    const words = all.split(/\s+/), lone = (x) => x != null && /^\p{L}$/u.test(x);
    words.forEach((w, i) => {
      if (lone(words[i - 1]) || lone(words[i + 1])) return;
      const k = w.replace(/^[„“"(]+|[,.:;!?)“"]+$/g, '');
      if (k.length > 1) freq.set(k, (freq.get(k) || 0) + 1);
    });
    const vocab = new Set([...freq.keys()].map((k) => k.toLowerCase()).filter((k) => /^\p{L}{2,}$/u.test(k)));
    /** Small caps as the PDF gives them: a word's capital is a single lowercase letter ("r an G" = Rang), and c, d, g, j, w
        come from another font as single capitals ("b es C haffun G" = Beschaffung). Where a single letter belongs is
        open: the split whose words the book knows best wins. */
    const capsSeg = (h) => {
      const tk = h.trim().split(/\s+/);
      const core = (x) => x.replace(/^[„(]+|[,.:;!?)“]+$/g, '');
      const isL = (x) => /^\p{L}+$/u.test(core(x));
      const single = (x) => /^\p{L}$/u.test(core(x));
      const up = (x) => /^\p{Lu}$/u.test(core(x));
      const join = tk.map((x, i) => {
        const p = tk[i - 1];
        if (!i || !isL(x) || !isL(p) || /^[„(]/.test(x) || /[,.:;!?)“]$/.test(p)) return false;
        if (single(p) && !single(x)) return up(p) ? null : true; // after C/D/G/W the letter may close the word before
        if (single(x) && (up(x) || up(p))) return null;
        return single(x) && single(p);
      });
      const open = join.map((j, i) => (j === null ? i : -1)).filter((i) => i >= 0).slice(0, 14);
      let best = null;
      for (let mask = 0; mask < 1 << open.length; mask++) {
        open.forEach((i, k) => { join[i] = !!(mask & (1 << k)); });
        const words = [];
        tk.forEach((x, i) => { if (join[i] && words.length) words[words.length - 1] += x; else words.push(x); });
        const score = words.reduce((a, w) => { const c = core(w); return a + (isL(w) ? (vocab.has(c.toLowerCase()) ? c.length ** 2 : -1) : 0); }, 0);
        if (!best || score > best.score) best = { score, words };
      }
      return best.words;
    };
    const spell = (h) => capsSeg(h).map((w, i) => {
      const m = w.match(/^([„(]*)(\p{L}+)(.*)$/u);
      if (!m) return w;
      const lo = m[2].toLowerCase(), cap = lo.charAt(0).toUpperCase() + lo.slice(1), all = lo.toUpperCase();
      const f = (k) => freq.get(k) || 0;
      const word = f(all) > f(cap) && f(all) > f(lo) ? all : i === 0 || f(cap) > f(lo) ? cap : lo;
      return m[1] + word + m[3];
    }).join(' ').replace(/\s+([:,)])/g, '$1').replace(/\s*\/\s*/g, '/').replace(/(\p{L}) - (?=und\b|oder\b)/gu, '$1- ')
      .replace(/(\p{L}) - (\p{L})/gu, (x, a, b) => `${a}-${b.toUpperCase()}`).replace(/(\p{L}) -(\d)/gu, '$1-$2');
    const strip = (t) => t.replace(/(?:VON(?: [A-ZÄÖÜ]{2,}){1,3}\s+)?\d{1,3}\s+DEN JOB ERLEDIGEN\s*/g, ' ').replace(/\s+VON(?: [A-ZÄÖÜ]{2,}){1,3}(?=\s|$)/g, ' ');
    const clean = (t) => tidy(t).replace(/(\p{Ll}) - (\p{Ll})/gu, '$1$2').replace(/\bSW ?(\d) (\d)\b/g, 'SW $1$2').replace(/„ /g, '„').replace(/ “/g, '“');
    const ATT = 'INT|REF|GES|TCH|COO|WIL|BEW|KRA|EMP';
    /** Text → parts: paragraphs, bullet lists and the tables the chapter has. */
    function parts(t, known = []) {
      const out = [];
      const text = (x) => {
        x = x.trim();
        // "Wo du auftreten kannst: … Wirkung auf einen einzelnen Fan (SG 8): …": terms with their text
        const esc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`(?:^|(?<=[.!?])\\s)(\\p{Lu}[^.:!?•]{2,60}?):\\s${known.length ? `|(?:^|\\s)(${known.map(esc).join('|')}):\\s` : ''}`, 'gu');
        let terms = [...x.matchAll(re)].map((m) => Object.assign(m, { 1: m[1] || m[2] }));
        // "Fertigkeiten +2: … Fertigkeiten +4: … Cyberware: … Ausrüstung: …": one-word terms, when the text opens with one
        if (/^\p{Lu}\p{Ll}+(?: \+\d+)?:\s/u.test(x)) {
          const one = [...x.matchAll(/(?:^|\s)(\p{Lu}\p{Ll}+(?: \+\d+)?):\s/gu)];
          if (one.length >= 3 && one.length > terms.length) terms = one;
        }
        if (terms.length >= 2 && terms[0].index === 0 && !/•/.test(x)) {
          out.push({ dl: terms.map((m, i) => [m[1], x.slice(m.index + m[0].length, terms[i + 1]?.index ?? x.length).trim()]) });
          return;
        }
        const bits = x.split(/\s•\s/).map((b) => b.trim()).filter(Boolean);
        if (!bits.length) return;
        if (!/^\s*•/.test(x) && bits.length) out.push({ p: bits.shift() });
        if (bits.length) out.push({ ul: bits });
      };
      const grid = t.match(new RegExp(`Wurf ((?:${ATT})(?: (?:${ATT})){8})((?: \\d+){20,})`));
      if (grid) {
        const n = grid[2].trim().split(' ').map(Number), rows = [];
        for (let i = 0; i + 10 <= n.length; i += 10) rows.push(n.slice(i, i + 10));
        text(t.slice(0, grid.index));
        out.push({ table: { cols: ['Wurf', ...grid[1].split(' ')], rows } });
        text(t.slice(grid.index + grid[0].length));
        return out;
      }
      const up = t.match(/^(Benötigter?) Rang Aufrüstung\s+/);
      if (up) {
        const rows = t.slice(up[0].length).split(/(?:^|(?<=[.!?)])\s)(\d{1,2}) (?=\p{Lu}[^.:]{1,60}:)/u).slice(1);
        const r = [];
        for (let i = 0; i + 1 < rows.length; i += 2) r.push([rows[i], rows[i + 1].trim()]);
        if (r.length) { out.push({ table: { cols: ['Benötigter Rang', 'Aufrüstung'], rows: r } }); return out; }
      }
      const fleet = t.match(/^Rang (\p{Lu}\p{Ll}+) (\d+-\d+ .+)$/u);
      if (fleet) {
        const bits = fleet[2].split(/(?:^|\s)(\d+-\d+) /).slice(1), r = [];
        for (let i = 0; i + 1 < bits.length; i += 2) r.push([bits[i], bits[i + 1].trim()]);
        const tail = r.length ? r[r.length - 1][1].match(/\s(Weitere Informationen.*)$/) : null;
        if (tail) r[r.length - 1][1] = r[r.length - 1][1].slice(0, tail.index);
        out.push({ table: { cols: ['Rang', fleet[1]], rows: r } });
        if (tail) out.push({ p: tail[1] });
        return out;
      }
      const sg = t.match(/^Preis SG Zeit (.+)$/);
      if (sg) {
        const r = [...sg[1].matchAll(/(\p{Lu}[\p{L}/ ]*?) (\d+) (\d+ \p{L}+(?: für je [\d.]+ Euro im Preis)?)/gu)].map((m) => [m[1], m[2], m[3]]);
        if (r.length >= 3) { out.push({ table: { cols: ['Preis', 'SG', 'Zeit'], rows: r } }); return out; }
      }
      text(t);
      return out;
    }
    const starts = [];
    for (const r of roles) {
      if (!r.ability) continue;
      const sc = (x) => x.split(/\s+/).map(smallCaps).join('\\s*');
      const re = new RegExp(`${sc(r.ability)}\\s*\\(\\s*${sc(r.name)}\\p{L}{0,2}\\s*-\\s*${smallCaps('rollenfähigkeit')}\\s*\\)`, 'u');
      const m = re.exec(all);
      if (m) starts.push({ r, at: m.index, from: m.index + m[0].length });
    }
    starts.sort((a, b) => a.at - b.at);
    const out = {};
    starts.forEach((st, k) => {
      let end = starts[k + 1]?.at;
      if (end == null) { let p = pageAt(st.at); while (p < flow.length && /DEN JOB ERLEDIGEN/.test(flow[p])) p++; end = offs[p] ?? all.length; }
      const seg = all.slice(st.from, end);
      const marks = [...seg.matchAll(/▶/g)].map((m) => m.index);
      const raw = [{ at: 0, t: seg.slice(0, marks[0] ?? seg.length), intro: true }];
      marks.forEach((m, i) => raw.push({ at: m, t: seg.slice(m + 1, marks[i + 1] ?? seg.length) }));
      const blocks = [], known = []; // terms a section explains ("Wo du auftreten kannst"), to split the rank entries by
      for (const piece of raw) {
        let t = strip(piece.t).trim();
        if (!t) continue;
        const b = { page: pageAt(st.from + piece.at) };
        if (!piece.intro) {
          const sec = t.match(/^([^◀]{2,90}?)\s*◀\s*/);
          if (sec) { b.h = spell(sec[1]); b.lvl = 1; t = t.slice(sec[0].length); } else if (/^[^◀]{2,90}◀$/.test(t)) { b.h = spell(t.slice(0, -1)); b.lvl = 1; t = ''; } else {
            const tk = t.split(' ');
            const single = (x) => x != null && /^\p{L}$/u.test(x);
            const i = tk.findIndex((x, j) => j > 0 && /^[„(]?\p{Lu}\p{Ll}+[,.:;!?)“]*$/u.test(x) && !single(tk[j + 1]));
            if (i > 0) { b.h = spell(tk.slice(0, i).join(' ')); b.lvl = 2; t = tk.slice(i).join(' '); }
          }
          if (b.h) b.h = b.h.replace(/:$/, '');
          const rk = (b.h || '').match(/rang\s*(\d+)(?:\s*(?:und|bis|-)\s*(\d+))?/i);
          if (rk) b.rank = [+rk[1], +(rk[2] || rk[1])];
        }
        // sidebar box: a small-caps heading after a sentence ("… hoch. u n D W enn ich gefeuert W er D e? Es nervt …"), to the end
        const box = t.match(/(?<=[.!?“]\s)((?:\S{1,12}\s){2,10}?\S{1,12}[?!])\s+(?=\p{Lu}\p{Ll})/u);
        if (box && box[1].split(' ').filter((x) => /^\p{L}$/u.test(x)).length >= 3) {
          b.ex = { h: spell(box[1]), text: clean(t.slice(box.index + box[0].length)) };
          t = t.slice(0, box.index);
        }
        // sidebar example: "k ampf S inn in a ktion Kelsa …", its small-caps heading back to the end of the sentence before
        const ei = t.search(/\sin a\s?ktion\s+(?=\p{Lu})/u);
        if (ei > 0) {
          const before = t.slice(0, ei).split(' ');
          let j = before.length;
          while (j > 0 && !/[.!?:“"]$/.test(before[j - 1]) && !/^\p{Lu}\p{Ll}{2,}$/u.test(before[j - 1])) j--;
          const rest = t.slice(ei).match(/^\sin a\s?ktion\s+/u)[0];
          b.ex = { h: spell(`${before.slice(j).join(' ')} in a ktion`), text: clean(t.slice(ei + rest.length)) };
          t = before.slice(0, j).join(' ');
        }
        // a quote box in small caps ("… i st D o C h e G al, W as es war … — Eran Malour"): out, it is no rule text
        t = t.replace(/(\S+(?:\s+\S+){0,90}?)\s+— (\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+)(?=\s|$)/gu, (m0, run) => {
          const tk = run.split(/\s+/);
          let j = tk.length - 1, last = -1;
          for (; j >= 0; j--) { if (/^\p{L}$/u.test(tk[j])) last = j; else if (last >= 0 && last - j > 5) break; }
          return last >= 0 && tk.slice(last).filter((x) => /^\p{L}$/u.test(x)).length >= 6 ? tk.slice(0, last).join(' ') : m0;
        });
        b.parts = parts(clean(t), known);
        for (const p of b.parts) if (p.dl) for (const [k] of p.dl) if (!known.includes(k)) known.push(k);
        if (b.h || b.parts.length || b.ex) blocks.push(b);
      }
      out[st.r.key] = { name: st.r.ability, role: st.r.name, page: pageAt(st.at), blocks };
    });
    return out;
  }

  /** Descriptions and rule numbers from the running text of the book. */
  function bookInfo(flow, roles, skillAtt) {
    const info = { methods: [], stats: {}, rules: {}, basics: [], skills: {} };
    const ATT = STATS.join('|');

    // methods: "Straßenkind (Schablonen): Wenn du …" up to the next method
    for (const txt of flow) {
      const ms = [...txt.matchAll(/(Straßenkind|Edgerunner|Komplettpakete?)\s*\(([^)]{3,40})\):\s*/g)];
      if (ms.length < 3) continue;
      ms.slice(0, 3).forEach((m, k) => {
        const end = k < 2 ? ms[k + 1].index : m.index + m[0].length + 1200;
        const key = /^stra/i.test(m[1]) ? 'kind' : /^edge/i.test(m[1]) ? 'edge' : 'paket';
        info.methods.push({ key, name: m[1].replace(/pakete$/, 'paket'), sub: m[2], desc: sentences(txt.slice(m.index + m[0].length, end), 3, 520) });
      });
      break;
    }

    // attributes: "Intelligenz (INT): Wie schlau du allgemein bist. …"
    const statRe = new RegExp(`(\\p{Lu}[\\p{L}]+)\\s*\\((${ATT})\\):\\s*`, 'gu');
    const statPages = flow.map((txt) => [...txt.matchAll(statRe)]).map((ms, p) => ({ ms, p })).filter((x) => x.ms.length >= 3).sort((a, b) => b.ms.length - a.ms.length);
    for (const { ms, p } of statPages) {
      ms.forEach((m, k) => {
        if (info.stats[m[2]]) return;
        const end = k + 1 < ms.length ? ms[k + 1].index : m.index + 900;
        info.stats[m[2]] = { name: m[1], desc: sentences(cutStop(flow[p].slice(m.index + m[0].length, end)), 2, 300), page: p };
      });
    }

    // role taglines: small-caps role name followed by one sentence ("s olos Die Auftragsmörder …")
    let best = null;
    flow.forEach((txt, p) => {
      const hits = roles.map((r) => txt.match(new RegExp(`(?:^|\\s)(${smallCaps(r.name)})(?:s|n|en)?\\s+(\\p{Lu}[^.\\d]{10,300}\\.)`, 'u'))).map((m) => (m && /\s/.test(m[1]) && noCaps(m[2]) === m[2] ? m[2] : null));
      const n = hits.filter(Boolean).length;
      if (n >= 6 && (!best || n > best.n)) best = { n, hits };
    });
    if (best) roles.forEach((r, i) => { if (best.hits[i]) r.tagline = tidy(best.hits[i]); });

    // ability descriptions: the sentences after "Rollenfähigkeit der X ist …"
    for (const txt of flow) {
      for (const m of txt.matchAll(/Rollenfähigkeit der (\p{L}+) ist(?: der| die| das)? [„"]?([^„“".]+?)[.“"]+\s*(.*?)(?=\(\s*Einzelheiten|$)/gu)) {
        const r = roles.find((x) => letters(m[1]).startsWith(x.key) || x.key.startsWith(letters(m[1]).replace(/s$/, '')));
        if (r && !r.abilityDesc) r.abilityDesc = sentences(m[3], 3, 460);
      }
    }

    // skill descriptions: the text after "Name ........ ATT"
    const keys = Object.keys(skillAtt).sort((a, b) => b.length - a.length);
    for (const txt of flow) {
      const ms = [...txt.matchAll(new RegExp(`\\s*(\\(x2\\))?\\s*\\.{4,}\\s*(${ATT})\\b`, 'g'))];
      if (ms.length < 2) continue;
      const found = ms.map((m) => {
        const before = txt.slice(0, m.index);
        const k = keys.find((k) => letters(before.slice(-k.length - 6)).endsWith(letters(k)));
        if (!k) return null;
        const first = k.split(' ')[0];
        return { k, start: before.lastIndexOf(first), end: m.index + m[0].length };
      });
      found.forEach((f, i) => {
        if (!f || info.skills[f.k]) return;
        const next = found.slice(i + 1).find(Boolean);
        const d = cutStop(txt.slice(f.end, next ? next.start : f.end + 700));
        if (d.length > 15) info.skills[f.k] = sentences(d, 2, 320);
      });
    }

    // rule numbers, each with the sentence it comes from
    const all = flow.join(' ');
    const R = info.rules;
    let m;
    if ((m = all.match(/normalerweise\s*(\d+)\s*\)/))) R.statPoints = num(m[1]);
    if ((m = all.match(/kein ATT höher als (\d+) oder niedriger als (\d+)/))) { R.statMax = num(m[1]); R.statMin = num(m[2]); }
    if ((m = all.match(/erhalten (\d+) Punkte/))) R.skillPoints = num(m[1]);
    if ((m = all.match(/Keine Fertigkeit darf höher als (\d+) oder niedriger als (\d+)/))) { R.skillMax = num(m[1]); R.skillMin = num(m[2]); }
    if ((m = all.match(/Du bekommst (\d[\d.]*) Euro, die du für alles/))) R.money = num(m[1]);
    if ((m = all.match(/Du bekommst (\d[\d.]*) Euro, die du gesondert für Mode/))) R.fashion = num(m[1]);
    if ((m = all.match(/Du bekommst außerdem (\d[\d.]*) Euro/))) R.extra = num(m[1]);
    const known = Object.keys(skillAtt).map(letters);
    for (const b of all.matchAll(/Die folgenden Fertigkeiten müssen mindestens Stufe (\d+) haben:\s*(.+?)\.(?=\s|$)/g)) {
      const names = b[2].split(/,\s*|\s+und\s+/).map(tidy).filter(Boolean);
      const ok = names.filter((n) => known.includes(letters(n.replace(/\(.*?\)/g, '')))).length;
      if (ok > (info.basics.ok || 0)) { R.basicMin = num(b[1]); info.basics = names; info.basics.ok = ok; }
    }
    info.basics = [...info.basics];

    // printed page numbers: running text starts with the page number ("82 F R DIE ZUKUNFT …")
    const offs = flow.map((txt, i) => { const m = txt.match(/^(\d{1,3})\s/); return m ? i + 1 - +m[1] : null; }).filter((x) => x != null);
    const count = {};
    offs.forEach((o) => { count[o] = (count[o] || 0) + 1; });
    info.pageOffset = +(Object.entries(count).sort((a, b) => b[1] - a[1])[0] || [0])[0];
    // price lists for the Komplettpaket ("Waffenlisten Ab Seite 91"), from the page with most of them
    let lists = [];
    for (const txt of flow) {
      const ls = [...txt.matchAll(/(\p{Lu}\p{Ll}+listen) (?:Ab|Auf) Seite (\d+)/gu)].map((m) => ({ name: m[1], page: +m[2] }))
        .filter((x, i, a) => a.findIndex((y) => y.name === x.name) === i);
      if (ls.length > lists.length) lists = ls;
    }
    info.lists = lists;

    // difficulty values: "… Beschreibung SG Einfach Das kann fast jeder … 9 Alltäglich … 13 …"
    for (const txt of flow) {
      const at = txt.search(/Beschreibung\s+SG\s+\p{Lu}/u);
      if (at < 0) continue;
      const re = /\s*(\p{Lu}\p{Ll}+) (\p{Lu}.*?[.!]) (\d{1,2})(?=\s|$)/uy;
      re.lastIndex = txt.indexOf('SG', at) + 2;
      const dv = [];
      for (let m; (m = re.exec(txt));) {
        if (dv.length && +m[3] <= dv[dv.length - 1].dv) break;
        dv.push({ name: m[1], desc: tidy(m[2]), dv: +m[3] });
      }
      if (dv.length >= 4) { info.dv = dv; info.dvPage = flow.indexOf(txt) + 1; break; }
    }
    // critical success / failure: "Kritischer Erfolg Wenn du mit einem W10 eine unmodifizierte 10 würfelst, …"
    // range tables: "Waffentyp 0-6 m 7-12 m … Pistole 13 15 20 …"
    info.ranges = [];
    flow.forEach((txt, pi) => {
      for (const m of txt.matchAll(/Waffentyp\s+((?:\d+\s*-\s*\d+ m\s+)+)/g)) {
        const dists = (m[1].match(/\d+\s*-\s*\d+ m/g) || []).map((d) => d.replace(/\s+/g, ''));
        const N = dists.length;
        if (N < 3) continue;
        const re = new RegExp(`\\s*(\\p{L}[\\p{L}()&\\- ]*?)\\s+((?:(?:\\d+|[–—-])\\s+){${N - 1}}(?:\\d+|[–—-]))(?=\\s|$)`, 'uy');
        re.lastIndex = m.index + m[0].length - 1;
        const rows = [];
        for (let r; (r = re.exec(txt));) {
          rows.push({ name: tidy(r[1].replace(/^(\p{Lu}) (\p{Ll})/u, '$1$2')), dvs: r[2].split(/\s+/).map((v) => (/^\d+$/.test(v) ? +v : null)) });
        }
        const auto = letters(txt.slice(Math.max(0, m.index - 80), m.index)).includes('automatis');
        if (rows.length >= 2) info.ranges.push({ page: pi + 1, auto, dists: dists.map((d) => d.replace(/m$/, ' m')), rows });
      }
    });
    // critical injury on damage: "Wenn zwei oder mehr Schadenswürfel … eine 6 zeigen, hast du eine Kritische Verletzung zugefügt."
    {
      const words = { zwei: 2, drei: 3, vier: 4 };
      const m = all.match(/Wenn (zwei|drei|vier|\d+) oder mehr Schadenswürfel[^.]*?eine (\d) zeigen, hast du eine (Kritische Verletzung) zugefügt\./);
      if (m) {
        const i = flow.findIndex((t) => t.includes(m[0]));
        info.critInjury = { count: words[m[1]] || +m[1], face: +m[2], name: m[3], text: sentences(all.slice(all.indexOf(m[0])), 2, 320), page: i + 1 };
      }
    }
    // wound states: "Schwer Verwundet Weniger als 1/2 TP (aufrunden) –2 auf alle Aktionen SG 13"
    info.wounds = [];
    {
      const m = all.match(/Verwundungszustand\s+Schwelle\s+Verletzungseffekt.{0,60}?(Leicht Verwundet.{0,400})/s);
      if (m) {
        const page = flow.findIndex((t) => t.includes(m[1].slice(0, 60))) + 1;
        for (const w of m[1].matchAll(/(\p{Lu}\p{Ll}+ Verwundet)\s+(.+?)\s+(Keiner|[–—-]\s?\d+ auf alle Aktionen(?:\s+[A-Z]{3}\s*[–—-]\s?\d+(?:\s*\(Minimum \d+\))?)?)(?:\s+SG\s*(\d+))?/gu)) {
          if (info.wounds.some((x) => x.name === w[1])) break;
          info.wounds.push({ name: w[1], when: tidy(w[2]), effect: tidy(w[3]), dv: +w[4] || null, page });
        }
      }
    }
    // death save ("Traumaprobe"): "Wirf 1W10. Wenn das Ergebnis unter deiner KRA liegt … eine 10 … scheitert … automatisch … zusätzlich mit +1"
    {
      const m = all.match(/Traumaprobe ablegen\.\s*Wirf (\d+)W(\d+)\.\s*Wenn das Ergebnis unter deiner (\p{Lu}{3}) liegt[^.]*\.\s*Wenn du eine (\d+) würfelst, scheitert die Traumaprobe automatisch\.(.{0,500}?zusätzlich mit \+(\d+) abgelegt.{0,700}?stirbst du\.)/su);
      if (m) {
        const i = flow.findIndex((t) => t.includes(m[0].slice(0, 80)));
        const hit = all.match(/Tödlich Verwundete Charaktere erleiden immer eine (Kritische Verletzung)[^.]*\.\s*Darüber hinaus steigt ihr Traumaprobenmalus um (\d+)/);
        const bonus = all.match(/Bonusschaden von (\d+) an, die direkt von den Trefferpunkten/);
        info.deathSave = {
          n: +m[1], die: +m[2], stat: m[3], fail: +m[4], step: +m[6], hitStep: hit ? +hit[2] : 0, critBonus: bonus ? +bonus[1] : 0, page: i + 1,
          text: sentences(m[0].slice(m[0].indexOf('Wirf')), 7, 900),
        };
      }
    }
    info.iface = interfaceApps(flow, all);
    info.abilities = roleAbilities(flow, roles);

    // abbreviations as the book writes them out: "Angriffsfolge (AF)", "Schwierigkeitsgrad (kurz SG)". The word right
    // before the brackets, starting with the abbreviation's letter; the most frequent one wins (glossary of the prints)
    const abbr = {};
    const abbrRe = /(\p{Lu}[\p{L}-]+)\s*\((?:kurz\s+)?([A-ZÄÖÜ]{2,4})\)/gu;
    flow.forEach((txt, p) => {
      const over = (String(txt).match(/Ab Seite/g) || []).length >= 3 || (String(txt).match(/\.{8,}/g) || []).length >= 5; // contents and index pages ("… (ATT) auswürfeln Ab Seite 117", "Attribute (ATT) ......"): term, no page
      for (const m of String(txt).replace(/-\s+(?=\p{Ll})/gu, '').matchAll(abbrRe)) {
        if (m[1][0].toUpperCase() !== m[2][0] || STATS.includes(m[2])) continue; // attributes: info.stats (skill lists say "Skill (ATT)")
        const a = (abbr[m[2]] = abbr[m[2]] || {}), c = (a[m[1]] = a[m[1]] || { n: 0, page: null });
        c.n++;
        if (!over && c.page == null) c.page = p;
      }
    });
    info.abbr = {};
    for (const [k, terms] of Object.entries(abbr)) {
      const [term, c] = Object.entries(terms).sort((x, y) => y[1].n - x[1].n)[0];
      info.abbr[k] = { term, page: c.page };
    }
    info.crit = {};
    for (const [k, name] of [['hi', 'Kritischer Erfolg'], ['lo', 'Kritischer Fehlschlag']]) {
      const m = all.match(new RegExp(`(${name})\\s*(?:◀\\s*)?(Wenn du mit einem W10 eine unmodifizierte (\\d+) würfelst.+?)(?=\\s*▶|\\s(?:Kritischer \\p{L}+ Wenn|Den Versuch)\\b|$)`, 'u'));
      if (m) info.crit[k] = { name: m[1], face: +m[3], text: sentences(m[2], 3, 400) };
    }
    return info;
  }

  // reading order on two-column pages: left column first
  function colOrder(a, b) {
    const ca = a.x < 300 ? 0 : 1, cb = b.x < 300 ? 0 : 1;
    return ca - cb || a.y - b.y;
  }
  // "Land-, Luft- oder Seenomaden" → Landnomaden, Luftnomaden, Seenomaden
  function fixSuffixes(opts, title) {
    const last = opts[opts.length - 1];
    let suf = '';
    for (let k = 3; k <= last.length - 3; k++) if (title.includes(last.slice(0, k))) suf = last.slice(k);
    return opts.map((o) => (o.endsWith('-') && suf ? o.slice(0, -1) + suf : o));
  }

  root.CgParser = { parse, STATS, VERSION: 13, _critTable: critTable, _npcBlocks: npcBlocks, _npcTiers: npcTiers, _flowText: flowText, _priceTables: priceTables, _gridTables: gridTables, _fashionTable: fashionTable, _pageShapes: pageShapes, _diceTables: diceTables, _pageItems: pageItems, _headings: headings };
})(typeof window !== 'undefined' ? window : globalThis);
