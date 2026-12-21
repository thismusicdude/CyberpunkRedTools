# Cyberpunk RED Tools

`index.html` is the start page: pick CHAR//GEN (`chargen.html`), NETRUN//GM (`netrun.html`), SOLO//MODE (`solo.html`) or TERMS//DB (`terms.html`).

## NETRUN//GM

A browser-based GM tool for netruns in *Cyberpunk RED*, built around the official Netrunning Deck user's guide.

**No card images are included.** On first visit the page asks for your own copy of
`Netrunning_Deck_v2_Individual_PNGs.zip`. The ZIP is only read locally in your browser and is never uploaded.
If you choose to, the browser remembers it in IndexedDB, so you don't have to load it again every time.

## Features

**NET Architecture**
- Create, reorder and name floors. Floor 1 sits at the bottom, nearest the Netrunner, like on the table.
- Put cards on a floor by drag & drop (the possible targets are outlined while you drag) or by clicking (the card goes
  to the selected floor, and the floor lights up briefly). Demons go on top of the Control Node.
  On a phone, tapping a card opens a dialog with the card and its targets: the Cyberdeck for Programs, otherwise
  every floor (with its card count) or a new floor.
- Cards start face-down. You still see them (marked HIDDEN), while players only see the card back.
- ◉ reveals one card. ◉ on a floor (Pathfinder) reveals the whole floor.
- ⟲ Derez turns Black ICE or Demons upside down. This happens automatically at 0 REZ.
- ⤾ Backdoor, Download or Control turns Floor cards sideways.
- Each Floor card has a DV marker (DV6/8/10/12) that sits on the printed box, plus its data (passwords, file contents …)
  in a small green console under the card. The console shows only the first line, with **+N** when there are more lines.
  Clicking it opens a console editor for the GM. Save with Ctrl/Cmd+S, cancel with Esc.
  **Share notes** also shows the console of revealed cards in the player view. Tapping it there opens the console full
  screen with everything the players may know about the card: type, floor, DV (if DVs are shared), status and all of the
  data. It updates live when the GM changes something.
- A REZ tracker shows current and max REZ. Max REZ is read from the card via OCR (see below). You can also enter it yourself. Your entry takes precedence and is remembered per card type.
- Each card shows its stats underneath (PER, SPD, ATK, DEF, or Interface, NET Actions, Combat Number).
- ▶ marks the floor the Netrunner is currently on.
- The board shows one floor at a time: the one picked on the NET map. ▲/▼ buttons on the floor jump to the floors
  above and below it.
- The **NET map** (next to the floor, above it on a phone) shows the whole architecture as a graph and is where you
  edit it. The main line is the left column (floor 1 at the bottom). Each branch has its own column (B1, B2 …), linked
  to the floor it splits off from. Branches can split off any floor, including other branches. Runner, selected floor and
  revealed floors are marked.
- Map tools for the selected floor are icon buttons. Hover over one to see what it does; **?** opens a short help.
  - **+↑** and **+↓** insert a floor above or below.
  - **⑂** starts a branch at this floor.
  - **⤴** hangs the floor, with everything above it, on another floor: click the target on the map. You can also drag one
    node onto another.
  - **★** swaps a branch with the through path.
  - **✕** deletes the floor. The floors above it move down.
- Double-click a node to move the Netrunner there.
- Drag the map's background to pan it. The mouse wheel zooms towards the pointer; double-click the background to go
  back to 100 %. The zoom level is remembered.
- Drag the bar between the floor and the map to resize them. Double-click the bar to reset.
- Library cards and cards on the board can be dragged onto a map node to place them on that floor.

**Run generator (core rulebook)**
- **Generate** rolls a complete NET architecture with the core rulebook procedure: 3d6 floors (or a fixed number), branches on d10 ≥ 7, the first two floors on the lobby table, all others on the 3d6 table of the chosen difficulty (basic/standard/uncommon/advanced). Duplicate passwords and programs are rerolled, and control nodes can get a demon.
- The preview shows every roll and warns when more cards are needed than the deck has. **Apply** creates the floors with DV markers and the branches on the NET map. The preview shows the same graph above the roll list.
- The tables are not part of the tool. The first time, load your core rulebook PDF (English or German); only the two roll tables are stored, not the PDF.
- **System → Eject core rulebook** (or the link in the generator dialog) deletes the stored tables again.

**Cyberdeck (Program Row)**
- All Programs stand side by side at the same height, in columns of equal width. The status dropdown under each card
  sets what it is doing, and a coloured line on top of the column shows it:
  - ▽ Program Row: installed, not active.
  - ▲ Rezzed: active (cyan).
  - ⤾ Used: used this turn, the card turns sideways (yellow). **Next turn** sets it back to Rezzed.
  - ⟲ Derezzed: upside down, REZ goes to 0 (red). Back to Rezzed fills REZ up again.
  - ◐ Spent: once per netrun, sideways and face-down.
- ✕ means destroyed: the card goes back to the deck.
- **Decks** opens the deck editor: save Program sets per Netrunner (name, Netrunner, 5/7/9 slots), built from the
  Program cards of the deck (no copy limit). **From Program Row** saves the current row as a set.
- The **Load deck …** quick select in the Cyberdeck panel puts a saved set into the Program Row in one click (after
  asking, if the row is not empty) and sets the Netrunner's name. Saved decks stay in this browser.

**Other**
- The interface is available in German and English. Use the **DE | EN** switch at the top right or in the upload dialog. By default it follows the browser language. A link with `?lang=en` or `?lang=de` forces a language.
- There is no card limit: any card can be added as often as you like. The library shows how many times a card is in play.
- **Player view** previews what the players see, in the GM window.
- **Players ⧉** opens a second window for a projector or second screen. It syncs live. This needs "remember deck" to be on.
- Undo (Ctrl/Cmd+Z), log, export/import of a run as JSON, "Reset run" (the layout is kept).
- **GM tools on every page:** **Players ⧉**, **Chat**, **Pictures** and **Wireframe** are on every page (CHAR, NETRUN, SOLO, TERMS and the mode picker), in the
  toolbar or, before a page has loaded its PDF or deck, in a small bar at the top right (`gm-kit.js`). The player window works without a deck: then it
  shows a dark stage where chats, pictures, QR codes and ads appear, and it reloads by itself once the GM loads a deck.
- **Chat** opens the chat editor. Add senders (name, handle, and a colour or a face from the core
  rulebook, once it was read in CHAR) and chats, each with its own colour. Each chat holds planned messages, and **▶ Send** sends one. You can also write live:
  Enter sends right away, **+ Plan** keeps the text for later. A message can come from any sender or from the crew (a reply). ↶ takes a message back.
  Only the GM decides what the player screen shows. **Show to players** puts one chat in the phone in the corner of the player screen,
  and **Hide all** takes it away. Players cannot switch chats. New messages arrive one by one with "… is typing", and while you type live they see that too.
  Chats can be exported and imported as JSON, so you can prepare them before the session.
- **Chats on phones (optional, local network only):** start `python3 chat-server.py` in this folder (on Windows `py chat-server.py`) on the GM
  computer. It needs only Python, nothing to install. The chats never leave your network: GitHub Pages only delivers the page, and the chats
  go straight from your browser to this server and from there to the phones in your Wi-Fi.
  - GM: open NETRUN//GM on the same computer, either the GitHub Pages copy or `http://localhost:8000/netrun.html`. In the chat editor, connect to
    `localhost:8000`. An https page may only reach a local server through `localhost`, so the server has to run on the GM's computer. Chrome may ask
    whether the page may reach devices on your network; allow it.
  - Every chat has a four-digit **phone code** in its header. ↻ gives a new one and locks out the old, ⧉ copies a link with the code, and **QR** shows a QR
    code with this chat on the player screen. The **QR** button next to the phone address shows one without a code, so every player types their own.
    The QR codes are made locally (`qr.js`).
  - Players scan the QR code or open the address on a phone in the same Wi-Fi, e.g. `http://192.168.0.12:8000/chat.html`. They pick a name and add chats by
    their codes. A phone can follow several chats, with an unread count for each, and sees only the chats of its codes and only sent messages.
  - **Phones write** (per chat, off by default): players may write in that chat under their name. Their messages show up at once on all phones
    with that code. The GM page takes them into the chat (the senders appear with a *Phone* tag), and from there they reach the player screen.
    The server refuses writing in chats where it is off, limits the length and slows down rapid sending. Everything else only the GM computer changes,
    and the server accepts that only from the GitHub Pages copy, localhost or origins given with `--allow`.
  - When asked, allow incoming connections for Python (macOS, Windows firewall), because that is how phones in your Wi-Fi reach it.
    The server does not serve PDFs, ZIPs or hidden files.
- **Wireframe** shows buildings or your own 3D models as a red, glowing wireframe on the player screen, with a scanner frame and the title
  (player window only). **+ Building** generates one from a seed: skyscraper with setbacks, arcology with skybridges, round tower, industrial plant
  or city block, with adjustable floors and footprint. The same seed always gives the same building, and 🎲 rolls a new one. **+ OBJ/STL** loads a Wavefront
  `.obj` or an `.stl` file (binary or ASCII; STL is turned from Z-up to Y-up so it stands) and keeps the edges that shape the model, leaving out the diagonals between faces in one plane. The model spins, or you drag the preview
  to turn it, and the player screen follows. It is drawn by hand on a canvas, with no 3D library (`net-wire.js`). Generated buildings keep only their
  settings, and imported models stay in this browser (IndexedDB).
- **Pictures** keeps a selection of pictures by URL, each with a title. **Show** puts one on the player screen, full size with its title
  above, until you hide it. Like the ad break, it shows in the player window only. You can edit a picture's title and URL, sort the selection, and see right away if a
  picture does not load. On https pages (GitHub Pages), use https links, because browsers often block http pictures there. The selection stays in this browser.
- Easter egg, German core rulebook only: when the rulebook is read (in the NET architecture generator or in the character
  generator), `cg-faces.js` cuts the 10 in-world adverts from fixed spots in the book. Afterwards the **System** menu offers
  *Werbung jetzt zeigen*. The ad break runs only in the player window. If none is open, a notice says so. It counts
  down for 6 s, and you can skip it after 3 s. *Eject rulebook* in the generator removes the adverts. With any other PDF, nothing appears.

## Solo mode (`solo.html`)

A second tool for solo play with *Single Player Mode*. Switch between the tools with **NETRUN | SOLO** at the top left.
Again, no book content is included: on first open the page asks for your own `Single_Player_Mode.pdf`. The app reads
the PDF's text layer with [pdf.js](https://mozilla.github.io/pdf.js/) in the browser, rebuilds the tables from the text
positions (multi-column lists, ranges like `1–5`, dice from `1d6` to `1d100`, `2d6`, `2d10`, tables continued across
pages) and checks that every die result maps to exactly one entry. With the v1.0 PDF, 83 tables are read completely,
plus the oracle and morale matrices. The interface is available in German and English. Table entries come from the
PDF in English; with the German interface, single words are translated (see below), longer entries stay in English.

- **Oracle**: closed question with five probabilities (ranges from the PDF), open question with verb · noun · adjective, dice (`XdY+Z`) and a d10 check with critical success and failure.
- **Mission**: five-step mission builder (who's hiring, mission type, focus, payment, twist), one step per row with text fields that grow with long results; focus entries can be edited. A **briefing** on top sums up the whole job at a glance. Category tables are chained, e.g. *People of Night City → Street/Combat Zone → Edgerunner*.
- **Beat chart**: hook, then a d6 (odd cliffhanger, even development), climax and resolution, with notes and a cycle counter. Plus random encounters by area and time of day.
- **Combat**: quick & dirty combat in numbered steps. **Who fights**: load characters (crew), saved NPCs or core
  rulebook templates (opposition), or add free entries; weapon, attack base, speedware and bullet dodging are filled in,
  and each combatant shows how many attacks it gets and why (crew 1, Mook 1 … Boss 4, +1 hardened, speedware, tactics).
  **Tactics**, then **roll attacks** (base + 1d10 with the wound penalty, a natural 1 costs the next attack; or roll
  yourself). The **result** compares highest to highest and explains every pair; a hit can roll the attacker's weapon
  damage, which goes through the defender's body armor (SP, ablated by 1) and comes off the linked HP. Morale roll from
  the PDF table.
- **Checks**: series for netruns (floors → 3/5/7 checks, floor count can be taken from the netrunning tool), investigations and social challenges. The majority decides, Black ICE hits are counted.
- **Clocks**: d6 pools with triggers. 1s are removed, optionally 6s too; ±1 d6 and a note when several 1s empty the pool at once.
- **NPCs**: quick NPC (look, occupation, quirk, name, handle, mood) or NPC by role, saved with notes.
  **Stats & attacks** come from the NPC section of your German core rulebook (*Wichte und Schläger*, 10 NPCs from
  Mook to Boss): pick a threat level and roll a template, or choose one. **Roll all** rolls the stats too, and
  **NPC by role** picks the matching template when there is one (e.g. Netrunner). Each NPC shows its stats, HP with
  wound state, armor SP, weapons with skill base and damage, skill bases, cyberware and gear. Double-click a stat,
  skill, weapon or damage value to roll it in the same terminal overlay as in CHAR//GEN (attack, then **D** for
  damage; death save with its growing penalty). **+ Opposition** puts the NPC into the quick & dirty combat with its
  best attack base. If the core rulebook was already loaded in CHAR//GEN, its data is used; otherwise the NPC tab
  asks for the PDF once and stores the parsed data for both tools.
- **Characters**: **→ Solo** in CHAR//GEN hands the current character over (stats, armor penalties, skills,
  weapons, HP, luck, humanity). The **Characters** tab shows it as a stat block with the same double-click rolls,
  tracks HP, luck and armor SP, and **+ Crew** adds it to the quick & dirty combat. Handing a character over again
  updates it and keeps the tracked HP.
- **Tables**: search and roll on every table found, with page numbers and links into chained tables.
- Log of every roll, session export/import as JSON, log as text.

### German translation of the word lists

With the German interface, solo mode shows translations next to the English original, e.g. "bestechen (Bribe)":

- **Verbs, nouns, adjectives, NPC moods and relationships** are looked up at runtime in the open dictionary
  [Wiktionary](https://en.wiktionary.org/) (content under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)),
  matching the part of speech. Participles such as *Chromed* or *Flickering* are built from the base form via the German
  Wiktionary. A short correction list catches cases where the first dictionary sense misses the street meaning.
- **Rule terms** (roles, Black ICE, fashion styles, fashionware, Night City slang) come from a fixed glossary using the
  names of the official German core rulebook. There is no fan translation list for Cyberpunk RED.
- Only the single words from the tables are sent to Wiktionary, once (about 20 requests); results are cached in
  `localStorage`. Turn it off under **System → Deutsche Übersetzung** (the menu item only appears in the German interface). **Eject PDF** clears this cache too.

## Character generator (`chargen.html`)

A third tool that rolls complete characters with the core rulebook's character creation rules. It is **German only**:
it reads the German edition of the core rulebook, and its interface is German. Switch tools with **CHAR | NETRUN | SOLO | TERMS**
at the top left, or with the tiles on the start screens.

**Pictures (optional):** a foldable *Bilder* section above the stats holds a profile picture and a corp or gang logo; the profile picture also shows in the play view. Each box opens a picker. When the
PDF is read, `cg-faces.js` cuts the faces out of the book: 56 spots picked by hand in the German core rulebook
(21 portraits such as the role portraits and the "faces" of the corporations, and 35 faces from illustrations). Only
page numbers and coordinates are in the code. For another edition it falls back to finding the square portraits by
their size. Only the small cut-outs are stored in the browser, never the PDF.
The 12 corporate logos (Arasaka … Zhirafa) are taken from the pictures embedded in the PDF at hand-picked spots, so no
page text comes along; a plain background is made transparent and the logo gets a white outline, so dark logos show
on the dark interface. The book has no gang logos. Your own picture works too: a profile picture is cropped to a square,
a logo keeps its shape and gets the same background removal and outline. If the rulebook was loaded before this feature, the picker can
read the PDF again for the faces only.

On first open the page asks for your own German core rulebook PDF. `cg-parser.js` rebuilds the following from the
PDF's text layer:

- the 10 roles with their tagline, role ability and ability description, and the Streetrat stat templates
  (10 rows per role),
- the Streetrat skill lists, weapons and armor, gear and fashion, and cyberware (including the humanity loss),
- the general lifepath (cultural origin with languages, personality, clothing, hair, affectations, motivations, family,
  childhood, crisis, friends, enemies with revenge, tragic love affairs, life goals),
- the role-based lifepaths, including either/or choices ("Mit Partner oder Alleine", "Land-, Luft- oder Seenomaden")
  and the tables that only apply to one of the options,
- which stat each skill uses, plus every skill's description,
- the names and descriptions of the three creation methods and of the ten stats,
- the difficulty values (Einfach 9 … Legendär 29) with their descriptions, and the critical success and critical
  failure rules,
- the rule numbers (stat points and limits, skill points and limits, the basic skills, starting money, fashion budget,
  extra cash) and the page numbers of the price lists.

Only these parsed tables and texts are stored in IndexedDB, not the PDF. **System → Grundregelwerk auswerfen** deletes
them again. The PDF's personalized footer is ignored by the parser. The page keeps only a fallback for the method names
and rule numbers, used if the text cannot be found in the PDF.

Features:
- A start screen offers four ways: **Komplett generieren** rolls a whole character at once, and **Straßenkind**,
  **Edgerunner** and **Komplettpaket** open a guided assistant.
- The assistant leads through role, lifepath, role lifepath, stats, skills, gear and identity. The steps are listed on
  the left, the choices sit in the middle as tiles, and the right column shows the book's description of whatever the
  pointer is over (role, stat, skill, table) and a live summary of the character.
  - Stats: **Straßenkind** picks or rolls a template row, **Edgerunner** picks or rolls a value per stat,
    **Komplettpaket** spends the stat points with + and −.
  - Skills: the template list, the role's skills (Edgerunner), or any skill of the book (Komplettpaket, basic skills at
    their minimum). (x2) skills cost double; open points are shown.
  - Gear: the template with its alternatives, or for Komplettpaket a shopping list with budget bars for money and fashion.
    Name and price come from the price lists in the book; the role template can be added as a starting point.
- The character sheet shows derived values (HP, Seriously Wounded threshold, Death Save, Humanity after cyberware,
  current EMP), skills with their stat and base value, and the native language at 4 from the cultural origin.
- The template gear is split into weapons and armor, gear, fashion and cyberware. Fashion is recognized by the clothing
  styles of the book's lifepath table.
- The lifepath is shown in tabs (origin, motivation, family, relationships, goals, role) as readable text. Each entry can
  be rerolled, or clicked to pick another row. Friends, enemies and love affairs roll their count (1d10 − 7) and can be
  added or removed by hand.
- Double-click a skill or a stat (on the sheet or in the assistant) to roll a check: stat + skill level + 1d10, or
  stat + 1d10 for a plain stat. A terminal overlay "decrypts" the roll, applies critical success (a second 1d10 is
  added) or critical failure (a second 1d10 is subtracted), and lights up every difficulty value the result beats.
  Space rolls again, Esc closes, a click skips the animation. With reduced motion turned on, the animation is skipped.
- The parser reads the book's price tables by their cell colors (red header, alternating tinted and white rows, row
  borders), so every row stays one item, and it joins each item with its description ("▶ Name ◀ Preis: …" blocks and
  "Name:" paragraphs) and its book pages. About 340 items: weapons, armor, ammunition, cyberware, gear, programs,
  drugs, vehicles and the fashion price matrix (style × garment).
- Double-click any item (sheet, play view, shopping list, picker) for a detail view: stats, description from the book,
  printed page numbers, and the options to edit it or put it on the shopping list.
- Gear bought in the assistant (Komplettpaket, or **Zusätzlich kaufen** with the extra cash for the other methods)
  goes into the play inventory. Search the catalog by name and category, or enter your own items. Programs, Black
  ICE and Cyberdeck hardware have their own **Programme** tab; the book templates' "Programm: " prefix is dropped
  from the name.
- Humanity loss is calculated from the cyberware tables (fixed value or the rolled dice, **W** rolls it), plus
  therapy and other changes in a ledger. A view shows Humanity, current EMP and every implant's loss.
- **Spiel** (play view): HP, luck, money, ammunition, inventory and checks. A search filters the checks. Penalties are
  parsed and applied to every roll: armor penalties per stat, the wound states from the book (Seriously Wounded −2,
  Mortally Wounded −4) and situational modifiers. After an attack roll, **Schaden würfeln** (D) rolls the damage.
  Reloading opens a dialog: choose the ammunition type from the book's list or type your own, and the source in the
  inventory.
- Equip (⏻) a Cyberdeck in the inventory and a **Cyberdeck** tab appears next to **Inventar**. It shows the deck's
  slots (5/7/9 from the book, +1 for the Cyberarm option, +1 hardware-only slot for a Bodyweight suit) and fills them
  with the programs, Black ICE (2 slots) and hardware the character owns: everything available comes from the
  inventory (buy it there, or add your own program, Black ICE or hardware). Each program shows
  ANG/VER/ITG (WAH/TEM for Black ICE) with an integrity counter; removing one puts it back into the inventory.
  The deck is also saved for NETRUN//GM and shows up there under **Load deck …**.
- Own lifepath answers, in the sheet and in the assistant: every question that can be rolled also offers **Eigene
  Antwort** (last entry of the list, the last tile in the assistant, **✎ Eigene** for choices). This includes every
  column of *Motivationen und Beziehungen* and every line of a friend, enemy or lover. Picking or rolling a book answer
  replaces it again. Friends, enemies and lovers also get a name and a notepad (rerolling the table keeps the named
  ones). The **Eigenes** tab holds free entries (topic and text). All of it is saved with the character, exported and
  locked with **Sperren**.
- The **Lebensweg** tab next to **Inventar** shows everything chosen in the creator, read-only: name, role and role
  ability, method, every lifepath table with its extra columns and page, the role's own tables and the notes.
- Double-click a program or Black ICE (inventory, deck, detail view) to see its card from the Netrunning Deck next to
  the book values, if the deck ZIP is remembered in NETRUN//GM (same browser). A click on the card enlarges it.
- Eurobucks sit at the top of the inventory: a click opens a dialog for amount and purpose, income or expense, and
  the list of bookings (each can be undone). Checks are a table (stat, level, modifiers, total); a click rolls.
- **Sperren** locks the character: the build and the inventory definitions cannot change, while HP, luck, money,
  ammunition, equipment and checks still work in the play view.
- After an update of the parser the page asks to load the PDF again once (the stored data has a version number).
- **→ Solo** hands the character over to SOLO//MODE (see there).
- **Alles würfeln**, **Neuer Charakter**, **Assistent** (edit the current character step by step), save several
  characters in the browser, export as text or JSON, import JSON, and print (all lifepath tabs, black on white).

## Terms (`terms.html`)

A searchable list of Cyberpunk RED terms in German and English: stats, skills, roles and role abilities, rules and
combat, weapons and armor, netrunning (Interface abilities, program stats, classes), the Netrunning Deck's programs,
Black ICE and Demons, and Night City vocabulary. The German names follow the German core rulebook, the English names
the English core rulebook and the deck's cards. Only names are listed, no rules text. The search ignores case and
accents (`ueberreden` finds *Überreden*), a click copies a term, `?q=` in the link fills the search, and you can add
your own terms (stored in this browser only).

## Card types and stats via OCR

The site contains no card stats. It only holds a list of the deck's card names with their type (Booster, Defender,
Attacker, Black ICE, Demon, floor card), so the type is known as soon as the ZIP is loaded. For cards that are not in
this list, the name is the file name and the type is read from the type line printed on the card. The stats come from
your card images, read with
[Tesseract.js](https://github.com/naptha/tesseract.js). This runs in the browser and takes a few seconds. Because the card layout
is fixed, only the number boxes are cropped and read in several passes. A value only counts once two passes agree.
With the original deck, all 30 cards are read without errors. The result is stored in the browser. To read them again, use
**System → Re-read card stats (OCR)**. On first use Tesseract.js downloads about 5 MB from jsDelivr once. Without internet
you can still enter values by hand.

## Mobile

Below 800 px width every tool uses the same layout: the toolbar folds into a burger menu (☰) at the top right, and the
columns are reached through a bar at the bottom: NETRUN *Cards · NET · Cyberdeck*, SOLO *Oracle · Tools · Log*,
CHAR//GEN (play view) *Charakter · Kampf · Inventar*. TERMS has one column and only the burger menu. The links
CHAR · NETRUN · SOLO · TERMS move into the burger menu as its first row. `mobile.js` does this for NETRUN, SOLO and
TERMS (in CHAR//GEN only the links); the desktop layout is unchanged.
On a phone the NETRUN Program Row is a two-column grid of cards, and CHAR//GEN shows installed programs as cards.

## Run locally

Any static server works. Solo mode and the character generator do not work over `file://`, because pdf.js is loaded as a module.

```bash
python3 -m http.server 8000
# → http://localhost:8000
```

## Host on GitHub Pages

1. Create a repository and push all `.html`, `.css` and `.js` files (including `solo-stats.js`, `cg-faces.js`, `net-ads.js`, `gm-kit.js`, `net-chat.js`, `net-images.js`, `net-wire.js`, `chat-view.js`, `chat.html`, `chat-phone.js`, `qr.js` and `check.css`), `lib/`, `.nojekyll` and `README.md`.
   The `.gitignore` keeps ZIP, PDF and PNG files out of the repo.
2. Under *Settings → Pages → Build and deployment* choose "Deploy from a branch", then `main` and `/ (root)`.
3. After about a minute the site is live at `https://<user>.github.io/<repo>/`.

There is no build step and no dependencies apart from `lib/jszip.min.js` (MIT) and pdf.js (`lib/pdf.min.mjs`, `lib/pdf.worker.min.mjs`, Apache-2.0), both bundled, Google Fonts and Tesseract.js (loaded from a CDN for OCR).

## License

This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General
Public License as published by the Free Software Foundation, version 3 of the License. See [LICENSE](LICENSE).

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
details.

In short: you may use, change and share it. Anyone who shares a changed version, or runs one online for others to use,
must publish its complete source code under the same license.

The libraries in `lib/` keep their own licenses, which are compatible with the AGPL: JSZip (MIT or GPLv3, see the header
of `lib/jszip.min.js`) and pdf.js (Apache 2.0, see `lib/LICENSE-pdfjs.txt`). The license covers this code only, not
Cyberpunk RED or the Netrunning Deck (see below).

## Legal

Cyberpunk RED and the Netrunning Deck are © R. Talsorian Games, Inc. Cyberpunk is a registered trademark of
CD Projekt Red S.A. This fan tool contains neither card images nor card text. It only holds the card names and
types. Stats are read at runtime from your own images. The upload screens link to the products on DriveThruRPG.
*Single Player Mode* is © R. Talsorian Games, Inc. Solo mode contains no tables or text from the book, only the game
mechanics in our own words. All tables are read at runtime from your own PDF.
Translations from [Wiktionary](https://en.wiktionary.org/) are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/);
they are fetched at runtime, not shipped.
The character generator contains no tables or text from the core rulebook either. Roles, templates, skills, gear and
lifepath tables, and the NPC stat blocks used in solo mode, are read at runtime from your own PDF; only the formulas for derived values (HP, Humanity) and the point
budgets are written into the code.
