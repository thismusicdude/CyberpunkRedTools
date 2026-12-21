/* =========================================================
   NETRUN//GM — translations (de / en)
   ========================================================= */
'use strict';

const I18N = {
  de: {
    pageTitle: 'NETRUN//GM — Netrunning Deck Terminal',
    titlePlayer: 'NETRUN//GM — Spieler-Display',
    /* gate */
    gateSub: 'GM-Terminal für NET-Architekturen und Cyberdecks',
    dropTitle: 'Deck-ZIP hier ablegen',
    dropHint: 'oder klicken, um <code>Netrunning_Deck_v2_Individual_PNGs.zip</code> auszuwählen',
    remember: 'Deck in diesem Browser merken (nötig für das Spieler-Fenster)',
    legal: 'Die Kartenbilder sind nicht Teil dieser Seite. Du lädst sie aus deiner eigenen Kopie des Netrunning Decks (© R. Talsorian Games). Die Datei wird nur lokal in deinem Browser gelesen und nirgendwohin hochgeladen.',
    errZipType: 'Bitte eine .zip-Datei wählen.',
    statusReading: 'Lese {f} …',
    statusOk: 'Verbindung steht. Jack-in…',
    errZipRead: 'Die ZIP konnte nicht gelesen werden.',
    bootKnown: '> {k} bekannte Karten, {t} Bilder geladen',
    bootSaved: '> Deck im Browser gespeichert',
    bootError: '> FEHLER: {m}',
    bootPlayer: '> Spieler-Fenster: Im GM-Fenster „Deck merken“ aktivieren oder die ZIP hier laden.',
    errJszip: 'JSZip konnte nicht geladen werden.',
    errNoImages: 'Keine Bilder in der ZIP gefunden.',
    errNotDeck: 'Das sieht nicht nach dem Netrunning Deck aus: keine Kartenrückseite und kein Cover gefunden.',
    ocrTypes: 'Kartentypen {i}/{n}',
    /* header */
    modeGM: 'GM-TERMINAL', modePlayerView: 'SPIELERANSICHT', modePlayerWin: 'SPIELER-DISPLAY',
    turnLabel: 'RUNDE',
    nextTurn: 'Nächste Runde ▸', tNextTurn: 'Neue Runde: benutzte Attack-Programme wieder aufrichten',
    undoBtn: '↶ Undo', tUndo: 'Rückgängig (Strg/Cmd+Z)',
    revealBtn: '◉ Aufdecken', tRevealAll: 'Alle Karten der Architektur aufdecken',
    hideBtn: '◌ Verdecken', tHideAll: 'Alle Karten der Architektur verdecken',
    playerView: 'Spieleransicht', tPlayerView: 'So sieht es die Spielerseite: verdeckte Karten zeigen ihre Rückseite, GM-Notizen sind ausgeblendet',
    shareDv: 'DVs teilen', tShareDv: 'Gewählte DV-Marker auch in der Spieleransicht zeigen',
    shareNotes: 'Notizen teilen', tShareNotes: 'Daten-Notizen von Passwort, Datei und Kontrollknoten auch in der Spieleransicht zeigen (nur aufgedeckte Karten)',
    tSize: 'Kartengröße',
    playerBtn: 'Spieler ⧉', tPlayerBtn: 'Zweites Fenster für Spieler-Bildschirm oder Beamer öffnen',
    sysBtn: 'System ▾',
    mExport: 'Run exportieren (.json)', mImport: 'Run importieren…', mReset: 'Run zurücksetzen (Layout behalten)',
    mClear: 'Alles leeren', mEject: 'Deck auswerfen',
    tLang: 'Sprache',
    mOcr: 'Kartenwerte neu auslesen (OCR)', tOcr: 'Liest REZ und die übrigen Werte per Texterkennung aus deinen Kartenbildern',
    ocrLoading: 'OCR startet…', ocrRunning: 'OCR {i}/{n}', ocrNothing: 'Keine Karten mit Werten gefunden.',
    ocrDone: 'Kartenwerte ausgelesen: {n} Karten.', ocrFail: 'OCR fehlgeschlagen ({m}). Werte kannst du weiter von Hand eintragen.',
    ocrNoLib: 'Texterkennung konnte nicht geladen werden (offline?)',
    logOcr: 'Werte von {n} Karten per OCR ausgelesen',
    statIface: 'Interface', statActions: 'NET-Aktionen', statCombat: 'Combat Number',
    /* panels */
    libTitle: 'Deck', libSearchPh: 'filtern…',
    libHint: 'Klicken fügt hinzu: Programme gehen ins Cyberdeck, alles andere auf die <b>gewählte Ebene</b>. Du kannst Karten auch ziehen.',
    libAvail: '{name} · {n}× im Spiel', libNoMatch: 'Keine Karte passt zum Filter.',
    logTitle: 'Protokoll', clearLog: 'leeren',
    archTitle: 'NET-Architektur', addFloor: '+ Ebene',
    archMeta: '{f} Ebenen · {r}/{t} aufgedeckt',
    deckTitle: 'Cyberdeck', runnerPh: 'Netrunner-Name', tDeckToggle: 'Cyberdeck ein-/ausklappen',
    deckMeta: '{n} Programme · {a} aktiv',
    laneRezzed: 'REZZED', laneRow: 'PROGRAM ROW',
    emptyFloors: 'Noch keine Ebenen. Lege mit „+ Ebene“ den ersten Floor an oder klicke eine Black-ICE-, Demon- oder Floor-Karte in der Bibliothek.',
    emptyFloor: 'Leere Ebene — Karten hierher ziehen',
    emptyPrograms: 'Keine Programme installiert. Klicke links ein Programm an, um es ins Cyberdeck zu legen.',
    groupOther: 'Sonstige Karten',
    /* floors & cards */
    floorWord: 'EBENE', floorNotePh: 'Notiz / Name',
    tRunner: 'Netrunner befindet sich auf dieser Ebene',
    tFloorReveal: 'Ganze Ebene aufdecken/verdecken (Pathfinder)',
    tFloorDel: 'Ebene löschen',
    tDv: 'DV-Marker setzen', notePh: 'Data: Abwehr, Dateiinhalt…',
    tRevealOpen: 'Offen · klicken zum Verdecken', tRevealHidden: 'Verdeckt · klicken zum Aufdecken',
    tInteract: 'Seitlich drehen: {act} erfolgreich', tDerez: 'Derezzen (auf den Kopf drehen)', tRemove: 'Karte entfernen',
    altHidden: 'verdeckte Karte', hidden: 'verdeckt', stampHidden: 'VERDECKT',
    interactGeneric: 'Interaktion', actionShort: 'Aktion',
    actPassword: 'Backdoor', actFile: 'Download', actControlNode: 'Kontrolle',
    rezCur: 'aktuelles REZ', rezMaxAria: 'maximales REZ', tRezMax: 'Max-REZ (per OCR von der Karte gelesen; eigene Eingabe wird für diesen Kartentyp gemerkt)',
    needMax: 'Kein Max-REZ bekannt. Trag es ein oder starte die OCR im System-Menü.',
    /* programs */
    stampSpent: 'VERBRAUCHT', stampUsed: 'BENUTZT',
    tPDeact: 'Deaktivieren: zurück in die Program Row', tPRez: 'Rezzen: Programm aktivieren (nach oben schieben)',
    tPDerez: 'Programm wurde derezzed (auf den Kopf drehen)',
    tPUsed: 'Diese Runde benutzt (seitlich drehen, „Nächste Runde“ richtet es wieder auf)',
    tPSpent: 'Einmal pro Netrun: verbraucht (seitlich und verdeckt)',
    tPDestroy: 'Programm zerstört: Karte zurück ins Deck',
    /* toasts & confirms */
    undoNone: 'Nichts zum Rückgängigmachen.', undoDone: 'Rückgängig gemacht.',
    overLimit: 'Alle {n}× {name} sind schon im Spiel. Karte trotzdem hinzugefügt.',
    playerHint: 'Hinweis: Das Spieler-Fenster braucht das gemerkte Deck. Sonst dort die ZIP erneut laden.',
    confirmReset: 'Run zurücksetzen? Alle Karten werden verdeckt, REZ aufgefüllt und Programme zurück in die Program Row gelegt.',
    confirmClear: 'Wirklich alles leeren? Architektur und Cyberdeck werden gelöscht.',
    confirmEject: 'Deck auswerfen? Die gemerkten Kartenbilder werden aus diesem Browser gelöscht. Dein Run bleibt erhalten.',
    confirmFloorDel: 'Ebene {n} mit {c} Karte(n) löschen?',
    toastImported: 'Run importiert.', errImport: 'Die Datei ist kein gültiger NETRUN//GM-Export.',
    errDeckOnly: 'Nur Programme gehören ins Cyberdeck.',
    errArchNoProg: 'Programme gehören ins Cyberdeck, nicht in die Architektur.',
    /* log */
    logInstalled: '{name} im Cyberdeck installiert',
    logToFloor: '{name} → Ebene {n}',
    logTurn: '— Runde {n} beginnt —',
    logRevealAll: 'Gesamte Architektur aufgedeckt', logHideAll: 'Gesamte Architektur verdeckt',
    logReset: 'Run zurückgesetzt', logClear: 'Alles geleert',
    logFloorAdded: 'Ebene {n} angelegt', logFloorDel: 'Ebene {n} gelöscht',
    logFloorRevealed: 'Ebene {n} aufgedeckt (Pathfinder)', logFloorHidden: 'Ebene {n} verdeckt',
    logRunnerIn: 'Netrunner betritt Ebene {n}', logRunnerOut: 'Netrunner hat die Architektur verlassen (Jack Out)',
    logCardRevealed: '{name} aufgedeckt', logCardHidden: '{name} verdeckt',
    logDerezzed: '{name} derezzed ✕', logReactivated: '{name} wieder aktiv',
    logInteractOk: '{name}: {act} erfolgreich', logInteractUndo: '{name}: {act} zurückgenommen',
    logRemoved: '{name} von Ebene {n} entfernt',
    logPRez: '{name} gerezzt ▲', logPDeact: '{name} deaktiviert',
    logPDerez: '{name} derezzed', logPUnderez: '{name} nicht mehr derezzed',
    logPUsed: '{name} benutzt (Runde {n})',
    logPSpent: '{name} für diesen Netrun verbraucht', logPAvail: '{name} wieder verfügbar',
    logPDestroyed: '{name} ZERSTÖRT, zurück ins Deck',
    logAutoDerez: '{name} auf 0 REZ → derezzed',
    logImported: 'Run „{f}“ importiert',
  },

  en: {
    pageTitle: 'NETRUN//GM — Netrunning Deck Terminal',
    titlePlayer: 'NETRUN//GM — Player display',
    gateSub: 'GM terminal for NET Architectures and Cyberdecks',
    dropTitle: 'Drop deck ZIP here',
    dropHint: 'or click to choose <code>Netrunning_Deck_v2_Individual_PNGs.zip</code>',
    remember: 'Remember deck in this browser (required for the player window)',
    legal: 'The card images are not part of this site. You load them from your own copy of the Netrunning Deck (© R. Talsorian Games). The file is only read locally in your browser and is never uploaded anywhere.',
    errZipType: 'Please choose a .zip file.',
    statusReading: 'Reading {f} …',
    statusOk: 'Link established. Jacking in…',
    errZipRead: 'The ZIP could not be read.',
    bootKnown: '> {k} known cards, {t} images loaded',
    bootSaved: '> deck stored in browser',
    bootError: '> ERROR: {m}',
    bootPlayer: '> Player window: enable "remember deck" in the GM window, or load the ZIP here.',
    errJszip: 'JSZip failed to load.',
    errNoImages: 'No images found in the ZIP.',
    errNotDeck: "This doesn't look like the Netrunning Deck: no card back and no cover found.",
    ocrTypes: 'Card types {i}/{n}',
    modeGM: 'GM TERMINAL', modePlayerView: 'PLAYER VIEW', modePlayerWin: 'PLAYER DISPLAY',
    turnLabel: 'TURN',
    nextTurn: 'Next turn ▸', tNextTurn: 'New turn: turn used Attacker Programs upright again',
    undoBtn: '↶ Undo', tUndo: 'Undo (Ctrl/Cmd+Z)',
    revealBtn: '◉ Reveal', tRevealAll: 'Reveal every card of the architecture',
    hideBtn: '◌ Hide', tHideAll: 'Turn every card of the architecture face-down',
    playerView: 'Player view', tPlayerView: 'What the players see: face-down cards show their back, GM notes are hidden',
    shareDv: 'Share DVs', tShareDv: 'Show the chosen DV markers in the player view too',
    shareNotes: 'Share notes', tShareNotes: 'Show the data notes of Password, File and Control Node in the player view too (revealed cards only)',
    tSize: 'Card size',
    playerBtn: 'Players ⧉', tPlayerBtn: 'Open a second window for a player screen or projector',
    sysBtn: 'System ▾',
    mExport: 'Export run (.json)', mImport: 'Import run…', mReset: 'Reset run (keep layout)',
    mClear: 'Clear everything', mEject: 'Eject deck',
    tLang: 'Language',
    mOcr: 'Re-read card stats (OCR)', tOcr: 'Reads REZ and the other stats from your card images via text recognition',
    ocrLoading: 'OCR starting…', ocrRunning: 'OCR {i}/{n}', ocrNothing: 'No cards with stats found.',
    ocrDone: 'Card stats read: {n} cards.', ocrFail: 'OCR failed ({m}). You can still enter values by hand.',
    ocrNoLib: 'Text recognition could not be loaded (offline?)',
    logOcr: 'Stats of {n} cards read via OCR',
    statIface: 'Interface', statActions: 'NET Actions', statCombat: 'Combat Number',
    libTitle: 'Deck', libSearchPh: 'filter…',
    libHint: 'Click to add: Programs go to the Cyberdeck, everything else to the <b>selected floor</b>. You can drag cards too.',
    libAvail: '{name} · {n}× in play', libNoMatch: 'No card matches the filter.',
    logTitle: 'Log', clearLog: 'clear',
    archTitle: 'NET Architecture', addFloor: '+ Floor',
    archMeta: '{f} floors · {r}/{t} revealed',
    deckTitle: 'Cyberdeck', runnerPh: 'Netrunner name', tDeckToggle: 'Collapse/expand Cyberdeck',
    deckMeta: '{n} programs · {a} active',
    laneRezzed: 'REZZED', laneRow: 'PROGRAM ROW',
    emptyFloors: 'No floors yet. Create the first one with "+ Floor" or click a Black ICE, Demon or Floor card in the library.',
    emptyFloor: 'Empty floor — drag cards here',
    emptyPrograms: 'No Programs installed. Click a Program on the left to put it on the Cyberdeck.',
    groupOther: 'Other cards',
    floorWord: 'FLOOR', floorNotePh: 'Note / name',
    tRunner: 'The Netrunner is on this floor',
    tFloorReveal: 'Reveal/hide the whole floor (Pathfinder)',
    tFloorDel: 'Delete floor',
    tDv: 'Set DV marker', notePh: 'Data: defenses, file contents…',
    tRevealOpen: 'Revealed · click to hide', tRevealHidden: 'Face-down · click to reveal',
    tInteract: 'Turn sideways: {act} successful', tDerez: 'Derez (turn upside down)', tRemove: 'Remove card',
    altHidden: 'face-down card', hidden: 'face-down', stampHidden: 'HIDDEN',
    interactGeneric: 'Interaction', actionShort: 'Action',
    actPassword: 'Backdoor', actFile: 'Download', actControlNode: 'Control',
    rezCur: 'current REZ', rezMaxAria: 'maximum REZ', tRezMax: 'Max REZ (read from the card via OCR; your own entry is remembered for this card type)',
    needMax: 'No max REZ known. Enter it, or run OCR from the System menu.',
    stampSpent: 'SPENT', stampUsed: 'USED',
    tPDeact: 'Deactivate: back to the Program Row', tPRez: 'Rez: activate the Program (push it up)',
    tPDerez: 'Program was derezzed (turn upside down)',
    tPUsed: 'Used this turn (turn sideways, "Next turn" sets it upright)',
    tPSpent: 'Once per netrun: spent (sideways and face-down)',
    tPDestroy: 'Program destroyed: card goes back to the deck',
    undoNone: 'Nothing to undo.', undoDone: 'Undone.',
    overLimit: 'All {n}× {name} are already in play. Added anyway.',
    playerHint: 'Note: the player window needs the remembered deck. Otherwise load the ZIP there again.',
    confirmReset: 'Reset the run? All cards turn face-down, REZ is refilled and Programs go back to the Program Row.',
    confirmClear: 'Really clear everything? Architecture and Cyberdeck will be deleted.',
    confirmEject: 'Eject the deck? The remembered card images are deleted from this browser. Your run is kept.',
    confirmFloorDel: 'Delete floor {n} with {c} card(s)?',
    toastImported: 'Run imported.', errImport: 'This file is not a valid NETRUN//GM export.',
    errDeckOnly: 'Only Programs go on the Cyberdeck.',
    errArchNoProg: 'Programs go on the Cyberdeck, not into the architecture.',
    logInstalled: '{name} installed on the Cyberdeck',
    logToFloor: '{name} → floor {n}',
    logTurn: '— Turn {n} begins —',
    logRevealAll: 'Whole architecture revealed', logHideAll: 'Whole architecture hidden',
    logReset: 'Run reset', logClear: 'Everything cleared',
    logFloorAdded: 'Floor {n} added', logFloorDel: 'Floor {n} deleted',
    logFloorRevealed: 'Floor {n} revealed (Pathfinder)', logFloorHidden: 'Floor {n} hidden',
    logRunnerIn: 'Netrunner enters floor {n}', logRunnerOut: 'Netrunner left the architecture (jack out)',
    logCardRevealed: '{name} revealed', logCardHidden: '{name} hidden',
    logDerezzed: '{name} derezzed ✕', logReactivated: '{name} active again',
    logInteractOk: '{name}: {act} successful', logInteractUndo: '{name}: {act} undone',
    logRemoved: '{name} removed from floor {n}',
    logPRez: '{name} rezzed ▲', logPDeact: '{name} deactivated',
    logPDerez: '{name} derezzed', logPUnderez: '{name} no longer derezzed',
    logPUsed: '{name} used (turn {n})',
    logPSpent: '{name} spent for this netrun', logPAvail: '{name} available again',
    logPDestroyed: '{name} DESTROYED, back to the deck',
    logAutoDerez: '{name} at 0 REZ → derezzed',
    logImported: 'Run "{f}" imported',
  },
};

/* tool picker + architecture generator */
Object.assign(I18N.de, {
  pickChar: 'Charaktergenerator nach dem deutschen Grundregelwerk',
  pickNetrun: 'GM-Tool für das Netrunning-Deck',
  pickSolo: 'Solo-Spiel nach Single Player Mode',
  pickTerms: 'Begriffe deutsch ↔ englisch nachschlagen',
  homeTitle: 'Cyberpunk RED Tools', homeSub: 'Werkzeuge für Cyberpunk RED. Wähle einen Modus.',
  homeLocal: 'Alles läuft lokal im Browser. Regelwerke, Decks und Karten lädst du aus deinen eigenen Dateien.',
  homeLegal: 'Inoffizielles Fan-Projekt. Cyberpunk RED und das Netrunning Deck sind © R. Talsorian Games.',
  genBtn: 'Generieren', tGen: 'Komplette NET-Architektur nach den Grundregeln auswürfeln',
  mGen: 'Run generieren (Grundregelwerk)',
  genTitle: 'NET-Architektur generieren', genClose: 'Schließen',
  genNeedBook: 'Der Generator würfelt nach dem Verfahren aus dem Grundregelwerk (Stockwerke 3W6, Abzweigungen, Lobby, Tabelle nach Schwierigkeit). Die Tabellen sind nicht im Tool enthalten: Lade einmal dein <b>Cyberpunk RED Grundregelwerk</b> als PDF (deutsch oder englisch). Gespeichert werden nur die beiden Würfeltabellen, nicht die PDF.',
  genDrop: 'Grundregelwerk-PDF hier ablegen', genDropHint: 'oder klicken – wird nur lokal im Browser gelesen',
  genNotPdf: 'Das ist keine PDF-Datei.',
  genScanning: 'Suche die Architektur-Tabellen … Seite {p}/{n}',
  genNotFound: 'Die Tabellen „Lobby“ und „Alle anderen Stockwerke“ wurden in dieser PDF nicht gefunden.',
  genFail: 'PDF konnte nicht gelesen werden: {e}',
  genFound: 'Architektur-Tabellen gefunden (PDF-Seite {p})',
  genDiff: 'Schwierigkeit', diff0: 'Grund', diff1: 'Standard', diff2: 'Ungewöhnlich', diff3: 'Fortgeschritten',
  genFloors: 'Stockwerke', genBranches: 'Abzweigungen auswürfeln (W10 ≥ 7)',
  genDemon: 'Dämon (bei Kontrollknoten)', genDemonAuto: 'auto ({d})', genDemonNone: 'keiner',
  genRoll: 'Würfeln', genApply: 'Übernehmen',
  genIntro: 'Optionen wählen und würfeln. Die Vorschau kannst du beliebig oft neu würfeln, bevor du sie übernimmst.',
  genConfirm: 'Die aktuelle Architektur wird ersetzt. Fortfahren?',
  genStepFloors: '3W6 = {r} = {n} Stockwerke', genStepFixed: '{n} Stockwerke',
  genStepBranch: 'W10: {r} → {n} Abzweigung(en)', genStepNoRoom: 'zu wenige Stockwerke, nur {n} Abzweigung(en)',
  genSplit: 'Hauptzweig {m}, {b}× Zweig mit {l}', genDemonIs: 'Dämon: {d}',
  genBranchHead: 'Zweig {b} – zweigt ab Ebene {f} ab', genBranchLabel: 'Zweig {b} ab Ebene {f} · {i}', genLobby: 'Lobby',
  genSource: 'Tabellen aus {f} (Seite {p})', genReload: 'anderes Regelwerk laden',
  logGen: 'Architektur generiert: {n} Stockwerke, {d}',
  mGenEject: 'Grundregelwerk auswerfen', genNoBook: 'Es ist kein Grundregelwerk geladen.',
  genConfirmEject: 'Grundregelwerk auswerfen? Die gespeicherten Architektur-Tabellen werden aus diesem Browser gelöscht. Deine aktuelle Architektur bleibt erhalten.',
  genEjected: 'Grundregelwerk ausgeworfen',
});
Object.assign(I18N.en, {
  pickChar: 'Character generator (German core rulebook only, German UI)',
  pickNetrun: 'GM tool for the Netrunning Deck',
  pickSolo: 'Solo play with Single Player Mode',
  pickTerms: 'Look up terms German ↔ English',
  homeTitle: 'Cyberpunk RED Tools', homeSub: 'Tools for Cyberpunk RED. Pick a mode.',
  homeLocal: 'Everything runs locally in your browser. Rulebooks, decks and cards are loaded from your own files.',
  homeLegal: 'Unofficial fan project. Cyberpunk RED and the Netrunning Deck are © R. Talsorian Games.',
  genBtn: 'Generate', tGen: 'Roll a complete NET architecture using the core rules',
  mGen: 'Generate run (core rulebook)',
  genTitle: 'Generate NET architecture', genClose: 'Close',
  genNeedBook: 'The generator follows the core rulebook procedure (3d6 floors, branches, lobby, table by difficulty). The tables are not part of this tool: load your <b>Cyberpunk RED core rulebook</b> PDF once (English or German). Only the two roll tables are stored, not the PDF.',
  genDrop: 'Drop core rulebook PDF here', genDropHint: 'or click – read locally in your browser only',
  genNotPdf: 'That is not a PDF file.',
  genScanning: 'Looking for the architecture tables … page {p}/{n}',
  genNotFound: 'The tables "Lobby" and "All other floors" were not found in this PDF.',
  genFail: 'Could not read PDF: {e}',
  genFound: 'Architecture tables found (PDF page {p})',
  genDiff: 'Difficulty', diff0: 'Basic', diff1: 'Standard', diff2: 'Uncommon', diff3: 'Advanced',
  genFloors: 'Floors', genBranches: 'Roll for branches (d10 ≥ 7)',
  genDemon: 'Demon (with control nodes)', genDemonAuto: 'auto ({d})', genDemonNone: 'none',
  genRoll: 'Roll', genApply: 'Apply',
  genIntro: 'Choose options and roll. Reroll the preview as often as you like before applying it.',
  genConfirm: 'This replaces the current architecture. Continue?',
  genStepFloors: '3d6 = {r} = {n} floors', genStepFixed: '{n} floors',
  genStepBranch: 'd10: {r} → {n} branch(es)', genStepNoRoom: 'not enough floors, only {n} branch(es)',
  genSplit: 'main branch {m}, {b}× branch of {l}', genDemonIs: 'Demon: {d}',
  genBranchHead: 'Branch {b} – splits off at floor {f}', genBranchLabel: 'Branch {b} from floor {f} · {i}', genLobby: 'Lobby',
  genSource: 'Tables from {f} (page {p})', genReload: 'load another rulebook',
  logGen: 'Architecture generated: {n} floors, {d}',
  mGenEject: 'Eject core rulebook', genNoBook: 'No core rulebook loaded.',
  genConfirmEject: 'Eject the core rulebook? The stored architecture tables are deleted from this browser. Your current architecture is kept.',
  genEjected: 'Core rulebook ejected',
});

const LANGS = Object.keys(I18N);
let lang = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q && I18N[q]) return q;
  const saved = localStorage.getItem('netrun-gm:lang');
  if (saved && I18N[saved]) return saved;
  return (navigator.language || 'en').toLowerCase().startsWith('de') ? 'de' : 'en';
})();

/** Translate a key, filling {placeholders} from vars. Falls back to German, then to the key. */
function t(key, vars) {
  let s = I18N[lang][key] ?? I18N.de[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return s;
}

/** Fill all static [data-i18n*] elements and CSS text variables. */
function applyI18n(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  const css = document.documentElement.style;
  css.setProperty('--t-hidden', JSON.stringify(t('stampHidden')));
  css.setProperty('--t-empty-floors', JSON.stringify(t('emptyFloors')));
  css.setProperty('--t-empty-floor', JSON.stringify(t('emptyFloor')));
  css.setProperty('--t-empty-programs', JSON.stringify(t('emptyPrograms')));
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
}

/* library card → target popup on mobile (cardpick.js) */
Object.assign(I18N.de, {
  cpTitle: 'Wohin damit?', cpDeck: 'Cyberdeck · Program Row', cpDeckN: '{n} Programme installiert',
  cpFloor: 'Ebene {n}', cpCards: '{n} Karten', cpSelected: 'zuletzt gewählt', cpNewFloor: '+ Neue Ebene',
  cpCancel: 'Abbrechen', cpInUse: '{n}× im Spiel', cpAdded: '{name} → {where}',
});
Object.assign(I18N.en, {
  cpTitle: 'Where to?', cpDeck: 'Cyberdeck · Program Row', cpDeckN: '{n} Programs installed',
  cpFloor: 'Floor {n}', cpCards: '{n} cards', cpSelected: 'last used', cpNewFloor: '+ New floor',
  cpCancel: 'Cancel', cpInUse: '{n}× in play', cpAdded: '{name} → {where}',
});

/* links to buy the books and cards the tools read (DriveThruRPG) */
Object.assign(I18N.de, {
  buyDeck: 'Noch kein Deck? <a href="https://www.drivethrurpg.com/de/product/372730/netrunning-deck" target="_blank" rel="noopener">Netrunning Deck bei DriveThruRPG kaufen</a>',
  buyCore: 'Noch kein Grundregelwerk? Bei DriveThruRPG kaufen: <a href="https://www.drivethrurpg.com/de/product/378722/cyberpunk-red" target="_blank" rel="noopener">deutsch</a> · <a href="https://www.drivethrurpg.com/de/product/333585/cyberpunk-red" target="_blank" rel="noopener">englisch</a>',
  buySolo: 'Noch kein Single Player Mode? <a href="https://www.drivethrurpg.com/de/product/535790/single-player-mode" target="_blank" rel="noopener">Bei DriveThruRPG kaufen</a>',
});
Object.assign(I18N.en, {
  buyDeck: 'No deck yet? <a href="https://www.drivethrurpg.com/de/product/372730/netrunning-deck" target="_blank" rel="noopener">Buy the Netrunning Deck on DriveThruRPG</a>',
  buyCore: 'No core rulebook yet? Buy it on DriveThruRPG: <a href="https://www.drivethrurpg.com/de/product/333585/cyberpunk-red" target="_blank" rel="noopener">English</a> · <a href="https://www.drivethrurpg.com/de/product/378722/cyberpunk-red" target="_blank" rel="noopener">German</a>',
  buySolo: 'No Single Player Mode yet? <a href="https://www.drivethrurpg.com/de/product/535790/single-player-mode" target="_blank" rel="noopener">Buy it on DriveThruRPG</a>',
});

/* NET architecture as a graph: branches */
Object.assign(I18N.de, {
  nmGo: 'Ebene {n} zeigen',
  nmAbove: 'Darüber einfügen', tNmAbove: 'Neue Ebene direkt über Ebene {n} einfügen',
  nmBelow: 'Darunter einfügen', tNmBelow: 'Neue Ebene zwischen Ebene {n} und der Ebene darunter einfügen',
  nmBranch: 'Abzweig', tNmBranch: 'Neuen Zweig an Ebene {n} anlegen',
  nmLink: 'Umhängen', tNmLink: 'Ebene {n} samt allem darüber an eine andere Ebene hängen',
  nmMain: 'Hauptweg', tNmMain: 'Diesen Zweig zum durchgehenden Weg machen, der andere wird zum Zweig',
  nmHelp: 'Hilfe zur NET-Karte', nmHelpClose: 'Antippen zum Schließen', nmDel: 'Löschen', tNmDel: 'Ebene {n} löschen, die Ebenen darüber rutschen nach',
  nmHint: 'Antippen = Ebene zeigen · Doppelklick = Netrunner hierher · Knoten auf einen anderen ziehen = umhängen · Karten auf Knoten ziehen = dort ablegen · Hintergrund ziehen = Karte verschieben · Mausrad = zoomen · Doppelklick auf den Hintergrund = 100 %',
  tNmSplit: 'Ziehen, um die Größe von Ebene und NET-Karte zu ändern (Doppelklick setzt zurück)',
  nmLinking: 'Ebene {n} umhängen: Ziel-Ebene in der Karte antippen (Esc bricht ab)', nmCancel: 'Abbrechen',
  logLinked: 'Ebene {n} hängt jetzt an Ebene {m}', logInserted: 'Ebene {n} eingefügt', logBranched: 'Zweig {n} angelegt',
  logMain: 'Ebene {n} ist jetzt der Hauptweg',
});
Object.assign(I18N.en, {
  nmGo: 'Show floor {n}',
  nmAbove: 'Insert above', tNmAbove: 'Insert a new floor directly above floor {n}',
  nmBelow: 'Insert below', tNmBelow: 'Insert a new floor between floor {n} and the floor below it',
  nmBranch: 'Branch', tNmBranch: 'Start a new branch at floor {n}',
  nmLink: 'Re-link', tNmLink: 'Hang floor {n} and everything above it on another floor',
  nmMain: 'Main path', tNmMain: 'Make this branch the through path, the other one becomes the branch',
  nmHelp: 'NET map help', nmHelpClose: 'Tap to close', nmDel: 'Delete', tNmDel: 'Delete floor {n}, the floors above it move down',
  nmHint: 'Tap = show floor · double-click = move the Netrunner here · drag a node onto another = re-link · drag cards onto a node = place them there · drag the background = pan the map · mouse wheel = zoom · double-click the background = 100 %',
  tNmSplit: 'Drag to resize the floor and the NET map (double-click resets)',
  nmLinking: 'Re-link floor {n}: tap the target floor on the map (Esc cancels)', nmCancel: 'Cancel',
  logLinked: 'Floor {n} now hangs on floor {m}', logInserted: 'Floor {n} inserted', logBranched: 'Branch {n} added',
  logMain: 'Floor {n} is now the main path',
});

/* data notes as a console */
Object.assign(I18N.de, {
  tPStatus: 'Status: Program Row (inaktiv) · Gerezzt (aktiv) · Benutzt (diese Runde, „Nächste Runde“ setzt zurück) · Derezzed · Verbraucht (einmal pro Netrun)',
  pst_row: '▽ Program Row', pst_rez: '▲ Gerezzt', pst_used: '⤾ Benutzt', pst_derez: '⟲ Derezzed', pst_spent: '◐ Verbraucht',
  tTermOpen: 'Antippen: alle Daten im Vollbild anzeigen', tNoteEdit: 'Klicken: Daten bearbeiten', termEmptyGM: 'keine Daten',
  termClose: 'Schließen', termCancel: 'Abbrechen', termSave: 'Speichern',
  termConnected: 'Verbindung steht. Zugriff gewährt.', termType: 'Typ', termStatus: 'Status',
  termUnknown: 'unbekannt', termDone: 'erledigt', termOpen: 'gesperrt', termEmpty: '-- keine Daten --',
  termPh: 'Daten eingeben: Passwörter, Dateiinhalt, Zugangscodes …',
  termShared: '"Notizen teilen" ist an: Spieler sehen das, sobald die Karte aufgedeckt ist.',
  termNotShared: '"Notizen teilen" ist aus: nur du siehst das.',
  logNote: 'Daten von {name} (Ebene {n}) geändert',
});
Object.assign(I18N.en, {
  tPStatus: 'Status: Program Row (inactive) · Rezzed (active) · Used (this turn, "Next turn" resets it) · Derezzed · Spent (once per netrun)',
  pst_row: '▽ Program Row', pst_rez: '▲ Rezzed', pst_used: '⤾ Used', pst_derez: '⟲ Derezzed', pst_spent: '◐ Spent',
  tTermOpen: 'Tap: show all data full screen', tNoteEdit: 'Click: edit the data', termEmptyGM: 'no data',
  termClose: 'Close', termCancel: 'Cancel', termSave: 'Save',
  termConnected: 'Connection established. Access granted.', termType: 'Type', termStatus: 'Status',
  termUnknown: 'unknown', termDone: 'done', termOpen: 'locked', termEmpty: '-- no data --',
  termPh: 'Enter data: passwords, file contents, access codes …',
  termShared: '"Share notes" is on: players see this once the card is revealed.',
  termNotShared: '"Share notes" is off: only you see this.',
  logNote: 'Data of {name} (floor {n}) changed',
});

function setLang(l) {
  if (!I18N[l] || l === lang) return;
  lang = l;
  localStorage.setItem('netrun-gm:lang', l);
  const u = new URL(location.href);
  if (u.searchParams.has('lang')) { u.searchParams.set('lang', l); history.replaceState(null, '', u); }
  applyI18n();
}

/* deck editor (saved Program sets for the Cyberdeck) */
Object.assign(I18N.de, {
  deOpen: 'Decks', tDeOpen: 'Gespeicherte Programm-Decks bearbeiten',
  tDeckQuick: 'Gespeichertes Deck in die Program Row laden',
  deckQuick: 'Deck laden …', deckQuickNone: 'keine Decks', deckUnnamed: 'Unbenanntes Deck',
  deckConfirmLoad: '„{name}“ laden? Die {n} Programme in der Program Row werden ersetzt.',
  logDeckLoaded: 'Deck „{name}“ geladen ({n} Programme)',
  deTitle: 'Deck-Editor', deIntro: 'Stelle Programm-Sets für deine Netrunner zusammen. Im Cyberdeck-Panel lädst du ein Set mit einem Klick in die Program Row.',
  deNew: '+ Neues Deck', deFromRow: 'Aus Program Row', deNone: 'Noch keine Decks gespeichert.',
  dePick: 'Wähle links ein Deck oder lege ein neues an.',
  deCount: '{n}/{s} Programme', deName: 'Name', deNamePh: 'z. B. Angriff', deRunner: 'Netrunner',
  deSlots: 'Cyberdeck', deSlotsOpt: '{n} Slots', deChosen: 'Programme · {n}/{s}',
  deOver: 'mehr Programme als Slots', deEmpty: 'Klicke unten auf Programme, um sie hinzuzufügen.',
  deRemT: 'Entfernen', dePool: 'Programme', deAddT: '{name} hinzufügen',
  deSave: 'Speichern', deSaveLoad: 'Speichern & laden', deDelete: 'Deck löschen',
  deSaved: '„{name}“ gespeichert', deConfirmDel: 'Deck „{name}“ löschen?', deDeckOf: 'Deck von {r}',
});
Object.assign(I18N.en, {
  deOpen: 'Decks', tDeOpen: 'Edit saved Program decks',
  tDeckQuick: 'Load a saved deck into the Program Row',
  deckQuick: 'Load deck …', deckQuickNone: 'no decks', deckUnnamed: 'Unnamed deck',
  deckConfirmLoad: 'Load "{name}"? The {n} Programs in the Program Row will be replaced.',
  logDeckLoaded: 'Deck "{name}" loaded ({n} Programs)',
  deTitle: 'Deck editor', deIntro: 'Build Program sets for your Netrunners. In the Cyberdeck panel one click loads a set into the Program Row.',
  deNew: '+ New deck', deFromRow: 'From Program Row', deNone: 'No decks saved yet.',
  dePick: 'Pick a deck on the left or create a new one.',
  deCount: '{n}/{s} Programs', deName: 'Name', deNamePh: 'e.g. Offense', deRunner: 'Netrunner',
  deSlots: 'Cyberdeck', deSlotsOpt: '{n} slots', deChosen: 'Programs · {n}/{s}',
  deOver: 'more Programs than slots', deEmpty: 'Click Programs below to add them.',
  deRemT: 'Remove', dePool: 'Programs', deAddT: 'Add {name}',
  deSave: 'Save', deSaveLoad: 'Save & load', deDelete: 'Delete deck',
  deSaved: '"{name}" saved', deConfirmDel: 'Delete deck "{name}"?', deDeckOf: "{r}'s deck",
});

/* mobile column bar */
Object.assign(I18N.de, { paneLib: 'Karten', paneArch: 'NET', paneDeck: 'Cyberdeck', paneTools: 'Werkzeuge' });
Object.assign(I18N.en, { paneLib: 'Cards', paneArch: 'NET', paneDeck: 'Cyberdeck', paneTools: 'Tools' });

/* easter egg: ad breaks with the adverts of the German core rulebook (net-ads.js) */
Object.assign(I18N.de, {
  mAdsNow: 'Werbung jetzt zeigen',
  adsSent: 'Werbung läuft auf dem Spieler-Bildschirm. Night City dankt für eure Aufmerksamkeit.',
  adsNoPlayer: 'Kein Spieler-Fenster offen. Öffne es mit „Spieler ⧉“, dort läuft die Werbung.',
  adTag: 'Werbung', adSkip: 'Überspringen', adBack: 'Zurück zum Netrun in {n} …',
  adFoot: 'Dein NET-Zugang wird gesponsert. Werbung aus deinem Grundregelwerk.',
});
Object.assign(I18N.en, {
  mAdsNow: 'Show ad now',
  adsSent: 'The ad is running on the player screen. Night City thanks you for your attention.',
  adsNoPlayer: 'No player window open. Open it with "Players ⧉"; the ad runs there.',
  adTag: 'Advertisement', adSkip: 'Skip', adBack: 'Back to the netrun in {n} …',
  adFoot: 'Your NET access is sponsored. Adverts from your core rulebook.',
});

/* chats on the player screen (net-chat.js) */
Object.assign(I18N.de, {
  chatBtn: 'Chat', tChatBtn: 'Chats für den Spieler-Bildschirm: geplante Nachrichten und live schreiben',
  ncTitle: 'Chats', ncIntro: 'Lege Absender und Chats an. Plane Nachrichten vor oder schreib live. Gesendete Nachrichten erscheinen als Telefon auf dem Spieler-Bildschirm.',
  ncChats: 'Chats', ncNewChat: '+ Chat', ncContacts: 'Absender', ncNewContact: '+ Absender',
  ncNoChats: 'Noch keine Chats.', ncNoContacts: 'Noch keine Absender.',
  ncPick: 'Wähle links einen Chat oder lege einen neuen an.',
  ncCount: '{s} gesendet · {p} geplant', ncChatUnnamed: 'Chat', ncUnknown: 'Unbekannt',
  ncChatTitle: 'Titel', ncColor: 'Farbe des Chats', ncTitlePh: 'Titel (sonst „{name}“)', ncName: 'Name', ncHandle: 'Handle', ncHandlePh: '@handle',
  ncAvatar: 'Bild wählen', ncInitials: 'Initialen in dieser Farbe', ncNoFaces: 'Gesichter aus dem Grundregelwerk gibt es, sobald du es in CHAR geladen hast.',
  ncCrew: 'Crew', ncCrewOpt: '{name} (Antwort der Crew)', ncFrom: 'Absender',
  ncShow: 'Beim Spieler zeigen', ncShown: 'Wird beim Spieler gezeigt', ncShowT: 'Diesen Chat auf dem Spieler-Bildschirm öffnen',
  ncShownToast: '„{name}“ wird beim Spieler gezeigt.',
  ncDelChat: 'Chat löschen', ncConfirmDel: 'Chat „{name}“ löschen?',
  ncConfirmDelC: 'Absender „{name}“ löschen? Seine Nachrichten erscheinen dann als „Unbekannt“.',
  ncSent: 'gesendet {t}', ncPlanned: 'geplant', ncPlannedDiv: 'Geplant', ncSend: 'Senden', ncSendT: 'Jetzt an die Spieler senden',
  ncUnsendT: 'Zurückziehen: beim Spieler ausblenden, wieder geplant', ncUp: 'Nach oben', ncDown: 'Nach unten', ncDel: 'Löschen',
  ncEmpty: 'Noch keine Nachrichten. Plane welche oder schreib live.', ncEmptyMsg: 'Die Nachricht ist leer.',
  ncLivePh: 'Live schreiben … (Enter sendet, Shift+Enter neue Zeile)', ncLiveSend: 'Senden ▶', ncLiveT: 'Sofort an die Spieler senden',
  ncPlan: '+ Planen', ncPlanT: 'Als geplante Nachricht ablegen',
  ncPhoneOn: 'Telefon auf dem Spieler-Bildschirm', ncExport: 'Chats exportieren', ncImport: 'Chats importieren',
  ncImported: '{n} Chats importiert', ncBadFile: 'Das ist keine Chat-Datei.', ncConfirmImport: 'Der Import ersetzt alle Chats und Absender. Weiter?',
  ncPhone: 'Nachrichten', ncTyping: '{name} schreibt …', ncBack: 'Alle Chats', ncMinT: 'Ein- und ausklappen',
  ncHideT: 'Vom Spieler-Bildschirm nehmen', ncHiddenToast: '„{name}“ ausgeblendet.', ncHideAll: 'Alle ausblenden', ncHiddenAll: 'Alle Chats ausgeblendet.',
  ncOnAir: 'Spieler-Bildschirm: „{name}“', ncOffAir: 'Spieler-Bildschirm: kein Chat',
  ncSrvOn: 'Handys:', ncSrvOff: 'Handys: Server',
  ncSrvHint: 'chat-server.py auf diesem Rechner starten (siehe README) und hier seine Adresse eintragen. Von GitHub Pages aus: localhost:8000',
  ncSrvConnect: 'Verbinden', ncSrvDisconnect: 'Trennen', ncSrvOk: 'Mit chat-server.py verbunden.',
  ncSrvFail: 'Kein chat-server.py unter {addr} erreichbar. Läuft er auf diesem Rechner?',
  ncSrvHttps: 'Von einer https-Seite (GitHub Pages) aus geht nur localhost. Trag localhost:8000 ein; der Server muss auf diesem Rechner laufen.', ncCopyT: 'Adresse kopieren', ncCopied: 'Adresse kopiert',
  ncCode: 'Handy-Code', ncCodeT: 'Mit diesem Code öffnen Spieler den Chat auf dem Handy (chat-server.py), nur gesendete Nachrichten',
  ncNewCodeT: 'Neuen Code vergeben: der alte Code geht nicht mehr', ncNewCodeQ: 'Neuen Code vergeben? Handys mit dem alten Code sehen den Chat dann nicht mehr.',
  ncNewCodeDone: 'Neuer Code: {code}', ncCopyLinkT: 'Handy-Link mit Code kopieren',
  ncQrChatT: 'QR-Code mit diesem Chat auf dem Spieler-Bildschirm zeigen (alle sehen den Code)', ncQrAllT: 'QR-Code ohne Chat-Code auf dem Spieler-Bildschirm zeigen: jeder gibt seinen Code selbst ein',
  ncWrite: 'Handys schreiben', ncWriteT: 'Spieler dürfen in diesem Chat vom Handy aus schreiben, unter einem selbst gewählten Namen',
  ncWriteOn: 'Handys dürfen in diesem Chat schreiben.', ncWriteOff: 'Handys dürfen in diesem Chat nicht mehr schreiben.',
  ncFromPhone: '{name} schreibt in „{chat}“', ncPlayer: 'Handy', ncPlayerT: 'Ein Spieler, der vom Handy aus schreibt',
  ncQrOn: 'QR-Code wird gezeigt', ncQrOff: 'ausblenden', ncQrChat: 'Chat aufs Handy', ncQrAll: 'Chats aufs Handy',
  ncQrAllHint: 'Scannen, dann den Code vom GM eingeben. Gleiches WLAN nötig.',
});
Object.assign(I18N.en, {
  chatBtn: 'Chat', tChatBtn: 'Chats for the player screen: planned messages and live writing',
  ncTitle: 'Chats', ncIntro: 'Add senders and chats. Plan messages ahead or write live. Sent messages show up as a phone on the player screen.',
  ncChats: 'Chats', ncNewChat: '+ Chat', ncContacts: 'Senders', ncNewContact: '+ Sender',
  ncNoChats: 'No chats yet.', ncNoContacts: 'No senders yet.',
  ncPick: 'Pick a chat on the left or create a new one.',
  ncCount: '{s} sent · {p} planned', ncChatUnnamed: 'Chat', ncUnknown: 'Unknown',
  ncChatTitle: 'Title', ncColor: 'Chat colour', ncTitlePh: 'Title (else "{name}")', ncName: 'Name', ncHandle: 'Handle', ncHandlePh: '@handle',
  ncAvatar: 'Pick a picture', ncInitials: 'Initials in this colour', ncNoFaces: 'Faces from the core rulebook appear once you have loaded it in CHAR.',
  ncCrew: 'Crew', ncCrewOpt: '{name} (crew reply)', ncFrom: 'Sender',
  ncShow: 'Show to players', ncShown: 'Shown to players', ncShowT: 'Open this chat on the player screen',
  ncShownToast: '"{name}" is shown to the players.',
  ncDelChat: 'Delete chat', ncConfirmDel: 'Delete chat "{name}"?',
  ncConfirmDelC: 'Delete sender "{name}"? Their messages will show as "Unknown".',
  ncSent: 'sent {t}', ncPlanned: 'planned', ncPlannedDiv: 'Planned', ncSend: 'Send', ncSendT: 'Send to the players now',
  ncUnsendT: 'Take back: hide it from the players, planned again', ncUp: 'Move up', ncDown: 'Move down', ncDel: 'Delete',
  ncEmpty: 'No messages yet. Plan some or write live.', ncEmptyMsg: 'The message is empty.',
  ncLivePh: 'Write live … (Enter sends, Shift+Enter new line)', ncLiveSend: 'Send ▶', ncLiveT: 'Send to the players right away',
  ncPlan: '+ Plan', ncPlanT: 'Keep it as a planned message',
  ncPhoneOn: 'Phone on the player screen', ncExport: 'Export chats', ncImport: 'Import chats',
  ncImported: '{n} chats imported', ncBadFile: 'This is not a chat file.', ncConfirmImport: 'Importing replaces all chats and senders. Go on?',
  ncPhone: 'Messages', ncTyping: '{name} is typing …', ncBack: 'All chats', ncMinT: 'Fold in or out',
  ncHideT: 'Take it off the player screen', ncHiddenToast: '"{name}" hidden.', ncHideAll: 'Hide all', ncHiddenAll: 'All chats hidden.',
  ncOnAir: 'Player screen: "{name}"', ncOffAir: 'Player screen: no chat',
  ncSrvOn: 'Phones:', ncSrvOff: 'Phones: server',
  ncSrvHint: 'Start chat-server.py on this computer (see README) and enter its address here. From GitHub Pages: localhost:8000',
  ncSrvConnect: 'Connect', ncSrvDisconnect: 'Disconnect', ncSrvOk: 'Connected to chat-server.py.',
  ncSrvFail: 'No chat-server.py found at {addr}. Is it running on this computer?',
  ncSrvHttps: 'An https page (GitHub Pages) can only reach localhost. Enter localhost:8000; the server must run on this computer.', ncCopyT: 'Copy address', ncCopied: 'Address copied',
  ncCode: 'Phone code', ncCodeT: 'Players open this chat on a phone with this code (chat-server.py); sent messages only',
  ncNewCodeT: 'New code: the old one stops working', ncNewCodeQ: 'Give this chat a new code? Phones with the old code lose the chat.',
  ncNewCodeDone: 'New code: {code}', ncCopyLinkT: 'Copy phone link with code',
  ncQrChatT: 'Show a QR code for this chat on the player screen (everyone sees the code)', ncQrAllT: 'Show a QR code without a chat code on the player screen: each player types their own code',
  ncWrite: 'Phones write', ncWriteT: 'Players may write in this chat from their phones, under a name they pick',
  ncWriteOn: 'Phones may write in this chat.', ncWriteOff: 'Phones may no longer write in this chat.',
  ncFromPhone: '{name} writes in "{chat}"', ncPlayer: 'Phone', ncPlayerT: 'A player writing from a phone',
  ncQrOn: 'QR code shown', ncQrOff: 'hide', ncQrChat: 'Chat on your phone', ncQrAll: 'Chats on your phone',
  ncQrAllHint: 'Scan, then type the code from the GM. Same Wi-Fi needed.',
});

/* pictures on the player screen (net-images.js) */
Object.assign(I18N.de, {
  imgBtn: 'Bilder', tImgBtn: 'Bilder per URL auf dem Spieler-Bildschirm zeigen',
  imgTitle: 'Bilder', imgIntro: 'Merk dir Bilder per URL mit Titel. „Zeigen“ legt eins auf den Spieler-Bildschirm, bis du es ausblendest.',
  imgUrl: 'Bild-URL', imgUrlPh: 'https://… (Link zu einem Bild)', imgName: 'Titel', imgNamePh: 'Titel, z. B. Arasaka-Turm',
  imgAdd: '+ Merken', imgAddShow: 'Merken & zeigen', imgShow: 'Zeigen', imgShown: 'Wird gezeigt', imgHide: 'Ausblenden',
  imgNone: 'Noch keine Bilder gemerkt.', imgBad: 'Das ist keine gültige Bild-URL (http oder https).',
  imgOnAir: 'Spieler-Bildschirm: „{name}“', imgOffAir: 'Spieler-Bildschirm: kein Bild', imgDel: 'Aus der Auswahl löschen',
  imgConfirmDel: 'Bild „{name}“ aus der Auswahl löschen?', imgBroken: 'Bild lädt nicht', imgUntitled: 'Ohne Titel',
  imgShowToast: '„{name}“ wird auf dem Spieler-Bildschirm gezeigt.', imgData: 'eingefügtes Bild',
  imgHint: 'Das Bild erscheint im Spieler-Fenster (Spieler ⧉) und bleibt, bis du es ausblendest.',
  imgMixed: 'Bilder erscheinen im Spieler-Fenster. Auf https-Seiten (GitHub Pages) besser https-Links nehmen, http-Bilder werden oft blockiert.',
});
Object.assign(I18N.en, {
  imgBtn: 'Pictures', tImgBtn: 'Show pictures from a URL on the player screen',
  imgTitle: 'Pictures', imgIntro: 'Keep pictures by URL with a title. "Show" puts one on the player screen until you hide it.',
  imgUrl: 'Picture URL', imgUrlPh: 'https://… (link to a picture)', imgName: 'Title', imgNamePh: 'Title, e.g. Arasaka Tower',
  imgAdd: '+ Keep', imgAddShow: 'Keep & show', imgShow: 'Show', imgShown: 'Shown', imgHide: 'Hide',
  imgNone: 'No pictures kept yet.', imgBad: 'This is not a valid picture URL (http or https).',
  imgOnAir: 'Player screen: "{name}"', imgOffAir: 'Player screen: no picture', imgDel: 'Delete from the selection',
  imgConfirmDel: 'Delete picture "{name}" from the selection?', imgBroken: 'Picture does not load', imgUntitled: 'Untitled',
  imgShowToast: '"{name}" is shown on the player screen.', imgData: 'pasted picture',
  imgHint: 'The picture shows in the player window (Players ⧉) and stays until you hide it.',
  imgMixed: 'Pictures show in the player window. On https pages (GitHub Pages) prefer https links; http pictures are often blocked.',
});
