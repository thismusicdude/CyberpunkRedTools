/* =========================================================
   SOLO//MODE – German translations for words loaded from the PDF.
   1) GLOSSARY: rule terms as the official German core rulebook names them
      (single terms only, no rules text).
   2) Wiktionary (en.wiktionary.org, CC BY-SA 4.0): open dictionary for
      everyday words (verbs, nouns, adjectives, moods, places, …), looked up
      at runtime and cached in localStorage. Only the words are sent.
   ========================================================= */
(function (root) {
  'use strict';

  const GLOSSARY = {
    // Roles
    rockerboy: 'Rockster', solo: 'Solo', netrunner: 'Netrunner', tech: 'Tech', medtech: 'MediTech',
    media: 'Media', exec: 'Konzerner', lawman: 'Gesetzeshüter', fixer: 'Schieber', nomad: 'Nomade',
    // Black ICE
    asp: 'Viper', dragon: 'Drache', kraken: 'Krake', giant: 'Riese', hellhound: 'Höllenhund', killer: 'Killer',
    liche: 'Lich', raven: 'Rabe', sabertooth: 'Säbelzahntiger', scorpion: 'Skorpion', skunk: 'Stinktier', wisp: 'Irrlicht',
    // Fashion (Kleidungsstil)
    'generic chic': 'Generisch-Mondän', leisurewear: 'Freizeit', 'urban flash': 'Stadtprotz', businesswear: 'Geschäftlich',
    'high fashion': 'Topmodisch', bohemian: 'Ausgefallen', 'bag lady chic': 'Stadtstreicher-Chic', 'gang colors': 'Gangfarben',
    'nomad leathers': 'Nomaden-Lederkluft', 'asia pop': 'Asia Pop',
    // Fashionware
    biomonitor: 'Biomonitor', chemskin: 'Chemohaut', 'emp threading': 'EMP-Fäden', 'light tattoo': 'Leuchttätowierung',
    skinwatch: 'Hautuhr', techhair: 'Kunsthaar',
    // Night City vocabulary
    'combat zone': 'Kampfzone', corporation: 'Konzern', 'corporate zone': 'Konzernzone', gang: 'Gang', boostergang: 'Boostergang',
    'nomad group': 'Nomadenrudel', agent: 'Agent', ai: 'KI', av: 'AV', cyberdeck: 'Cyberdeck', ice: 'ICE', 'black ice': 'Schwarzes ICE',
    eurobucks: 'Eurodollar', edgerunner: 'Edgerunner', braindance: 'Braindance', cyberpsycho: 'Cyberpsycho', chrome: 'Chrom',
    cyberware: 'Cyberware', fashionware: 'Fashionware', 'data pool': 'Datenpool', 'data term': 'DataTerm',
    'net architecture': 'NET-Architektur', 'midnight market': 'Mitternachtsmarkt', 'night market': 'Nachtmarkt',
    meatspace: 'Fleischraum', vendit: 'Vendit', screamsheet: 'Screamsheet', 'memory chip': 'Speicherchip',
    flatline: 'flatlinen', choomba: 'Choomba', cyberpsychotic: 'cyberpsychotisch', kibble: 'Kibble', bodega: 'Bodega',
    netrun: 'Netrun', autofire: 'Automatikfeuer', glitch: 'glitchen', glitchy: 'fehlerhaft',
    // dice words inside entries
    evens: 'gerade', odds: 'ungerade', or: 'oder',
  };

  /* Fixes where Wiktionary's first sense misses the street meaning ("fast" → "fest"). */
  const OVERRIDE = {
    verb: {
      alert: 'alarmieren', bolt: 'abhauen', breach: 'durchbrechen', crack: 'knacken', extract: 'extrahieren',
      fire: 'feuern', frame: 'reinlegen', gamble: 'zocken', groom: 'anwerben', order: 'befehlen', perform: 'auftreten',
      plug: 'einstöpseln', pose: 'posieren', record: 'aufnehmen', rewire: 'neu verkabeln', scramble: 'stören',
      skulk: 'herumschleichen', smash: 'zertrümmern', spark: 'entfachen', strike: 'zuschlagen', stuff: 'vollstopfen',
      surge: 'anschwellen', trace: 'aufspüren', watch: 'beobachten', leak: 'durchsickern lassen', chill: 'chillen',
    },
    noun: {
      camera: 'Kamera', 'cargo container': 'Frachtcontainer', circuit: 'Schaltkreis', clothing: 'Kleidung', club: 'Club',
      'cube hotel': 'Kapselhotel', drugs: 'Drogen', firefight: 'Schusswechsel', graffiti: 'Graffiti', mainline: 'Hauptleitung',
      minion: 'Handlanger', music: 'Musik', operative: 'Einsatzkraft', patch: 'Patch', skyline: 'Skyline', sprawl: 'Ballungsraum',
      television: 'Fernseher', vault: 'Tresorraum', acquaintance: 'Bekannte(r)', cousin: 'Cousin(e)',
      'distant relative': 'entfernte(r) Verwandte(r)', 'former friend': 'Ex-Freund(in)', 'ex-lover': 'Ex-Partner(in)',
      nemesis: 'Erzfeind', sibling: 'Geschwister', spouse: 'Ehepartner(in)', rival: 'Rivale', employee: 'Angestellte(r)',
      'best friend': 'beste(r) Freund(in)', friend: 'Freund(in)', lover: 'Geliebte(r)', parent: 'Elternteil',
    },
    adj: {
      augmented: 'augmentiert', compromised: 'kompromittiert', connected: 'vernetzt', corporate: 'Konzern-', cracked: 'geknackt',
      'cutting edge': 'hochmodern', encased: 'ummantelt', engineered: 'konstruiert', fast: 'schnell', gritty: 'dreckig',
      neon: 'Neon-', ominous: 'unheilvoll', overclocked: 'übertaktet', pulsing: 'pulsierend', radiant: 'strahlend',
      rugged: 'robust', seedy: 'zwielichtig', tangled: 'verheddert', twisted: 'verdreht',
      angry: 'wütend', appreciative: 'dankbar', aroused: 'erregt', belligerent: 'streitlustig', desperate: 'verzweifelt',
      giddy: 'albern', happy: 'glücklich', hateful: 'hasserfüllt', hopeful: 'hoffnungsvoll', manic: 'manisch',
      perturbed: 'beunruhigt', tense: 'angespannt', wary: 'misstrauisch',
    },
  };

  const LS = 'netrun-solo:dict:v1';
  const POS = { verb: ['Verb'], noun: ['Noun', 'Proper noun'], adj: ['Adjective', 'Participle'], any: [] };
  const ALL_POS = ['Noun', 'Verb', 'Adjective', 'Adverb', 'Phrase', 'Proper noun', 'Participle', 'Interjection'];

  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(LS) || '{}'); } catch { cache = {}; }
  let saveT = 0;
  const persist = () => {
    clearTimeout(saveT);
    saveT = setTimeout(() => { try { localStorage.setItem(LS, JSON.stringify(cache)); } catch { /* quota */ } }, 300);
  };

  /* ---------- wikitext parsing ---------- */
  function englishPart(wt) {
    const m = wt.match(/(^|\n)==English==\n([\s\S]*?)(?=\n==[^=]|$)/);
    return m ? m[2] : '';
  }
  /** POS sections ("===Verb===" or "====Verb====") with their text. */
  function posSections(en) {
    const out = [];
    const re = /\n(={3,5})\s*([^=\n]+?)\s*\1\s*(?=\n)/g;
    const heads = [];
    let m;
    while ((m = re.exec('\n' + en))) heads.push({ name: m[2], level: m[1].length, at: m.index + m[0].length });
    for (let i = 0; i < heads.length; i++) {
      const h = heads[i];
      if (!ALL_POS.includes(h.name)) continue;
      // section ends at the next heading of the same or higher level that is a POS or Etymology
      let end = en.length + 1;
      for (let j = i + 1; j < heads.length; j++) {
        if (heads[j].level <= h.level) { end = heads[j].at; break; }
      }
      out.push({ pos: h.name, text: ('\n' + en).slice(h.at, end) });
    }
    return out;
  }
  const T_RE = /\{\{tt?\+?\|de\|([^|}]+)((?:\|[^}]*)?)\}\}/g;
  function germanIn(block) {
    const line = block.split('\n').find((l) => /^\*\s*German:/.test(l));
    if (!line) return [];
    const res = [];
    let m;
    T_RE.lastIndex = 0;
    while ((m = T_RE.exec(line))) {
      const w = m[1].replace(/\[\[|\]\]/g, '').trim();
      if (w && !res.includes(w)) res.push(w);
    }
    return res;
  }
  /** Translation tables of a POS section, primary sense first. */
  function translationsOf(sec) {
    const tables = [];
    const re = /\{\{trans-top(?:-see|-also)?(?:\|[^}]*)?\}\}([\s\S]*?)\{\{trans-bottom\}\}/g;
    let m;
    while ((m = re.exec(sec))) tables.push(germanIn(m[1]));
    const words = [];
    for (const t of tables) for (const w of t) if (!words.includes(w)) words.push(w);
    return {
      first: tables.find((t) => t.length) || [],
      words,
      see: (sec.match(/\{\{trans-see\|([^|}]+)/) || [])[1] || null,
      sub: /\{\{(?:see translation subpage|checksense-subpage)/i.test(sec),
    };
  }
  /** Lemma of an inflected form: {{infl of|en|chrome||ed-form}}, {{past participle of|en|wear}}. */
  function lemmaOf(en) {
    let m = en.match(/\{\{(?:infl|inflection) of\|en\|([^|}]+)\|[^|}]*\|([^|}]+)/);
    if (m) {
      const k = /ed-form|past|pp/.test(m[2]) ? 'ed' : /ing-form|pres/.test(m[2]) ? 'ing' : /^p$|plural/.test(m[2]) ? 'p' : null;
      if (k) return { word: m[1].trim(), kind: k };
    }
    m = en.match(/\{\{(past participle|present participle|plural) of\|en\|([^|}]+)/);
    if (m) return { word: m[2].trim(), kind: { 'past participle': 'ed', 'present participle': 'ing', plural: 'p' }[m[1]] };
    return null;
  }

  /* ---------- fetching ---------- */
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const api = (host) => `https://${host}.wiktionary.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main`
    + '&format=json&formatversion=2&origin=*&redirects=1&titles=';
  async function fetchPages(titles, host = 'en') {
    const out = {};
    for (let i = 0; i < titles.length; i += 20) {
      const chunk = titles.slice(i, i + 20);
      if (i) await sleep(400);
      let r, tries = 0;
      for (;;) {
        r = await fetch(api(host) + encodeURIComponent(chunk.join('|')));
        if (r.status !== 429 || ++tries > 4) break;
        await sleep(1500 * tries * tries);
      }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const alias = {};
      for (const n of j.query?.normalized || []) alias[n.to] = n.from;
      for (const n of j.query?.redirects || []) alias[n.to] = alias[n.from] || n.from;
      for (const p of j.query?.pages || []) {
        const wt = p.revisions?.[0]?.slots?.main?.content || '';
        out[p.title] = wt;
        if (alias[p.title]) out[alias[p.title]] = wt;
      }
    }
    return out;
  }

  const lookupTitle = (w) => (/^[A-Z0-9]{2,}$/.test(w) ? w : w.toLowerCase());
  const pickFor = (pos) => (pos === 'any' ? ALL_POS : POS[pos]);

  function extract(wt, pos) {
    const none = { words: [], see: null, sub: false, lemma: null };
    const en = englishPart(wt);
    if (!en) return none;
    const want = pickFor(pos);
    // only the wanted part of speech: "hide" (verb) must not become "Haut" (noun)
    for (const s of posSections(en).filter((x) => want.includes(x.pos))) {
      const tr = translationsOf(s.text);
      if (tr.first.length) return { ...none, words: tr.first.slice(0, 2) };
      if (tr.see) return { ...none, see: tr.see };
      if (tr.sub) return { ...none, sub: true };
    }
    return { ...none, lemma: lemmaOf(en) };
  }
  function fromSubpage(wt, pos) {
    const secs = posSections('\n' + wt.replace(/^[\s\S]*?(?=\n=)/, ''));
    const want = pickFor(pos);
    const s = secs.find((x) => want.includes(x.pos)) || secs[0];
    return s ? translationsOf(s.text).first.slice(0, 2) : [];
  }

  /** Translate a list of single words/phrases (same part of speech). */
  async function lookup(words, pos) {
    const todo = [...new Set(words)].filter((w) => !(pos + '|' + w in cache));
    if (!todo.length) return;
    const put = (w, res) => { cache[pos + '|' + w] = res; };
    const titleOf = Object.fromEntries(todo.map((w) => [w, lookupTitle(w)]));
    const pages = await fetchPages([...new Set(Object.values(titleOf))]);
    const follow = {}; // word -> { title, pos, kind }
    for (const w of todo) {
      const ex = extract(pages[titleOf[w]] || '', pos);
      if (ex.words.length) put(w, ex.words);
      else if (ex.see) follow[w] = { title: ex.see, pos };
      else if (ex.sub) follow[w] = { title: titleOf[w] + '/translations', pos, sub: true };
      else if (ex.lemma) follow[w] = { title: ex.lemma.word, pos: ex.lemma.kind === 'p' ? 'noun' : 'verb', kind: ex.lemma.kind };
      else put(w, []);
    }
    // 2nd hop: trans-see, translation subpage or lemma ("chromed" → "chrome")
    const next = Object.keys(follow);
    const inflect = {}; // word -> { de, kind } needing German inflection
    if (next.length) {
      const pages2 = await fetchPages([...new Set(next.map((w) => follow[w].title))]);
      for (const w of next) {
        const f = follow[w], wt = pages2[f.title] || '';
        const res = f.sub ? fromSubpage(wt, f.pos) : extract(wt, f.pos).words;
        const de1 = (res[0] || '').replace(/^sich\s+/, '');
        if (!f.kind || !res.length) put(w, res);
        else if (f.kind === 'ing') put(w, /^\S+n$/.test(de1) ? [de1 + 'd'] : []); // Partizip I: flackern → flackernd
        else if (/^\S+$/.test(de1)) inflect[w] = { de: de1, kind: f.kind, base: res };
        else put(w, f.kind === 'p' ? res : []);
      }
    }
    // 3rd hop: German forms from de.wiktionary (Partizip II, Nominativ Plural)
    const inf = Object.keys(inflect);
    if (inf.length) {
      const pages3 = await fetchPages([...new Set(inf.map((w) => inflect[w].de))], 'de');
      for (const w of inf) {
        const { de: d, kind, base } = inflect[w];
        const wt = pages3[d] || '';
        const m = kind === 'ed' ? wt.match(/\|Partizip II=\s*([^\n|}]+)/) : wt.match(/\|Nominativ Plural(?: 1)?=\s*([^\n|}]+)/);
        const form = m && m[1].trim();
        put(w, form && form !== '—' ? [form] : kind === 'p' ? base : []);
      }
    }
    persist();
  }

  /* ---------- public helpers ---------- */
  const gKey = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
  /** Split an entry into lookup parts: "Aunt/Uncle" → ["Aunt","Uncle"]. */
  const parts = (s) => s.split(/\s*\/\s*/).map((x) => x.trim()).filter(Boolean);
  const isWordy = (s) => s.length <= 40 && s.split(/\s+/).length <= 3 && /^[A-Za-z][A-Za-z' -]*$/.test(s);

  function glossaryOf(s) {
    const k = gKey(s);
    if (GLOSSARY[k]) return GLOSSARY[k];
    // "Dragon (evens) or Kraken (odds)" — every token known?
    const toks = s.split(/(\s+|[()])/);
    let hit = false, ok = true;
    const out = toks.map((tk) => {
      if (!tk.trim() || /^[()]$/.test(tk)) return tk;
      const g = GLOSSARY[tk.toLowerCase()];
      if (g) { if (!['or', 'evens', 'odds'].includes(tk.toLowerCase())) hit = true; return g; }
      ok = false; return tk;
    }).join('');
    return hit && ok ? out : null;
  }

  /** German for an entry, or null. Uses only the glossary and the cache. */
  function de(s, pos) {
    if (!s) return null;
    const g = glossaryOf(s);
    if (g) return g;
    const ps = parts(s);
    if (!ps.length || !ps.every(isWordy)) return null;
    const res = ps.map((p) => OVERRIDE[pos]?.[gKey(p)] || GLOSSARY[gKey(p)] || (cache[pos + '|' + p] || [])[0] || null);
    return res.every(Boolean) ? res.join('/') : null;
  }
  /** All words of a list that still need a dictionary lookup. */
  function missing(list, pos) {
    const out = [];
    for (const s of list) {
      if (!s || glossaryOf(s)) continue;
      for (const p of parts(s)) {
        if (isWordy(p) && !OVERRIDE[pos]?.[gKey(p)] && !GLOSSARY[gKey(p)] && !(pos + '|' + p in cache)) out.push(p);
      }
    }
    return [...new Set(out)];
  }
  function clear() { cache = {}; try { localStorage.removeItem(LS); } catch { /* ignore */ } }
  const size = () => Object.keys(cache).length;

  root.SoloDict = { de, missing, lookup, clear, size, glossaryOf, _extract: extract, _cache: () => cache };
})(typeof window !== 'undefined' ? window : globalThis);
