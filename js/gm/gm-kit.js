/* =========================================================
   GM kit: the GM's tools on every page (CHAR, NETRUN, SOLO, TERMS
   and the mode picker): the player window, chats and pictures.
   Adds its buttons to the page's toolbar, or as a small bar at the
   top right where there is none (mode picker, NETRUN before a deck
   is loaded). Self-contained: own texts, toast and helpers, so it
   needs nothing from the page's own scripts.
   GMK.tool(name, fn) registers what a button opens.
   ========================================================= */
'use strict';

(function (root) {
  const L = {
    de: {
      gmkPlayer: 'Spieler ⧉', gmkPlayerT: 'Spieler-Bildschirm öffnen (zweites Fenster für Beamer oder zweiten Bildschirm)',
      gmkBar: 'GM-Werkzeuge',
      wireBtn: 'Wireframe', tWireBtn: 'Gebäude generieren oder OBJ/STL-Modelle laden und als roten Wireframe auf dem Spieler-Bildschirm zeigen',
      wireTitle: 'Wireframes', wireModels: 'Modelle', wireNew: '+ Gebäude', wireImport: '+ OBJ/STL', wireNone: 'Noch keine Modelle.',
      wirePick: 'Leg links ein Gebäude an oder lade ein OBJ- oder STL-Modell.', wireName: 'Titel', wireShow: 'Zeigen', wireShown: 'Wird gezeigt',
      wireHide: 'Ausblenden', wireDel: 'Löschen', wireConfirmDel: 'Modell „{name}“ löschen?',
      wireType: 'Typ', wireFloors: 'Stockwerke', wireFloorsS: 'Stockw.', wireSize: 'Grundfläche', wireSeed: 'Seed', wireDice: 'Neu würfeln',
      wireType_tower: 'Wolkenkratzer', wireType_arco: 'Arkologie', wireType_round: 'Rundturm', wireType_industry: 'Industrieanlage', wireType_block: 'Häuserblock',
      wireObj: '{f}-Modell', wireObjN: '{f} · {n} Kanten', wireObjInfo: 'Importiertes {f}-Modell mit {n} Kanten. Kanten zwischen Flächen in einer Ebene sind weggelassen.',
      wireDrag: 'Ziehen zum Drehen', wireSpin: 'Vorschau dreht sich', wireSpeed: 'Tempo', wireEdges: 'Kanten',
      wireOnAir: 'Spieler-Bildschirm: „{name}“', wireOffAir: 'Spieler-Bildschirm: kein Wireframe',
      wireShowToast: '„{name}“ wird auf dem Spieler-Bildschirm gezeigt.', wireImported: '„{name}“ geladen ({n} Kanten).',
      wireBadObj: 'Das ist keine lesbare OBJ- oder STL-Datei.', wireTooBig: 'Das Modell ist zu groß (~{n}k Kanten). Bitte vereinfachen.',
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
  ncSrvHint: 'server/chat-server.py auf diesem Rechner starten (siehe README) und hier seine Adresse eintragen. Von GitHub Pages aus: localhost:8000',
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
    },
    en: {
      gmkPlayer: 'Players ⧉', gmkPlayerT: 'Open the player screen (second window for a projector or second screen)',
      gmkBar: 'GM tools',
      wireBtn: 'Wireframe', tWireBtn: 'Generate buildings or load OBJ/STL models and show them as a red wireframe on the player screen',
      wireTitle: 'Wireframes', wireModels: 'Models', wireNew: '+ Building', wireImport: '+ OBJ/STL', wireNone: 'No models yet.',
      wirePick: 'Add a building on the left or load an OBJ or STL model.', wireName: 'Title', wireShow: 'Show', wireShown: 'Shown',
      wireHide: 'Hide', wireDel: 'Delete', wireConfirmDel: 'Delete model "{name}"?',
      wireType: 'Type', wireFloors: 'Floors', wireFloorsS: 'floors', wireSize: 'Footprint', wireSeed: 'Seed', wireDice: 'Roll again',
      wireType_tower: 'Skyscraper', wireType_arco: 'Arcology', wireType_round: 'Round tower', wireType_industry: 'Industrial plant', wireType_block: 'City block',
      wireObj: '{f} model', wireObjN: '{f} · {n} edges', wireObjInfo: 'Imported {f} model with {n} edges. Edges between faces in one plane are left out.',
      wireDrag: 'Drag to turn', wireSpin: 'Preview spins', wireSpeed: 'Speed', wireEdges: 'edges',
      wireOnAir: 'Player screen: "{name}"', wireOffAir: 'Player screen: no wireframe',
      wireShowToast: '"{name}" is shown on the player screen.', wireImported: '"{name}" loaded ({n} edges).',
      wireBadObj: 'This is not a readable OBJ or STL file.', wireTooBig: 'The model is too big (~{n}k edges). Please simplify it.',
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
  ncSrvHint: 'Start server/chat-server.py on this computer (see README) and enter its address here. From GitHub Pages: localhost:8000',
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
    },
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const lang = () => {
    const q = new URLSearchParams(location.search).get('lang');
    const s = (q && L[q]) ? q : localStorage.getItem('netrun-gm:lang');
    return L[s] ? s : (navigator.language || 'en').toLowerCase().startsWith('de') ? 'de' : 'en';
  };
  /** Translate a key, filling {placeholders}. */
  function t(key, vars) {
    const s = L[lang()][key] ?? L.de[key] ?? key;
    return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : s;
  }
  let toastEl = null, toastT = 0;
  function toast(msg, err = false) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast gmk-toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.toggle('err', err);
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }
  /** The player screen: netrun.html#player, in its own window. */
  const player = location.hash === '#player';
  function openPlayer() {
    const base = location.pathname.replace(/[^/]*$/, '');
    window.open(`${base}netrun.html#player`, 'netrun-player', 'width=1280,height=800');
  }

  /* ---------- buttons ---------- */
  const tools = { player: openPlayer };
  const BTN = [['player', 'gmkPlayer', 'gmkPlayerT'], ['chat', 'chatBtn', 'tChatBtn'], ['img', 'imgBtn', 'tImgBtn'], ['wire', 'wireBtn', 'tWireBtn']];
  const buttons = () => BTN.map(([k, l, ti]) => `<button class="btn" data-gmk="${k}" title="${esc(t(ti))}">${esc(t(l))}</button>`).join('');
  let group = null, float = null;
  function place() {
    if (player || !document.body) return;
    const bar = [...document.querySelectorAll('.topbar .toolbar')].find((b) => !b.closest('[hidden]'));
    if (!group) { group = document.createElement('div'); group.className = 'group gmk-group'; }
    if (!float) {
      float = document.createElement('nav');
      float.className = 'gmk-float';
      document.body.appendChild(float);
    }
    float.setAttribute('aria-label', t('gmkBar'));
    group.innerHTML = buttons();
    if (bar) {
      if (group.parentNode !== bar) bar.appendChild(group);
      float.hidden = true;
      float.innerHTML = '';
    } else {
      group.remove();
      float.innerHTML = buttons();
      float.hidden = false;
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gmk]');
    if (b) {
      e.preventDefault();
      e.stopPropagation();
      document.querySelector('.topbar.open')?.classList.remove('open'); // close the drawer
      tools[b.dataset.gmk]?.();
      return;
    }
    if (e.target.closest('[data-lang]')) setTimeout(place, 0);
  }, true);
  window.addEventListener('storage', (e) => { if (e.key === 'netrun-gm:lang') place(); });

  function start() {
    place();
    // NETRUN shows its toolbar only after the deck is loaded
    new MutationObserver(() => {
      const bar = [...document.querySelectorAll('.topbar .toolbar')].find((b) => !b.closest('[hidden]'));
      if ((bar && group?.parentNode !== bar) || (!bar && float?.hidden)) place();
    }).observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  root.GMK = { esc, uid, t, toast, lang, player, openPlayer, tool: (k, fn) => { tools[k] = fn; } };
})(window);
