---
name: Lexivanto
description: A friendly, fair word game for the phone (direction C, December 2026).
colors:
  mint-bg: "#52d9a2"
  mint-deep: "#43cc94"
  cream: "#fff6e3"
  paper: "#fffdf7"
  well: "#ede1c6"
  ink: "#1b1436"
  muted: "#3f3858"
  tomato: "#ff5436"
  pink: "#ff9fc0"
  violet: "#a78bff"
  exact: "#2440d8"
  on-exact: "#ffffff"
  present: "#ffc51c"
  on-present: "#1b1436"
  absent: "#d8cfbd"
  absent-stripe: "#cbc1ac"
  on-absent: "#332c4f"
  key-absent: "#3a3358"
  on-key-absent: "#d6d1e8"
  blocked: "#c2186b"
  danger: "#9b1c14"
  success: "#075438"
typography:
  display:
    fontFamily: "Dela Gothic One, system-ui, sans-serif"
    fontWeight: 400
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  tile:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontWeight: 800
    lineHeight: 1
rounded:
  tile: "5px"
  control: "10px"
  panel: "16px"
  sheet: "22px"
shadows:
  small: "3px 3px 0 ink"
  panel: "4px 4px 0 ink"
  hero: "6px 6px 0 ink"
borders:
  width: "2.5px"
  color: "{colors.ink}"
---

# Design System: Lexivanto

Implementation: `public/lexi.css` (one token-based stylesheet for the game and guide pages, plus `public/guides.css`) and `public/fonts.css` (self-hosted Dela Gothic One 400 and Atkinson Hyperlegible Next 400/700/800, SIL OFL; licenses in `public/font-license.html`). Reference mockups (approved by the owner, December 2026): direction C "Pop", home in the round-1 layout recoloured mint. Sections from "Layout" down keep the history of how each screen works; where they mention old colours, fonts, the flame or the dark theme, the rules in this top part win.

## Overview

**Creative North Star: "Tiles on the table."** A bright, playful board game you could hold: cream cards with ink edges and hard offset shadows on a mint table, a few cards slightly turned, chunky display type. The board and keyboard stay the stars during play; the fun lives in Play, the streak and the results.

- **One light theme** for now (dark mode returns later as its own piece of work). `applyTheme` always sets `data-theme="light"`.
- **Hard shadows, no blur:** small 3 px, panels 4 px, hero cards 5–6 px, always ink. Buttons press down 2 px onto a 1 px shadow.
- **Ink edges:** 2.5 px (`--bw`) on cards, controls, typed tiles and tags.
- **Slight turns** (−2° to +4°) only on decorative things: the Daily hero, its board preview, tags, the streak pile and the current tab. Never on the game board, its tiles or text inputs.

## Colors

- **Table:** mint background (`--bg`), cream cards (`--surface`), paper for typed tiles and inputs (`--raised`), well for empty tiles (`--sunken`).
- **Ink:** text, edges, shadows, the keyboard tray and the tab bar.
- **Ways to play:** Competitive tomato, Normal pink (never dark), Play a friend cream with a violet badge, Solo violet. Fills behind ink text are allowed because each passes AA with ink (tomato 5.5:1, violet 6.5:1, pink 9.1:1).
- **Primary action:** tomato with ink text (5.5:1) in the display font. Tomato is never a clue colour.
- **Blocked cells** (Custom) stay magenta, used for nothing else.

### Named Rules
**The Seven-to-One Rule.** Tile and key letters are at least 7:1 against their fill: white on cobalt 7.5:1, ink on sun 11:1, `#332c4f` on the striped stone 7.3:1 (worst stripe), `#d6d1e8` on the dark absent key 7.9:1. Body text at least 4.5:1.

**No kind colour as text.** Way-to-play colours are fills or small squares, never text colour (pink or cream text would vanish on their own soft fills).

## Typography

- **Display:** Dela Gothic One 400 for titles, the wordmark, way-card titles, primary buttons and big numbers. Use its own digit spacing (no `tabular-nums`, which opens a gap inside "11"); only ticking clocks keep fixed-width digits.
- **Body and tiles:** Atkinson Hyperlegible Next 400/700/800. Tile and key letters are 800.
- Sizes are rem, so they follow the reader's text size. The Spelling Rule and the Few Words Rule below still apply.

## Clues (tile language)

- **Right place:** cobalt with a white tick in the corner, ink edge and hard shadow.
- **Wrong place:** sun yellow with a two-way arrow (↔ drawn as SVG), ink edge and hard shadow.
- **Not in the word:** striped stone with a cross, flat (no edge, no shadow).
- **Typed letter:** paper tile with an ink edge and a 3 px shadow. **Empty:** flat well.
- Keys carry the same colours and marks on a cream key with a bottom lip; not-in-the-word keys go dark. Enter is tomato.
- Mixed-up clues (Custom) stay neutral: a plain cobalt square, a yellow disc, a violet frame; no marks.

## Elevation & Depth

Flat colour plus hard ink shadows. Dialogs and sheets sit on an ink scrim at 55%. The six-row board sits in a cream tray with a 6 px shadow; the keyboard sits in an ink tray.

## Shapes

Tiles 5 px, controls 10 px, panels 16 px, sheets 22 px. Tags are small ink rectangles with cream uppercase text, turned slightly.

## Key screens (direction C)

- **Play:** today's Daily word is the hero card (date tag, title, status, six progress pips, the player's real board, a #N badge and a tomato Play / Keep going / See result / Sign in button hanging off the bottom edge). Below it a bento: Competitive (tall, tomato, VS tiles, RATED tag), Normal (pink, "Not rated" and the live state), Play a friend (cream, violet link badge, "Send a link"), Solo (wide, violet). Short phones (760 px tall or less, under 600 px wide) use the "mix": smaller board preview without pips, Competitive becomes a wide strip, Normal and Play a friend side by side. Play never scrolls on a phone: the Daily card fills the height the boxes leave and its board preview scales with it; on the shortest screens (about 180 px left for the card) the date tag hides and the title is one line, and below 580 px of screen height the Solo description hides. There is no footer; Guides, About, Privacy and Help are links on Me. With friend games waiting, the first screen stays the same and the Your games list starts just below it, so only the list needs a scroll. With very large text the boxes stack in one column and the board moves under the title.
- **Play on a PC (December 2026, owner approved):** when the window is at least 1024 px wide and 540 px tall (`64em` by `33.75em`), the Daily card sits on the left and the four boxes on the right (Competitive on top, Normal and Play a friend side by side, Solo below), so Play fits one screen without scrolling. Your games, when there are any, sits under both. Narrower or shorter windows, tablets in portrait and very large text keep the stacked layout. Boxes lift slightly on hover only for a mouse and only without reduced motion.
- **Top bar:** "Lexivanto" wordmark in the display font (turned −2°; the mascot will replace the plain wordmark after the owner's sketch) and the streak as a small pile of tiles with the day count.
- **Tab bar:** ink bar; the current tab is a cream card lifted and turned −3° with a tomato shadow.
- **Game:** ink match tag (a coloured square per kind) in the top bar, the board tray and the ink keyboard tray.
- **Streak screen:** a tomato sheet with a pile of tiles showing the count, "11-day streak", this week (Monday to Sunday) as letter tiles (played: paper tile with shadow; freeze: dashed with a snowflake; missed: dashed; today: ringed), and a violet button.

## Layout (history; colours and fonts above win)

- Phone: compact top bar (logo with the Lexivanto wordmark, Back, in-match exit, 56 px) and a bottom tab bar: Play, Friends, Inbox, Ranks, Me (64 px plus the safe area). From 768 px the tab bar becomes a left rail. The tab bar is hidden during a match.
- Top bar right side: the streak chip (flame and day count, 48 px, opens the streak screen) on top-level screens when the player has a streak. Inside a flow, Back takes its place. With very large text on a narrow phone, the wordmark gives way to Back; the logo stays.
- Play heading: guests see "Word games for two"; signed-in players see "Hi, <name>". No explainer line under either.
- Column: Play and the tab screens (Friends, Inbox, Ranks, Me) share one centred column (568 px of content) beside the rail, so content does not shift between tabs Ranks is the one exception from 1024 px: two columns (rank card, season and standings on the left, This week on the right, up to 1040 px).
- Inbox (December 2026): lists For you, Messages and Sent, each with a display-font heading and a count pill; empty lists are left out. The Inbox panel itself has no border or shadow (the rows are the panels); the empty state is one card ("Nothing waiting" + Invite a friend). A new message row is pink-tinted with a 3 px border until you leave. Quick messages open a sheet of six full-width 48 px phrase buttons plus Cancel.
- Ranks (December 2026): the rank card is the only panel with the big shadow; its tint comes from the tier colour. Tier colours (Bronze, Silver, a pale Gold kept apart from the clue yellow, Platinum, Diamond, Master violet) are labels only: every chip also says its name. The tier ladder is 2, 3 or 6 columns by the space it has (container query in em, so 200% text gets 2). "You" and "Best" pills sit inside the chip, never over its name. Friends/Everyone and Daily/Speed run are tab switches (arrow keys move between them; 48 px tabs that wrap rather than overflow). Your own row is tomato-tinted with a 3 px border in every list.
- Large text: in the game area, lobby and play area only the board and the lobby list shrink (both scroll); text lines and buttons keep their full height. At 200% text on a 320 × 568 phone the page may scroll a little rather than overlap.
- Friends, Inbox, Ranks and Me are screens beside the tab bar (non-modal dialogs managed by `public/nav.js`); confirmations and results stay modal, as bottom sheets on phones.
- Friend loop (November 2026): Friends has Share my friend link under the player tag (the phone share sheet, or copy). Opening a friend link shows an Add a friend sheet ("Add rui as a friend?" with Send friend request / Not now; guests get Sign in and return to it). The Daily result shows one bold line ("+4 points · 2nd of 5 friends this week", or "You 17 · Rui 14" for two players), today's friends ranked by guesses (1=, 1=, 3), then two full-width buttons: Challenge a friend to a Duel and Friends this week. Ranks opens with Friends this week (position, name, points and days; fewer than 3 days shows Taking part) above the Competitive leaderboard.
- Sign-in (November 2026): every Sign in button opens one sheet: Continue with Google, a thin "or" divider, then Email → Email me a code → 6-digit code (large, spaced digits, one-time-code autofill) with Send a new code and Use another email. In in-app browsers the Google button is replaced by a note. Player tags are small gold uppercase pills (Developer), under the name in Me and beside it in Friends, search and Ranks; gold because red means danger here.
- Solo (December 2026): the fourth card on Play. Solo screen: four cards, Regular, Custom, Speed run and Chain, with one quiet line of bests underneath once the player has any. Custom screen, top to bottom: Letters chips (4 5 6 7), the heading "Tap any cell to block it" with one hint line (each row is one guess; tap again to unblock), the cell picker (six rows of 48 px cells, 4 px gaps; a blocked cell is a solid magenta square with a lock (`--blocked`; before 9 December 2026 it was dashed and hatched)), a count ("6 of 42 cells blocked"), "Or use a shortcut" with Clear / Diagonal / Random chips, a Twists heading with four switches (Mixed-up clues, One false clue per row, Hard mode, Keyboard hints; the last two are disabled with a one-line reason when a clue twist is on), Play. A Guesses row of chips (3 4 5 6) sits under Letters. In a mixed-up game the three marks are deliberately neutral: the blue square loses its tick and the third mark is a purple frame instead of the dim "absent" tile, so no mark suggests a meaning. False clues are outlined with a dashed red line once the game is over. The game uses the six-row grid board (as the Daily) sized to the word length; the top-bar chip says SOLO or CUSTOM. Blocked tiles are solid magenta with a small lock in the corner (a centred lock while empty) and the letter in full contrast; the fill stays while a letter is typed. Magenta is used for nothing else: it is not a clue colour and not the error red. In a Custom game one quiet line above the keyboard says what is different; in a mixed-up game the desktop legend is hidden and screen readers hear the mark's name (tick, circle, plain tile), not a meaning. Result: Play again, Home, Review board, plus Change setup for Custom. Speed run and Chain (December 2026) use the same board and keyboard. The top-bar chip says SPEED RUN or CHAIN; the line above the board counts SOLVED n or CHAIN n; a Speed run shows its clock there too, which turns to the urgent colour under 10 seconds. Between words one short line says "Solved! Next word…" or names the missed word. Results read "Time! 3 words solved", "Chain of 4" or "Chain broken", with the last word and the best. With large text on a narrow phone the Back button becomes its arrow during play so the chip never pushes it off the bar. A signed-in Speed run looks the same; its result line reads "Last word: FOLLY. Best this week: you 1 · rui 3." (or "… 4 · 2nd of 5 friends."), with one Friends this week button when a friend has a run. Ranks gains a "Speed run · friends this week" list under the Daily one, in the same row style ("3 words · 2 runs"); it is hidden until someone in the group has a run this week. A guest's Speed run result ends with "Sign in to appear in your friends’ week."
- Shared Solo and online matches (December 2026): above the four Solo cards, one row of two 48 px buttons, "Challenge a friend" and "Have a code?" (side by side; stacked on a 320 px phone or with large text). Challenge a friend is a one-time action, not a setting: the heading becomes "Pick a game to send" and the button reads Cancel until a game starts or the player leaves. Have a code? shows one code field and a Play this game button under the row, with the error line below it. A screen always opens scrolled to its top. Mode card titles shrink (never break) when large text would push them past the card on a narrow phone. Shared results use 🟦🟡⬛ and end with the link. During a live online match the top-bar Back is a flag and "Give up"; when the bar is too narrow (large text on a 320 px phone) only the flag shows and the accessible name stays "Give up this match". The "Online · Connected" line is hidden while the connection is fine and appears only when there is a problem. Online match tiles may grow to 50 px from 720 px of screen height and 56 px from 820 px.
- Search screen (December 2026): Cancel search and Invite a friend share one row (stacked only with very large text), and the search circle scales with screen height (72 to 176 px) so both stay visible without scrolling on short phones.
- Friends list (December 2026): an accepted friend is one tappable row (portrait, name, presence, chevron; at least 64 px tall). Tapping it opens a bottom card with the friend's name and presence and full-width buttons: Challenge (primary, uses the chosen Challenge mode), Message, Remove friend, Block player, Close. Remove friend and Block player ask first inside the same card ("Remove rui?" / "Block rui?", one line of consequence, the action and Go back). Pending requests keep their one inline action (Accept, Decline or Cancel request).
- Duel board (December 2026, option A): history and typing row share one cream card (3px ink border, hard shadow); rows carry 26px mini avatars, rounds end in a dashed divider, tiles cap at 42px and match the typing row. Board tiles are not controls.
- The old Practice vs bot picker (Duel and Race) is no longer reachable from Play. Co-op and Word Swap need a second person.
- Play home: the Daily word card (group Today, amber accent) above four ways to play in two groups (Online: Competitive, Normal; Private: Play a friend, Practice vs bot). Each card names whether it is rated.
- Daily word uses the match layout without an opponent: chip DAILY WORD #N, GUESS N OF 6, and a result sheet with the spread of results and a Share result button.
- First-visit welcome note on Play and tips in the first game sit in the flow (never over the board) with a Got it button. Guests see Create invitation link first on Play a friend; sign-in features stay out of their way. Reactions replace the sender's status line for a few seconds; the reaction button takes the place of "vs" and opens a row of chips that pushes the board down while open.
- In a game the top bar shows the match label on the left at the same 48 px height as Back (the logo button is hidden). Error messages ("Not in the word list") appear in the status line under the keyboard (on short landscape screens, over the guess counter), so the board and keyboard never move.
- Match header (November 2026, one line): the game type is a short chip in the top bar (PRACTICE, FRIEND, NORMAL, RATED, DAILY #N; the full wording is read by screen readers and shown on the intro and result). Below it one 48 px row: your avatar and "You", the round in the middle ("ROUND 2", "WORD 2 OF 3 · 1–0", "GUESS 3 OF 6") with the clock under it only when the game is timed, the reaction button, then the opponent's name and avatar. Status is a badge on each avatar: a tick on green (locked, solved, ready), a ring with a dot (choosing, playing), a hollow grey ring (waiting, offline); the words stay for screen readers. The status sentence ("Waiting for Milo.") sits in one quiet line just above the typing row. On narrow screens or very large text the names drop out (the opponent's avatar button keeps their name) and Back becomes an arrow with the same accessible name. Below the header: scrolling history, draft row and keyboard. The status line gives the stakes ("Win +14 · Lose −18") before word 1 and the previous word's answer between words. The keyboard stays fully on screen. Height breakpoints at 700, 600 and 450 px tighten the match screen.
- Width breakpoints: 360 and 599 px (compact phone), 768 px (left rail), 1100 px (wide desktop).
- Spacing steps of 8, 12, 16, 20 and 24 px.
- Tap targets: 48 px for new controls; keyboard keys at least 44 px tall.
- Launch animation, like the start of a game: on opening the app, the middle of five empty tiles flips through 3, 2, 1 (220 ms each, on the amber present disc), then the five tiles flip one after another (60 ms apart, 360 ms) into a solved word with exact ticks and the layer fades into Play (240 ms). The word changes each launch from a friendly list (HELLO, CHARM, MERRY, …); TODAY when a daily streak is waiting. About 1.3 s, never more than 2.5 s; links from notifications skip it; reduced motion shows the final word, still. App opening only, not at the start of each game.
- Turn-based games: a Your games list at the top of Play (rows: vs name, game type, a state chip; Your turn chips in the friend green), and an Or take turns section under Create invitation link for signed-in players. The game screen shows FRIEND GAME · TAKE TURNS and the move time left instead of a clock.
- Site icon (December 2026): browser tabs and search results use `favicon-fox.png` (96 px) and `favicon.ico` (48 px), the fox head on mint; iPhone home screens use `apple-touch-icon-fox.png`. These names stay fixed (no version number) because Google asks for a stable icon address; to change the art, draw it under a new name with `scripts/brand-assets.cjs`.
- Avatars (December 2026): flat tile faces in the fox's style (`public/avatar-<id>.svg`, original art drawn for Lexivanto), shown as rounded squares on the player's color, never circles (a circle cuts the hats and the hard shadow). The picker is four across, pictures only with accessible names; the chosen one gets a dark tile and a check mark. Me order: avatar and name (with tier and rating once rated), username, player tag, Stats, Notifications (two switches), Sound & theme, then one row of small links: How to play, Help, Privacy, Support. The app icon (December 2026) is the fox with a cream L tile in front, on mint, with a maskable version for Android; the top bar, browser tab and guide pages show the fox head alone, because the tile is unreadable below about 40 px. All logo files are drawn by `scripts/brand-assets.cjs`. The offline page is self-contained and follows the system theme.

## Do's and Don'ts

### Do:
- **Do** keep motion short and stateful (150–420 ms, exponential ease-out): tile flip on reveal (90 ms stagger), invalid-word shake, invitation banner slide, result medal spring on a win, urgent-timer pulse, search radar.
- **Do** remove all of that motion under `prefers-reduced-motion`.
- **Do** check every visual change at 320, 390, 768 and 1366 px, at 683×384 (200% desktop zoom) and at 200% text, in the light theme (see AGENTS.md).

### Don't:
- **Don't** use a clue colour as a button fill (the primary is tomato, which is never a clue).
- **Don't** convey a clue by colour alone.
- **Don't** put anything over the board or keyboard during play.
- **Don't** use Unicode glyphs as icons.

## Validation (Phase 2)

119 automated tests. Browser evidence at 320, 390, 768, 1366 and 683×384, both themes, guest and mocked signed-in, plus 200% text: no horizontal overflow, no overlapping controls, no clipped titles or badges, keyboard on screen. Physical iOS/Android devices and real signed-in accounts were not available in the review session.

- Daily result (December 2026): a Monday-to-Sunday row of small tiles sits above the guess graph. A solved day shows its number of guesses, an unsolved day X, a missed day a dashed outline, later days are faded and today is ringed. Each tile has a spoken label ("Wednesday: not solved"). The guess graph, friends today, Challenge a friend and Friends this week stay as before; Home and Review board sit side by side while they fit. The shared text adds "This week: 3 X · 4 2". On screens 760px tall or less the result's medal circle is hidden. The Daily result shows no medal at any size (approved by the owner, December 2026) so it fits a phone without scrolling. The row of days is the last 7 days (today on the right), not Monday to Sunday; the shared text says "Last 7 days: 3 X · 4 2".
- Streak screen (December 2026, approved by the owner): a flame with a check tile, "11-day streak" and this week (Monday to Sunday) as ticks, later days faded (played: solid check; covered by a freeze: snowflake outline; missed: dashed; today ringed), each with a spoken label. It opens once a day on top of the result of the first finished game of any kind, and from the streak chip (with Play today's word when the Daily is still open). One button and a 48 px close; no explaining text. The flame grows in and flickers; both stop with reduced motion.

- Keyboard (December 2026): a key that carries a clue colour keeps it while pressed or hovered; pressing dims it slightly instead. On touch screens a tapped key keeps no leftover hover colour. Before this a blue key turned grey under the finger and looked like a clue changing.
- **Pop-ups (December 2026, owner):** a tap or click outside any pop-up does what Escape does — it closes the pop-up, or on the result screen shows the board. A press that starts inside and ends outside does not close it. Friends, Ranks and Me are screens, not pop-ups, and are not affected.
- **Sharing (December 2026, owner):** every share button opens the phone's share sheet when there is one and otherwise copies the link; if the share sheet refuses, it copies. The friend-game invite button reads "Send invite link" with a share sheet and "Copy invite link" without. Shared links carry their own chat preview: a game invite reads "Join my game on Lexivanto", a friend link "Add me on Lexivanto", a Solo challenge "Can you solve my Lexivanto puzzle?".
- **Friend link opened by a guest:** the sheet is titled "Your friend invited you" with Play now first and "Sign in to add friend" second. The request waits and is offered again after sign-in.
- **First-visit banner:** not shown on short phones (under about 656 px tall), where it squeezed the Daily card. Help's licence links have a 48 px tap area.

