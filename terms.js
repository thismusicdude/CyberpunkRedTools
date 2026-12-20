/* =========================================================
   TERMS//DB — Cyberpunk RED terms, German ↔ English.
   Only names and abbreviations (no rules text). The German terms
   follow the official German core rulebook; the English ones the
   English core rulebook and the Netrunning Deck cards.
   Own terms are stored in this browser only.
   ========================================================= */
'use strict';

(function () {
  /** [German, English, category, note?] */
  const T = [
    // ---- Attributes
    ['Intelligenz (INT)', 'Intelligence (INT)', 'att'], ['Wille (WIL)', 'Willpower (WILL)', 'att'],
    ['Coolness (COO)', 'Cool (COOL)', 'att'], ['Empathie (EMP)', 'Empathy (EMP)', 'att'],
    ['Technik (TCH)', 'Technique (TECH)', 'att'], ['Reflexe (REF)', 'Reflexes (REF)', 'att'],
    ['Glück (GLK)', 'Luck (LUCK)', 'att'], ['Kraft (KRA)', 'Body (BODY)', 'att'],
    ['Geschicklichkeit (GES)', 'Dexterity (DEX)', 'att'], ['Bewegung (BEW)', 'Movement (MOVE)', 'att'],
    ['Attribut (ATT)', 'Statistic (STAT)', 'att'],
    ['Trefferpunkte (TP)', 'Hit Points (HP)', 'att'], ['Menschlichkeit (MEN)', 'Humanity (HUM)', 'att'],
    ['Wundschwelle', 'Wound Threshold', 'att'], ['Traumaprobe', 'Death Save', 'att'],
    // ---- Skills
    ['Konzentration', 'Concentration', 'skill'], ['Objekt verbergen/entdecken', 'Conceal/Reveal Object', 'skill'],
    ['Lippenlesen', 'Lip Reading', 'skill'], ['Wahrnehmung', 'Perception', 'skill'], ['Spurensuche', 'Tracking', 'skill'],
    ['Athletik', 'Athletics', 'skill'], ['Kontorsionist', 'Contortionist', 'skill'], ['Tanzen', 'Dance', 'skill'],
    ['Ausdauer', 'Endurance', 'skill'], ['Folter/Drogen widerstehen', 'Resist Torture/Drugs', 'skill'],
    ['Heimlichkeit', 'Stealth', 'skill'], ['Bodenfahrzeug lenken', 'Drive Land Vehicle', 'skill'],
    ['Luftfahrzeug lenken', 'Pilot Air Vehicle', 'skill'], ['Wasserfahrzeug lenken', 'Pilot Sea Vehicle', 'skill'],
    ['Reiten', 'Riding', 'skill'], ['Buchführung', 'Accounting', 'skill'], ['Umgang mit Tieren', 'Animal Handling', 'skill'],
    ['Bürokratie', 'Bureaucracy', 'skill'], ['Betriebswirtschaft', 'Business', 'skill'], ['Verfassen', 'Composition', 'skill'],
    ['Kriminologie', 'Criminology', 'skill'], ['Kryptografie', 'Cryptography', 'skill'], ['Schlussfolgern', 'Deduction', 'skill'],
    ['Allgemeinwissen', 'Education', 'skill'], ['Glücksspiel', 'Gamble', 'skill'], ['Sprache', 'Language', 'skill'],
    ['Datensuche', 'Library Search', 'skill'], ['Ortskunde', 'Local Expert', 'skill'], ['Naturwissenschaft', 'Science', 'skill'],
    ['Taktik', 'Tactics', 'skill'], ['Wildnisleben', 'Wilderness Survival', 'skill'], ['Faustkampf', 'Brawling', 'skill'],
    ['Ausweichen', 'Evasion', 'skill'], ['Kampfkunst', 'Martial Arts', 'skill'], ['Nahkampfwaffen', 'Melee Weapon', 'skill'],
    ['Schauspiel', 'Acting', 'skill'], ['Musikinstrument', 'Play Instrument', 'skill'], ['Bogenschießen', 'Archery', 'skill'],
    ['Automatisches Feuer', 'Autofire', 'skill'], ['Handfeuerwaffen', 'Handgun', 'skill'], ['Schwere Waffen', 'Heavy Weapons', 'skill'],
    ['Langwaffen', 'Shoulder Arms', 'skill'], ['Bestechung', 'Bribery', 'skill'], ['Konversation', 'Conversation', 'skill'],
    ['Menschenkenntnis', 'Human Perception', 'skill'], ['Verhören', 'Interrogation', 'skill'], ['Überreden', 'Persuasion', 'skill'],
    ['Körperpflege', 'Personal Grooming', 'skill'], ['Gassenwissen', 'Streetwise', 'skill'], ['Handel', 'Trading', 'skill'],
    ['Garderobe', 'Wardrobe & Style', 'skill'], ['Luftfahrzeugtechnik', 'Air Vehicle Tech', 'skill'], ['Basistechnik', 'Basic Tech', 'skill'],
    ['Cybertech', 'Cybertech', 'skill'], ['Sprengtechnik', 'Demolitions', 'skill'],
    ['Elektronik/Sicherheitstechnik', 'Electronics/Security Tech', 'skill'], ['Erste Hilfe', 'First Aid', 'skill'],
    ['Fälschen', 'Forgery', 'skill'], ['Bodenfahrzeugtechnik', 'Land Vehicle Tech', 'skill'],
    ['Künstlerische Gestaltung', 'Paint/Draw/Sculpt', 'skill'], ['Notfallmedizin', 'Paramedic', 'skill'],
    ['Fotografieren/Filmen', 'Photography/Film', 'skill'], ['Schloss knacken', 'Pick Lock', 'skill'],
    ['Taschendiebstahl', 'Pick Pocket', 'skill'], ['Wasserfahrzeugtechnik', 'Sea Vehicle Tech', 'skill'], ['Waffentechnik', 'Weaponstech', 'skill'],
    ['Fertigkeit', 'Skill', 'skill'],
    // ---- Roles and Role Abilities
    ['Rockster', 'Rockerboy', 'role'], ['Solo', 'Solo', 'role'], ['Netrunner', 'Netrunner', 'role'], ['Tech', 'Tech', 'role'],
    ['MediTech', 'Medtech', 'role'], ['Media', 'Media', 'role'], ['Konzerner', 'Exec', 'role'], ['Gesetzeshüter', 'Lawman', 'role'],
    ['Schieber', 'Fixer', 'role'], ['Nomade', 'Nomad', 'role'], ['Rollenfähigkeit', 'Role Ability', 'role'],
    ['Charismatische Wirkung', 'Charismatic Impact', 'role', 'Rockster'], ['Kampfsinn', 'Combat Awareness', 'role', 'Solo'],
    ['Interface', 'Interface', 'role', 'Netrunner'], ['Bastler', 'Maker', 'role', 'Tech'], ['Medizin', 'Medicine', 'role', 'MediTech'],
    ['Glaubwürdigkeit', 'Credibility', 'role', 'Media'], ['Teamwork', 'Teamwork', 'role', 'Konzerner / Exec'],
    ['Verstärkung', 'Backup', 'role', 'Gesetzeshüter / Lawman'], ['Beschaffung', 'Operator', 'role', 'Schieber / Fixer'],
    ['Moto', 'Moto', 'role', 'Nomade / Nomad'], ['Lebensweg', 'Lifepath', 'role'],
    // ---- Rules and combat
    ['Schwierigkeitsgrad (SG)', 'Difficulty Value (DV)', 'rule'], ['Kritischer Erfolg', 'Critical Success', 'rule'],
    ['Kritischer Fehlschlag', 'Critical Failure', 'rule'], ['Kritische Verletzung', 'Critical Injury', 'rule'],
    ['Leicht Verwundet', 'Lightly Wounded', 'rule'], ['Schwer Verwundet', 'Seriously Wounded', 'rule'],
    ['Tödlich Verwundet', 'Mortally Wounded', 'rule'], ['Stabilisieren', 'Stabilization', 'rule'],
    ['Schutzwert (SW)', 'Stopping Power (SP)', 'rule'], ['Angriffsfolge (AF)', 'Rate of Fire (ROF)', 'rule'],
    ['Unterdrückungsfeuer', 'Suppressive Fire', 'rule'], ['Gezielter Schuss', 'Aimed Shot', 'rule'],
    ['Alternative Feuermodi', 'Alternate Fire Modes', 'rule'], ['Initiative', 'Initiative', 'rule'],
    ['Bewegungsaktion', 'Move Action', 'rule'], ['Deckung', 'Cover', 'rule'], ['Willensduell', 'Facedown', 'rule'],
    ['Ruf', 'Reputation', 'rule'], ['Lernpunkte', 'Improvement Points (IP)', 'rule'],
    ['Stellvertreter', 'Lieutenant', 'rule', 'mittelstufiger Gegner / mid-level enemy'],
    ['Cyberpsychose', 'Cyberpsychosis', 'rule'], ['Therapie', 'Therapy', 'rule'], ['Spielleiter (SL)', 'Game Master (GM)', 'rule'],
    ['Nichtspielercharakter (NSC)', 'Non-Player Character (NPC)', 'rule'],
    // ---- Weapons and armor
    ['Leichte Nahkampfwaffe', 'Light Melee Weapon', 'gear'], ['Mittlere Nahkampfwaffe', 'Medium Melee Weapon', 'gear'],
    ['Schwere Nahkampfwaffe', 'Heavy Melee Weapon', 'gear'], ['Sehr Schwere Nahkampfwaffe', 'Very Heavy Melee Weapon', 'gear'],
    ['Mittelschwere Pistole', 'Medium Pistol', 'gear'], ['Schwere Pistole', 'Heavy Pistol', 'gear'],
    ['Sehr Schwere Pistole', 'Very Heavy Pistol', 'gear'], ['MP', 'SMG', 'gear'], ['Schwere MP', 'Heavy SMG', 'gear'],
    ['Flinte', 'Shotgun', 'gear'], ['Sturmgewehr', 'Assault Rifle', 'gear'], ['Scharfschützengewehr', 'Sniper Rifle', 'gear'],
    ['Bögen & Armbrüste', 'Bows & Crossbows', 'gear'], ['Granatwerfer', 'Grenade Launcher', 'gear'],
    ['Raketenwerfer', 'Rocket Launcher', 'gear'], ['Basismunition', 'Basic Ammunition', 'gear'],
    ['Lederkluft', 'Leathers', 'gear'], ['Kevlar', 'Kevlar', 'gear'], ['Leichter Panzeranzug', 'Light Armorjack', 'gear'],
    ['Bodyweight-Anzug', 'Bodyweight Suit', 'gear'], ['Mittelschwerer Panzeranzug', 'Medium Armorjack', 'gear'],
    ['Schwerer Panzeranzug', 'Heavy Armorjack', 'gear'], ['Flakanzug', 'Flak', 'gear'], ['Metalgear', 'Metalgear', 'gear'],
    ['Kugelsicherer Schild', 'Bulletproof Shield', 'gear'], ['Neuralverbindung', 'Neural Link', 'gear'],
    ['Interface-Buchsen', 'Interface Plugs', 'gear'], ['Virtuality-Brille', 'Virtuality Goggles', 'gear'],
    ['Cyberdeck', 'Cyberdeck', 'gear'], ['Ripper', 'Ripperdoc', 'gear'], ['Eurodollar (eb)', 'Eurobucks (eb)', 'gear'],
    // ---- Netrunning
    ['NET-Architektur', 'NET Architecture', 'net'], ['Netrun', 'Netrun', 'net'], ['Einklinken', 'Jack In', 'net'],
    ['Ausklinken', 'Jack Out', 'net'], ['NET-Aktion', 'NET Action', 'net'], ['Fleischaktion', 'Meat Action', 'net'],
    ['Fleischraum', 'Meatspace', 'net'], ['Interface-App', 'Interface Ability', 'net'], ['Stockwerk', 'Floor', 'net'],
    ['Zugangspunkt', 'Access Point', 'net'], ['Kontrollknoten', 'Control Node', 'net'], ['Passwort', 'Password', 'net'],
    ['Datei', 'File', 'net'], ['Hirnschaden', 'Brain Damage', 'net'],
    ['Scanner', 'Scanner', 'net', 'Interface-App'], ['Hintertür', 'Backdoor', 'net', 'Interface-App'],
    ['Deckmantel', 'Cloak', 'net', 'Interface-App'], ['Kontrolle', 'Control', 'net', 'Interface-App'],
    ['Auswertung', 'Eye-Dee', 'net', 'Interface-App'], ['Kundschafter', 'Pathfinder', 'net', 'Interface-App'],
    ['Abgang', 'Slide', 'net', 'Interface-App'], ['Virus', 'Virus', 'net', 'Interface-App'], ['Schocker', 'Zap', 'net', 'Interface-App'],
    ['Wahrnehmung (WAH)', 'Perception (PER)', 'net', 'Programmwert'], ['Tempo (TEM)', 'Speed (SPD)', 'net', 'Programmwert'],
    ['Angriff (ANG)', 'Attack (ATK)', 'net', 'Programmwert'], ['Verteidigung (VER)', 'Defense (DEF)', 'net', 'Programmwert'],
    ['Integrität (ITG)', 'REZ', 'net', 'Programmwert'], ['integriert', 'rezzed', 'net'], ['desintegriert', 'derezzed', 'net'],
    ['Verstärker', 'Booster', 'net', 'Programmklasse'], ['Verteidiger', 'Defender', 'net', 'Programmklasse'],
    ['Angreifer', 'Attacker', 'net', 'Programmklasse'], ['Anti-Personen', 'Anti-Personnel', 'net', 'Programmklasse'],
    ['Anti-Programm', 'Anti-Program', 'net', 'Programmklasse'], ['Schwarzes ICE', 'Black ICE', 'net'], ['Dämon', 'Demon', 'net'],
    // ---- Programs (Netrunning Deck)
    ['Verwischen', 'Eraser', 'prog', 'Verstärker / Booster'], ['Seh dich', 'See Ya', 'prog', 'Verstärker / Booster'],
    ['Speedy Gonzalvez', 'Speedy Gonzalvez', 'prog', 'Verstärker / Booster'], ['Wurm', 'Worm', 'prog', 'Verstärker / Booster'],
    ['Panzer', 'Armor', 'prog', 'Verteidiger / Defender'], ['Flak', 'Flak', 'prog', 'Verteidiger / Defender'],
    ['Schild', 'Shield', 'prog', 'Verteidiger / Defender'],
    ['Bannhammer', 'Banhammer', 'prog', 'Anti-Programm-Angreifer'], ['Schwert', 'Sword', 'prog', 'Anti-Programm-Angreifer'],
    ['DeckKRASH', 'DeckKRASH', 'prog', 'Anti-Personen-Angreifer'], ['Höllenblitz', 'Hellbolt', 'prog', 'Anti-Personen-Angreifer'],
    ['Nervenfetzer', 'Nervescrub', 'prog', 'Anti-Personen-Angreifer'], ['Giftiger Tod', 'Poison Flatline', 'prog', 'Anti-Programm-Angreifer'],
    ['Superkleber', 'Superglue', 'prog', 'Anti-Personen-Angreifer'], ['Hirnblitz', 'Vrizzbolt', 'prog', 'Anti-Personen-Angreifer'],
    // ---- Black ICE and Demons
    ['Viper', 'Asp', 'ice', 'Anti-Personen'], ['Riese', 'Giant', 'ice', 'Anti-Personen'], ['Höllenhund', 'Hellhound', 'ice', 'Anti-Personen'],
    ['Krake', 'Kraken', 'ice', 'Anti-Personen'], ['Lich', 'Liche', 'ice', 'Anti-Personen'], ['Rabe', 'Raven', 'ice', 'Anti-Personen'],
    ['Skorpion', 'Scorpion', 'ice', 'Anti-Personen'], ['Stinktier', 'Skunk', 'ice', 'Anti-Personen'], ['Irrlicht', 'Wisp', 'ice', 'Anti-Personen'],
    ['Drache', 'Dragon', 'ice', 'Anti-Programm'], ['Killer', 'Killer', 'ice', 'Anti-Programm'], ['Säbelzahntiger', 'Sabertooth', 'ice', 'Anti-Programm'],
    ['Imp', 'Imp', 'ice', 'Dämon / Demon'], ['Ifrit', 'Efreet', 'ice', 'Dämon / Demon'], ['Balron', 'Balron', 'ice', 'Dämon / Demon'],
    // ---- Night City
    ['Kampfzone', 'Combat Zone', 'world'], ['Konzern', 'Corporation', 'world'], ['Konzernzone', 'Corporate Zone', 'world'],
    ['Mitternachtsmarkt', 'Midnight Market', 'world'], ['Nachtmarkt', 'Night Market', 'world'],
    ['Rote Ära', 'Time of the Red', 'world'], ['Chrom', 'Chrome', 'world'], ['Edgerunner', 'Edgerunner', 'world'],
    ['Generisch-Mondän', 'Generic Chic', 'world', 'Kleidungsstil'], ['Freizeit', 'Leisurewear', 'world', 'Kleidungsstil'],
    ['Stadtprotz', 'Urban Flash', 'world', 'Kleidungsstil'], ['Geschäftlich', 'Businesswear', 'world', 'Kleidungsstil'],
    ['Topmodisch', 'High Fashion', 'world', 'Kleidungsstil'], ['Ausgefallen', 'Bohemian', 'world', 'Kleidungsstil'],
    ['Stadtstreicher-Chic', 'Bag Lady Chic', 'world', 'Kleidungsstil'], ['Gangfarben', 'Gang Colors', 'world', 'Kleidungsstil'],
    ['Nomaden-Lederkluft', 'Nomad Leathers', 'world', 'Kleidungsstil'], ['Asia Pop', 'Asia Pop', 'world', 'Kleidungsstil'],
  ];
  const CATS = {
    att: ['Attribute', 'Stats'], skill: ['Fertigkeiten', 'Skills'], role: ['Rollen', 'Roles'], rule: ['Regeln & Kampf', 'Rules & combat'],
    gear: ['Ausrüstung', 'Gear'], net: ['Netrunning', 'Netrunning'], prog: ['Programme', 'Programs'],
    ice: ['Schwarzes ICE & Dämonen', 'Black ICE & Demons'], world: ['Night City', 'Night City'], own: ['Eigene', 'Own'],
  };
  const LS_OWN = 'netrun-terms:own:v1';
  const L = {
    de: { q: 'Begriff suchen – deutsch oder englisch …', all: 'Alle', hits: '{n} Begriffe', none: 'Kein Treffer.', wikt: 'Im Wiktionary nachschlagen',
      de: 'Deutsch', en: 'Englisch', cat: 'Bereich', note: 'Hinweis', copied: 'Kopiert: {t}', copyT: 'Klicken zum Kopieren',
      ownTitle: 'Eigener Begriff', ownAdd: 'Hinzufügen', ownDel: 'Löschen', ownHint: 'Eigene Begriffe bleiben nur in diesem Browser.',
      intro: 'Begriffe aus Cyberpunk RED in beiden Sprachen: deutsches Grundregelwerk ↔ englisches Core Rulebook und Netrunning-Deck. Nur Namen, kein Regeltext.' },
    en: { q: 'Search a term – German or English …', all: 'All', hits: '{n} terms', none: 'No match.', wikt: 'Look it up on Wiktionary',
      de: 'German', en: 'English', cat: 'Area', note: 'Note', copied: 'Copied: {t}', copyT: 'Click to copy',
      ownTitle: 'Own term', ownAdd: 'Add', ownDel: 'Delete', ownHint: 'Own terms stay in this browser only.',
      intro: 'Cyberpunk RED terms in both languages: German core rulebook ↔ English core rulebook and Netrunning Deck. Names only, no rules text.' },
  };

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fold = (s) => String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/([aou])e/g, '$1');
  let own = (() => { try { return JSON.parse(localStorage.getItem(LS_OWN) || '[]'); } catch { return []; } })();
  let lang = (() => {
    const u = new URLSearchParams(location.search).get('lang');
    const s = u || localStorage.getItem('netrun-gm:lang') || (navigator.language || 'de').slice(0, 2);
    return L[s] ? s : 'de';
  })();
  const tr = (k, v) => (L[lang][k] || k).replace(/\{(\w+)\}/g, (m, x) => (v && x in v ? v[x] : m));
  const ui = { q: new URLSearchParams(location.search).get('q') || '', cat: '' };

  const all = () => T.map(([de, en, cat, note]) => ({ de, en, cat, note }))
    .concat(own.map((o, i) => ({ ...o, cat: 'own', i })));

  /** Score: 3 = whole term, 2 = start of a word, 1 = anywhere; 0 = no match. */
  function score(e, q) {
    if (!q) return 1;
    let best = 0;
    for (const s of [e.de, e.en, e.note || '']) {
      const f = fold(s);
      const bare = f.replace(/\s*\([^)]*\)/g, '');
      if (f === q || bare === q || (f.match(/\(([^)]*)\)/) || [])[1] === q) return 3;
      const k = f.indexOf(q);
      if (k < 0) continue;
      best = Math.max(best, k === 0 || /[\s/(-]/.test(f[k - 1]) ? 2 : 1);
    }
    return best;
  }

  function render() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
    document.querySelectorAll('[data-tr]').forEach((el) => { el.textContent = tr(el.dataset.tr); });
    document.querySelectorAll('[data-tr-ph]').forEach((el) => { el.placeholder = tr(el.dataset.trPh); });
    const li = lang === 'de' ? 0 : 1;
    const q = fold(ui.q.trim());
    const rows = all().map((e) => ({ e, s: score(e, q) })).filter((r) => r.s && (!ui.cat || r.e.cat === ui.cat));
    if (q) rows.sort((a, b) => b.s - a.s);
    const counts = {};
    all().forEach((e) => { if (score(e, q)) counts[e.cat] = (counts[e.cat] || 0) + 1; });
    $('#cats').innerHTML = `<button class="${ui.cat ? '' : 'on'}" data-cat="">${esc(tr('all'))}</button>`
      + Object.entries(CATS).filter(([k]) => k !== 'own' || own.length)
        .map(([k, v]) => `<button class="${ui.cat === k ? 'on' : ''}" data-cat="${k}">${esc(v[li])} <small>${counts[k] || 0}</small></button>`).join('');
    $('#hits').textContent = tr('hits', { n: rows.length });
    const cell = (s, l) => `<td class="term" lang="${l}" title="${esc(tr('copyT'))}" data-copy="${esc(s)}">${esc(s)}</td>`;
    $('#rows').innerHTML = rows.map(({ e }) => `<tr>${cell(e.de, 'de')}${cell(e.en, 'en')}
      <td class="t-cat">${esc(CATS[e.cat][li])}</td><td class="t-note">${esc(e.note || '')}${e.cat === 'own'
        ? ` <button class="link danger" data-del="${e.i}">${esc(tr('ownDel'))}</button>` : ''}</td></tr>`).join('')
      || `<tr><td colspan="4" class="empty">${esc(tr('none'))}${ui.q.trim()
        ? ` <a href="https://${lang === 'de' ? 'de' : 'en'}.wiktionary.org/w/index.php?search=${encodeURIComponent(ui.q.trim())}" target="_blank" rel="noopener">${esc(tr('wikt'))} ↗</a>` : ''}</td></tr>`;
    const u = new URL(location.href);
    if (ui.q.trim()) u.searchParams.set('q', ui.q.trim()); else u.searchParams.delete('q');
    history.replaceState(null, '', u);
  }

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.h);
    toast.h = setTimeout(() => t.classList.remove('show'), 1600);
  }

  document.addEventListener('click', (e) => {
    const l = e.target.closest('[data-lang]');
    if (l) { lang = l.dataset.lang; localStorage.setItem('netrun-gm:lang', lang); return render(); }
    const c = e.target.closest('[data-cat]');
    if (c) { ui.cat = c.dataset.cat; return render(); }
    const d = e.target.closest('[data-del]');
    if (d) { own.splice(+d.dataset.del, 1); localStorage.setItem(LS_OWN, JSON.stringify(own)); return render(); }
    const cp = e.target.closest('[data-copy]');
    if (cp) navigator.clipboard?.writeText(cp.dataset.copy).then(() => toast(tr('copied', { t: cp.dataset.copy })), () => {});
  });
  $('#q').addEventListener('input', (e) => { ui.q = e.target.value; render(); });
  $('#ownForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const de = f.de.value.trim(), en = f.en.value.trim();
    if (!de || !en) return;
    own.push({ de, en, note: f.note.value.trim() });
    localStorage.setItem(LS_OWN, JSON.stringify(own));
    f.reset();
    ui.cat = 'own';
    render();
    f.de.focus();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); $('#q').focus(); }
  });
  $('#q').value = ui.q;
  render();
  $('#q').focus();
})();
