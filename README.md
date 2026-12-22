<p align="center">
  <img src="docs/banner.svg" alt="CYBERPUNK RED TOOLS: no data shipped, everything is read from your own files" width="100%">
</p>

<p align="center">
  <b>Browser tools for running and playing <i>Cyberpunk RED</i>: character generator, Netrunning GM board, solo play, term list and live GM tools for the table.</b><br>
  <a href="https://thismusicdude.github.io/CyberpunkRedTools/">▶ Open the tools</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#tutorials">Tutorials</a> ·
  <a href="#sys--setup">Setup</a> ·
  <a href="#legal">Legal</a>
</p>

> [!IMPORTANT]
> **Unofficial fan project.** This is not made, endorsed or checked by R. Talsorian Games or CD Projekt Red.
> Cyberpunk RED and the Netrunning Deck are © R. Talsorian Games, Inc.
>
> **Bought files only.** This repository ships **no rules text, tables, card images or card text**. Every tool scans
> the data **from your own, purchased copy** of the rulebook PDF or the card ZIP, **locally in your browser**. Nothing
> leaves your computer. Only the parsed tables are kept in your browser, never the PDF itself.
> **You must buy every file before you scan it.** See [Buy the books first](#buy-the-books-first).

---

## Contents

- [Buy the books first](#buy-the-books-first)
- [Quick start](#quick-start)
- [Tutorials](#tutorials)
  - [Start page](#start-page)
  - [CHAR//GEN: character generator](#chargen-character-generator)
  - [NETRUN//GM: Netrunning board](#netrungm-netrunning-board)
  - [SOLO//MODE: solo play](#solomode-solo-play)
  - [TERMS//DB: term list](#termsdb-term-list)
  - [GM//TOOLS: player screen, chat, pictures, wireframes](#gmtools-player-screen-chat-pictures-wireframes)
  - [PHONE//CHAT: chats on the players' phones](#phonechat-chats-on-the-players-phones)
- [Tips](#tips)
- [How the book data is read](#how-the-book-data-is-read)
- [SYS//SETUP: run it yourself](#sys--setup)
- [License](#license) · [Legal](#legal)

---

## Buy the books first

> [!CAUTION]
> **The files must be bought.** Scan only PDFs and ZIPs you have purchased yourself. Copies from anywhere else are not
> allowed: don't share your files, and don't ask others for theirs.

These tools exist because R. Talsorian Games makes a great game. **Supporting the authors is mandatory for this
community.** If you use the tools, you own the books. Every purchase pays the people who write, draw and design
Cyberpunk RED and keeps new material coming.

| Product | Used by | Buy it on DriveThruRPG |
|---|---|---|
| **Cyberpunk RED** core rulebook, German (*Grundregelwerk*) | CHAR//GEN, SOLO NPCs, run generator, faces, ad easter egg | [Cyberpunk RED (deutsch)](https://www.drivethrurpg.com/de/product/378722/cyberpunk-red) |
| **Cyberpunk RED** core rulebook, English | run generator | [Cyberpunk RED (English)](https://www.drivethrurpg.com/de/product/333585/cyberpunk-red) |
| **Netrunning Deck** | NETRUN//GM | [Netrunning Deck](https://www.drivethrurpg.com/de/product/372730/netrunning-deck) |
| **Single Player Mode** | SOLO//MODE | [Single Player Mode](https://www.drivethrurpg.com/de/product/535790/single-player-mode) |

The scan screens in the tools link to the same pages.

> [!NOTE]
> **Sorry, English players:** a lot of this only works with the **German core rulebook**, the translation published by
> [Truant](https://www.truant.de/). CHAR//GEN, the NPC stats in SOLO//MODE, the faces and logos and the ad easter egg are
> built for that edition, because it is the only one I own right now. Support for the English core rulebook will come
> once I can buy it. Until then, NETRUN//GM (including the run generator), SOLO//MODE itself and TERMS//DB work fine in English.

---

## Quick start

1. Open **<https://thismusicdude.github.io/CyberpunkRedTools/>** in a current Chrome, Edge, Firefox or Safari.
2. Pick a tool on the start page.
3. The first time, the tool asks you to **scan your PDF** (or the card ZIP). Drop in the file you bought. It is scanned on your computer and never leaves it.
4. Tick *remember* if offered, and you won't be asked again in this browser.

| Tool | What you scan (bought from DriveThruRPG) | Language |
|---|---|---|
| **CHAR//GEN** | German core rulebook PDF (*Cyberpunk RED Grundregelwerk*) | German only |
| **NETRUN//GM** | `Netrunning_Deck_v2_Individual_PNGs.zip` (card images) | DE / EN |
| ↳ run generator | core rulebook PDF, English or German (only the two roll tables are kept) | DE / EN |
| **SOLO//MODE** | `Single_Player_Mode.pdf` (NPC stats: German core rulebook, optional) | DE / EN |
| **TERMS//DB** | nothing | DE / EN |
| **GM//TOOLS** | nothing (faces and the ad easter egg need the German core rulebook) | DE / EN |

---

## Tutorials

<img src="docs/h-start.svg" alt="START//PAGE" width="100%">

### Start page

<img src="docs/img/start.png" alt="Start page with the four tools" width="100%">

The start page (`index.html`) is the mode picker. Click a tile to open a tool. **DE | EN** switches the language for every
tool. The GM buttons at the top right (**Players ⧉ · Chat · Pictures · Wireframe**) are on every page, see
[GM//TOOLS](#gmtools-player-screen-chat-pictures-wireframes).

---

<img src="docs/h-char.svg" alt="CHAR//GEN" width="100%">

### CHAR//GEN: character generator

Rolls or builds complete characters with the core rulebook's creation rules. **German only:** it reads the German
edition of the core rulebook, and its interface is German.

**First start:** scan your German core rulebook PDF. The tool rebuilds roles, stat templates, skills, gear, cyberware,
lifepath tables and rule numbers from it, about 340 items in total, and stores only those tables.

**Make a character**

1. Pick a way on the start screen:
   - **Komplett generieren** rolls a whole character in one go.
   - **Straßenkind**, **Edgerunner** or **Komplettpaket** opens the guided assistant.
2. The assistant goes step by step: role → lifepath → role lifepath → stats → skills → gear → identity.
   - The steps are on the left and your choices in the middle as tiles.
   - The right column shows the book's text for whatever your pointer is on, plus a live summary.
3. Every lifepath answer can be rerolled, picked from the list, or replaced with **Eigene Antwort** (your own text).
4. The method (Straßenkind, Edgerunner, Komplettpaket) only guides the assistant. On the sheet (**Bogen**) everything is
   free to change: the rank of the role ability (4 at the start, 1–10), stats, every skill of the book (unlearned ones
   grey at level 0) and the gear, which is the inventory of the play view (rename, amount, add from the book, remove).
   The rank counts everywhere: the role ability tab, its rolls, the Netrunner's NET actions per turn and the print sheets.

**Play with it**

- **Double-click** a stat or skill to roll it: stat + skill + 1d10, with critical success and failure. The terminal overlay
  shows which difficulty values you beat.
  - **Space** rolls again, **Esc** closes it.
  - After an attack, **D** rolls the damage.
- **Spiel** (the play view) tracks HP, luck, money, ammunition and inventory. Penalties from armor, wounds and the
  situation are applied to every roll.
  - The first box holds name, picture and logo with the HP bar (− / + beside it). **Schaden, Heilen & Treffer** and the
    death save fold out below it.
  - Below: the stats with **Glück**, and **Mali & Modifikatoren** to fold out.
  - **Proben** lists every skill of the book, grouped as on pages 82–84 (Aufmerksamkeitsgruppe, Körperbeherrschungsgruppe
    …), each group folding out. Skills and groups are read from your PDF. Unlearned skills roll at level 0. The search
    opens the groups with hits.
- **Death saves and critical injuries** (*Traumaprobe*, *Kritische Verletzungen*) fold out in the HP box. The rule and
  both 2d6 injury tables are read from your rulebook:
  - **Würfeln** rolls the death save: 1d10 plus the penalty must stay under your BODY (KRA), a 10 always fails, and every
    save adds to the penalty. Back at 1 HP or more, the running penalty is gone.
  - **Krit. Körper** and **Krit. Kopf** roll an injury you don't have yet and apply the bonus damage. Its penalties count
    in your rolls, and the worst injuries raise the base penalty of the save.
  - A hit while mortally wounded rolls the injury and raises the penalty on its own.
- **Double-click** any item to see its book stats and description.
- Equip (⏻) a Cyberdeck and a **Cyberdeck** tab appears. Fill its slots with your programs. The deck also shows up in
  NETRUN//GM.
- A Netrunner (role ability Interface) gets the Interface apps from the scanned book, at the top of the
  **Cyberdeck** tab. Click an app for its book description, then
  **Würfeln** (Interface + 1W10) or **Beispiel** for the book's example. A **NET-Aktionen** counter (− / + / ↺) takes
  its maximum from the book's table. Apps whose book text names damage (Schocker: 1W6) also offer **Schaden**, in
  the popup and as a follow-up after the roll.
- **◈ NetMode** (Cyberdeck tab) opens the Cyberdeck full screen. Without a card set it opens the terminal at once.
  With the NETRUN card ZIP saved in this browser, it asks **Karten oder Terminal?**, with a **merken** box to keep the
  choice. The menu entry **NetMode:** switches between ask, cards and terminal later.
  - **Terminal (DECK//TERM):** a green terminal. NET actions, connection, the floor you are on, the turn and every
    program with its status stay in view. Commands work like a Linux shell, with no slash, with autocomplete (Tab, or
    Tab on an empty prompt for every command; ↑/↓ for history): `einklinken`, `ausklinken`,
    `prog Schwert aktivieren`, `prog Panzer itg -`, `kundschafter`, `schocker schaden`, `ebene Lobby` (remembers the
    floor's name), `bewegen …`, `zug`, `installieren …`, `status`, `ls`, `2w6+5`, `hilfe` / `help`, `clear`, `exit`. Interface apps roll with
    the dice animation (when it is on).
  - **Cards:** the program cards laid out like the NETRUN Cyberdeck, with the same status menu (Program Row, Aktiviert,
    Benutzt, Desintegriert, Verbraucht), stamps, turned cards and ITG tracker. Program Row ↔ Aktiviert costs the NET
    action; the other states are only noted, as in NETRUN. Plus app buttons, the NET-action counter, the connection
    (einklinken/ausklinken), a field for the floor's name, next turn and a log. Click a card to zoom in.
    **⌨ Terminal** switches to the terminal, and `karten` switches back. The side panel has the dice tool with the
    Protokoll below it.
  - In both, every action that is a NET action takes one off the counter, and is refused when none are left. Which
    actions those are comes from the book's list of NET actions: the scan numbers them (na.1 …, frei.1 …), NetMode
    maps those IDs and checks that the book still holds the same entry under each one (`aktionen` shows the check).
    Command words come from the book too.
- **Würfel** (play view, above the weapons, and in NetMode's side panel): any XWX roll plus a bonus field (negative
  for a penalty), with quick buttons (1W10, 1W6, 2W6 …). **Würfeln** or Enter rolls with the dice animation. The
  **Protokoll** below (about five entries tall, the same look as in SOLO//MODE and NETRUN//GM) lists every roll
  (checks, attacks, damage, apps) and the NetMode actions, with follow-up rolls such as damage.
  - **System → Würfelanimation** switches the animation off: rolls then go straight to the Protokoll. The same switch
    is in SOLO//MODE; the setting holds for both.
  - In the terminal: `2w6+5`, `1w10`, `w6-1`, also `würfeln 2w6+5` or `roll 1d10`. Works in NETRUN's terminal too.
- Own programs and hardware travel to NETRUN//GM with the deck. Their values (WAH/TEM for Black ICE, ANG, VER, ITG)
  are typed into the deck table, as on NETRUN's **?** cards, and stay with the program when it goes back to the inventory.
  Older scans lack the apps: scan the PDF again.
- **Role ability tab**: every role but the Netrunner (who has the Cyberdeck tab) gets a tab named after its ability
  (Kampfsinn, Charismatische Wirkung, Bastler, Medizin, Glaubwürdigkeit, Teamwork, Verstärkung, Beschaffung, Moto).
  It shows the book's section from the chapter on role abilities: rules, rank entries (yours is open and marked),
  tables and the boxed examples, each with its page. Where the book names a roll (e.g. „Charismatische Wirkung + 1W10“),
  a **Würfeln** button rolls it. Red buttons sit above every table and paragraph that names a roll: dice tables (the
  Konzerner's team members), checks whose parts are all on the sheet (e.g. COO + Handel + Beschaffung + 1W10), plain
  rolls („Würfle 1W6 und addiere 1“), chances („Chance von 3 zu 10“), rolls at or under the rank and damage dice. The
  result comes in the dice pop-up (or only in the Protokoll when the animation is off). **⎙ Drucken** puts the ability on A4 in two columns (most fit on one page): all
  rank entries, yours framed, tables kept, the boxed examples left out, writing lines below. Older scans lack this:
  scan the PDF again.
- **Bilder** holds a profile picture and a corp or gang logo:
  - faces cut from the rulebook,
  - the 12 corporate logos (made transparent, with an outline),
  - or your own image.
- **Sperren** locks the build. HP, money and rolls keep working.
- **→ Solo** hands the character to SOLO//MODE.
- You can save several characters and export them as text or JSON.
- **Drucken** (top bar, left of the menu) prints a compact A4 sheet, usually a single page: stats, skills, weapons, armor, gear, the death
  save with the injuries so far, the lifepath and your notes. There are blank lines for HP, luck and money, and the room left
  at the bottom of the last page fills with writing lines, but never so many that they start a new page. First a dialog asks what to print, and it remembers your choice:
  - the character sheet, with the switch **gelernt** (only learned skills, or every skill of the book with the unlearned ones in grey)
  - the role ability and the Cyberdeck, added after the sheet. For the Cyberdeck you can also add cards for every program and
    piece of hardware in the inventory that is not installed yet (one card per copy).
  - **cards to cut out** for weapons, armor and gear that has a description in the book. They are the same size as the program cards.
    Weapon cards show the base value, damage, ROF, hands, a tick box per round in the magazine and the range DVs. Armor cards show
    SP, the penalty and a tick box per point of SP.

  - a **glossary** as the last page: the abbreviations on the sheet and the cards (attributes, TP, MEN, SW, AF, SG, the program
    values) written out as the book does, with the rulebook page. The terms come from your scanned PDF.

  Every part starts on a new page. Ctrl+P prints your last choice.
- **⎙ Drucken** in the Cyberdeck tab prints the deck for pen & paper. Page 1 has the slots, tick boxes for the NET actions of
  12 turns, every Interface app and every NET action with the book's text and page. Then comes one card per program
  (63 × 88 mm, nine per page, cut along the dashed lines): stats, Integrität and state as tick boxes, and the book's effect text. The top right corner shows the type: a black
  corner for Angreifer, one thick diagonal line for Verteidiger, two close lines for Verstärker, a black corner with a line beside it
  for Schwarzes ICE, and nothing for hardware.
  Free spots on the last page get blank cards for later programs. Tick in pencil, then erase to use the sheet again.

---

<img src="docs/h-netrun.svg" alt="NETRUN//GM" width="100%">

### NETRUN//GM: Netrunning board

A GM board for netruns, built around the official Netrunning Deck. **First start:** scan your own
`Netrunning_Deck_v2_Individual_PNGs.zip`. With *remember deck* on, it stays in this browser (IndexedDB).

**Build the NET architecture**

1. Drag cards from the library onto a floor, or click a card to put it on the selected floor. Floor 1 is at the bottom,
   nearest the Netrunner.
2. The **NET map** shows the whole architecture as a graph and is where you edit it.
   - **+↑ / +↓** insert a floor above or below.
   - **⑂** starts a branch, and **⤴** moves a floor with everything above it.
   - **★** swaps a branch with the through path, and **✕** deletes a floor.
   - Double-click a node to move the Netrunner there.
3. Or let the **Generate** button roll a whole run with the core rulebook procedure:
   - 3d6 floors, branches, lobby and difficulty tables, demons on control nodes.
   - The preview shows every roll, and **Apply** builds it.

**Run it**

- Cards start face-down: you see them marked HIDDEN, players see the card back.
  - **◉** reveals one card. **◉** on a floor (Pathfinder) reveals the whole floor.
  - **⟲ Derez** flips Black ICE and Demons; this happens on its own at 0 REZ.
  - **⤾** turns Floor cards sideways (Backdoor, Download, Control).
- REZ trackers, DV markers and a small green console per card hold passwords and file contents. **Share notes** shows
  revealed consoles to the players.
- **Cyberdeck (Program Row):** set each program to installed, Rezzed, Used, Derezzed or Spent. **Next turn** resets Used.
  **Decks** saves program sets per Netrunner, and **Load deck …** puts one in the row.
- **NET actions** in the Cyberdeck header: count down with −, give back with +, ↺ resets, the small field sets the
  maximum (a deck from CHAR//GEN brings its own). **Show NET actions** puts the counter in the player view as well.
  Counters never print.
- **Terminal mode** (switch in the menu, `> deck//term_`): the Cyberdeck panel shows DECK//TERM instead of the cards,
  with the same commands as in CHAR//GEN. It needs the German core rulebook: `scan` reads the PDF right there (it
  stays in this browser). Drag the bar on top of the terminal to make it taller or shorter, like the NET map
  (double-click resets). The players' view and window show the same terminal, read-only.
  `cat 02` (or `cat 02.dat`, any ending) prints the public notes of floor 02: the shared notes of its revealed cards.
- Programs without a card in the deck (own programs, hardware from CHAR//GEN) show as a red pixel **?** card. Their
  values (ATK, DEF, for Black ICE also PER and SPD, and REZ) are edited right under the card.
- **Player view** previews what players see, and **Players ⧉** opens it as a second window for a projector or TV.
- **Ctrl/Cmd+Z** undoes. A log, JSON export and import, and **Reset run** are also there.
- **Drucken** (top bar, left of the menu) prints the run on A4: the NET map at the top (floor numbers and names only), then every floor in order and the
  Cyberdeck, one row per card.
  The rules text is cut straight from your card images, with the empty white space trimmed away. The values sit in a
  plain table (from the card reading), with a dashed cell for the current REZ. Floor cards show their DV and your data
  note. The last page is a glossary of the value abbreviations, on a page of its own, so you can leave it out once
  you have it.
- On the German page the cards and values use the names of the German rulebook (Höllenhund, WAH/TEM/ANG/VER/ITG,
  SG). Hover an abbreviation for a moment to see the full term, in either language.

Card stats are read from your card images by OCR, see [How the book data is read](#how-the-book-data-is-read).

---

<img src="docs/h-solo.svg" alt="SOLO//MODE" width="100%">

### SOLO//MODE: solo play

Play without a GM, using R. Talsorian's *Single Player Mode*. **First start:** scan your own `Single_Player_Mode.pdf`.
The tool rebuilds its 83 tables, the oracle and the morale matrices from it.

| Tab | What you do there |
|---|---|
| **Oracle** | Ask yes/no questions with five odds, get verb · noun · adjective prompts, roll any dice (`2d6+1`). |
| **Mission** | Build a job in five steps (who's hiring, type, focus, payment, twist). A briefing sums it up. **Drucken** prints the job on A4. |
| **Beat chart** | Hook → d6 developments and cliffhangers → climax → resolution, with random encounters. **Drucken** prints the beats with tick boxes. |
| **Combat** | Quick & dirty combat. Add your crew and opposition, pick tactics, roll attacks. The result explains every hit, with damage through armor. |
| **Checks** | Check series for netruns, investigations and social challenges. |
| **Clocks** | d6 pools with triggers. |
| **NPCs** | Quick NPCs or NPCs by role. Stats and attacks come from the German core rulebook (optional), with death saves and critical injuries. **Drucken** (in the tab or in the top bar) puts every ticked NPC on compact cards, about 6 to 8 per A4 page. |
| **Characters** | Characters sent from CHAR//GEN, with HP, luck and armor tracking and double-click rolls. |
| **Tables** | Search and roll on every table, with page numbers. |

The **Drucken** button in the top bar only shows on the Mission, Beat chart and NPCs tabs.

With the German interface, single words from the tables get a German translation next to them, from
[Wiktionary](https://en.wiktionary.org/). You can turn this off under **System → Deutsche Übersetzung**.

---

<img src="docs/h-terms.svg" alt="TERMS//DB" width="100%">

### TERMS//DB: term list

Look up Cyberpunk RED terms in German ↔ English: stats, skills, roles, combat, netrunning, programs, Black ICE and Night
City slang. It holds only names, no rules text.

- Type to search. Case and accents don't matter, so `ueberreden` finds *Überreden*.
- Filter by category, and click a term to copy it.
- `terms.html?q=netrunner` opens with a search filled in.
- Add your own terms. They stay in this browser.

---

<img src="docs/h-gm.svg" alt="GM//TOOLS" width="100%">

### GM//TOOLS: player screen, chat, pictures, wireframes

These buttons are on **every page**: **Players ⧉ · Chat · Pictures · Wireframe**. Before a page has loaded its PDF or
deck, they sit in a small bar at the top right.

#### Players ⧉: the player screen

Opens a second window for a projector, TV or second monitor. Drag it there and make it full screen. It follows everything
live. Without a deck loaded, it shows a dark stage where chats, pictures and wireframes appear. With a deck, it shows the
netrun as the players may see it.

#### Chat: in-world messages

<img src="docs/img/chat-editor.png" alt="Chat editor with senders, sent and planned messages" width="100%">

Text messages from fixers, corps and NPCs, shown as a phone on the player screen.

1. **+ Sender:** give a name and a handle (`@lorem.ipsum`), then pick a colour or a face (faces need the rulebook read
   in CHAR//GEN).
2. **+ Chat:** give it a title and a colour.
3. **Plan messages ahead.** They wait below the *Planned* line. **▶ Send** sends one, and ↑ ↓ sort them.
4. **Write live during the session.** **Enter** sends at once, and **+ Plan** keeps the text for later. Pick any sender,
   or *Crew* for a reply.
5. **Shown to players** puts the chat on the player screen. Only the GM decides what is shown: **Hide all** removes it,
   and players can't switch chats. New messages arrive one by one with *"… is typing"*.
6. ↶ takes a sent message back.
7. **Export / Import chats** saves everything as JSON, so you can prepare a session at home.

<img src="docs/img/player-chat.png" alt="Player screen with the chat phone and a QR code" width="100%">

#### Pictures: show an image

<img src="docs/img/img-editor.png" alt="Picture selection with titles" width="100%">

1. Paste an image URL and a title. The preview shows right away whether it loads.
2. **+ Keep** saves it to your selection, and **Keep & show** also puts it on the player screen.
3. **Show** on any card displays that picture full size with its title, until you hide it.

Titles and URLs can be edited later. On the https site, use https image links. The selection stays in this browser.

#### Wireframe: buildings and 3D models

<img src="docs/img/wire-editor.png" alt="Wireframe editor with a generated arcology" width="100%">

Red, glowing wireframes on the player screen, for the corp tower the crew is about to hit.

1. **+ Building** generates one from a **seed**: skyscraper, arcology, round tower, industrial plant or city block.
   - Set floors and footprint.
   - The same seed always gives the same building, and 🎲 rolls a new one.
2. **+ OBJ/STL** loads your own `.obj` or `.stl` model (binary or ASCII). Only the edges that shape the model are kept.
3. Drag the preview to turn it. **Show** puts it on the player screen, where it keeps spinning, with a scanner frame and
   your title.

<img src="docs/img/player-wire.png" alt="Player screen showing a spinning red wireframe tower" width="100%">

#### Easter egg: ad breaks (German core rulebook only)

Once the German core rulebook has been read, the in-world adverts are cut out of it. **System → Werbung jetzt zeigen**
then runs an ad break on the player screen, which players can skip after 3 s. With any other PDF, nothing appears.

---

<img src="docs/h-phones.svg" alt="PHONE//CHAT" width="100%">

### PHONE//CHAT: chats on the players' phones

<table><tr>
<td width="34%"><img src="docs/img/phone.png" alt="A chat on a phone"></td>
<td width="34%"><img src="docs/img/phone-list.png" alt="The phone's chat list"></td>
<td>

**Optional.** Players read, and if you allow it write, chats on their own phones.

**It stays in your local network.** A tiny server runs on the GM's computer. Chats go from your browser to it and from
there to the phones in your Wi-Fi. Nothing goes over the internet.

</td></tr></table>

**Set up (GM)**

1. You need Python 3, nothing else to install. In the project folder, run:
   ```bash
   python3 server/chat-server.py        # Windows: py server\chat-server.py
   ```
2. If your system asks, allow incoming connections for Python, because that is how the phones reach it.
3. Open NETRUN//GM **on the same computer**, either the GitHub Pages site or `http://localhost:8000/netrun.html`.
4. In the chat editor footer, connect to `localhost:8000`. If Chrome asks whether the page may reach devices on your
   network, allow it.
   - An https page may only reach a local server through `localhost`, so the server must run on the GM's computer.

**Join (players)**

1. Every chat has a **four-digit phone code**.
   - **QR** shows a QR code for that chat on the player screen.
   - **QR** next to the phone address shows one without a code.
   - ⧉ copies a link, and ↻ makes a new code (the old one stops working).
2. Players scan it, or open the address on a phone in the same Wi-Fi, e.g. `http://192.168.0.42:8000/chat.html`.
3. They pick a name and add chats by code. A phone can follow several chats, each with an unread count.
4. A phone sees only the chats of its codes, and only sent messages.

**Phones write** (per chat, off by default) lets players reply under their name. Their messages appear on every phone
with that code, the GM page takes them in (tagged *Phone*), and from there they reach the player screen.

The server serves no PDFs, ZIPs or hidden files. It refuses writing where it is off, limits message length and slows
down spam. Only the GM computer may change chats.

---

## Tips

- **Language:** use **DE | EN** at the top right. A link with `?lang=en` or `?lang=de` forces a language.
- **Mobile:** below 800 px every tool folds its toolbar into a ☰ menu. You switch columns with a bar at the bottom.
- **Your data stays in your browser** (localStorage and IndexedDB):
  - characters, runs, chats, pictures and models,
  - the parsed tables from your books.
  Clearing the site data removes them. Each tool also has its own **Eject** entry in the System menu.
- **Back up** with the JSON export (characters, runs, chats) before clearing your browser.

---

## How the book data is read

Everything below runs **in your browser**, on **your** files:

- **PDFs** (core rulebook, *Single Player Mode*) are read with [pdf.js](https://mozilla.github.io/pdf.js/). The tools rebuild
  tables from the text positions: multi-column lists, ranges, dice from `1d6` to `1d100`, and tables that continue across
  pages. They check that every die result maps to exactly one entry. Price tables are told apart by their cell colours.
  The personalised footer of your PDF is ignored.
- **Faces and logos** are cut from fixed spots in the German core rulebook. Only page numbers and coordinates are in the
  code, never the images.
- **Card stats** in NETRUN//GM are read from your card images with [Tesseract.js](https://github.com/naptha/tesseract.js) (OCR).
  - Only the number boxes are read, in several passes, and a value counts once two passes agree.
  - The first time, Tesseract.js downloads about 5 MB from jsDelivr.
  - **System → Re-read card stats (OCR)** reads them again.
  - Without internet you can type the values in.
- The repo only holds card **names and types**, and the formulas for derived values (HP, Humanity), written in our own
  words.

---

<a id="sys--setup"></a>
<img src="docs/h-setup.svg" alt="SYS//SETUP" width="100%">

### Run locally

Any static server works. SOLO and CHAR don't work over `file://`, because pdf.js loads as a module.

```bash
python3 -m http.server 8000      # → http://localhost:8000
# or, with chats on phones:
python3 server/chat-server.py    # serves the site too → http://localhost:8000
```

`server/chat-server.py [port] [--allow ORIGIN]` takes a port and extra allowed origins. GitHub Pages and localhost are allowed by default.

### Project layout

```text
index.html  chargen.html  netrun.html     the pages stay at the top, so links and
solo.html   terms.html    chat.html       QR codes keep working
css/          style.css (shared) · chargen.css · solo.css · check.css (roll overlay)
js/shared/    i18n.js (DE/EN) · mobile.js (burger menu, bottom bar) · qr.js
js/netrun/    app.js (board) · archgen.js (run generator) · netmap.js · deckedit.js · cardpick.js · termnote.js
js/chargen/   chargen.js · cg-parser.js (rulebook) · cg-faces.js (faces, logos, ads) · cg-check.js · cg-play.js · cg-deck.js
js/solo/      solo.js · solo-parser.js (PDF tables) · solo-dict.js · solo-i18n.js · solo-stats.js
js/terms/     terms.js
js/gm/        gm-kit.js (buttons on every page) · net-chat.js · chat-view.js · net-images.js · net-wire.js · net-ads.js
js/phone/     chat-phone.js (chat.html)
server/       chat-server.py (optional, local network only)
lib/          JSZip · pdf.js
docs/         README banner, headers and screenshots
```

Some files serve more than one page: `solo-parser.js` also reads the run generator's tables, `cg-parser.js` and
`cg-check.js` also run in SOLO, `cg-faces.js` also in NETRUN. They sit with the tool they were written for.

### Host on GitHub Pages

1. Push the repository as it is: the pages, `css/`, `js/`, `lib/`, `docs/`, `server/`, `LICENSE` and `README.md`. The
   `.gitignore` keeps PDFs, ZIPs and images out; only the README screenshots in `docs/img/` are allowed.
2. Under *Settings → Pages* choose *Deploy from a branch*, then `main` and `/ (root)`.
3. After about a minute the site is live at `https://<user>.github.io/<repo>/`.

There is no build step. The bundled libraries are `lib/jszip.min.js` (MIT) and pdf.js (`lib/pdf.min.mjs`,
`lib/pdf.worker.min.mjs`, Apache-2.0). Google Fonts and Tesseract.js (for OCR) load from a CDN.

> The screenshots in this README use invented placeholder data only (Lorem ipsum). They contain no book or card content.

---

## License

This program is free software: you can redistribute it and/or modify it under the terms of the **GNU Affero General
Public License, version 3**, as published by the Free Software Foundation. See [LICENSE](LICENSE).

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more details.

In short: you may use, change and share it. Anyone who shares a changed version, or runs one online for others to use,
must publish its complete source code under the same license.

The libraries in `lib/` keep their own licenses, which are compatible with the AGPL: JSZip (MIT or GPLv3, see the header
of `lib/jszip.min.js`) and pdf.js (Apache 2.0, see `lib/LICENSE-pdfjs.txt`). The license covers this code only, not
Cyberpunk RED or the Netrunning Deck.

## Legal

**This is an unofficial fan project.** It is not affiliated with, endorsed or sponsored by R. Talsorian Games or
CD Projekt Red.

- Cyberpunk RED, the Netrunning Deck and *Single Player Mode* are © R. Talsorian Games, Inc. Cyberpunk is a registered
  trademark of CD Projekt Red S.A.
- **No book content is shipped.** This tool contains no card images, no card text, and no tables or text from the core
  rulebook or *Single Player Mode*. It holds only:
  - card names and types,
  - the game mechanics in our own words,
  - the formulas for derived values and the point budgets.
- Roles, templates, skills, gear, lifepath tables, NPC stat blocks, solo tables and card stats are read at runtime
  **from your own files**.
- The scan screens link to the products on DriveThruRPG. You must buy a file before you scan it.
- Translations from [Wiktionary](https://en.wiktionary.org/) are licensed under
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). They are fetched at runtime, not shipped.
