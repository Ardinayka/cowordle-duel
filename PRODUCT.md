# Lexivanto — current product contract

<!-- impeccable:product-schema 1 -->

Maintained by bully. Public browser beta at https://lexivanto.com. English only. This document supersedes historical design notes; it describes the implemented release, not future promises.

## Platform

web

## Users

Adults who already play daily word puzzles. They play on a phone, in a few spare minutes, often outdoors or one-handed. Some come to play a specific friend; others want a ranked opponent or a quick practice game.

## Positioning

Lexivanto turns the daily five-letter word puzzle into a live, fair two-player match. Duel (simultaneous hidden guesses, revealed together), Race and Co-op can be played against friends; Duel also in rated Competitive or unrated Normal queues; Duel and Race against a bot. There are no ads and no paid advantages.

## Operating Context

A mobile browser is the main surface; desktop browsers are supported. Sessions are short and interrupted: an invitation can arrive mid-match, the phone can lose connection, and the player may switch apps. Phone apps are planned in REDESIGN-PLAN.md (installable web app, then a Google Play listing, then an App Store shell) but not built.

## Play

Home (the Play tab) offers four ways to play: Competitive (rated best-of-3 online Duel, sign-in required), Normal (online Duel, never rated, open to guests), Play a friend (pick a game first) and Solo (Regular, Custom, Speed run or Chain). Practice vs bot was removed in December 2026; Milo, the bot, now appears only in a Normal search when nobody is online. Bottom tabs: Play, Friends, Inbox, Ranks, Me. Guest names are editable; Google accounts can claim a unique username. Back returns to the previous setup step and confirms leaving an active match. Profile and Friends stay separate from game setup. No dropdowns, paid advantages or advertising. Normal says when it is quiet and, after 10 seconds, starts a labelled game against Milo (a bot) while the search continues, switching to the real match when one is found; Competitive never uses a bot. Competitive and Normal are separate queues and never pair with each other. Only Competitive Duels are rated (Elo); every match shows whether it is rated (COMPETITIVE · RATED, NORMAL · NOT RATED, FRIEND GAME · NOT RATED, PRACTICE · NOT RATED). Guests who leave the name empty get an automatic name. The phone or browser Back button follows the in-game Back, including the leave confirmation in a match.

- Duel: both players lock a guess; neither can see the other's pending word. Both guesses reveal together. Normal uses a 30-second reply clock starting only after the first valid lock. Private Duel defaults untimed, with an optional response timer.
- Race: separate boards, unlimited guesses, no timer. The first correct server-accepted guess wins. Attempt count does not rank players.
- Co-op: alternate guesses on one board with a friend. Not offered against the bot: taking turns with Milo added little. Friend games default untimed, with optional timer and six, ten or unlimited attempts.
- Solo: played alone, as often as the player likes, never rated and never in the friends' week. Regular is 5 letters and 6 guesses with a new word every game. Custom: choose 4, 5, 6 or 7 letters; tap cells on the six-row board to block them (a blocked cell shows the letter but not its clue; Diagonal, Random and Clear shortcuts); choose 3, 4, 5 or 6 guesses (6 by default). Twists, each a switch: Mixed-up clues (three neutral marks, a blue square with no tick, a yellow circle and a purple frame, stand for right place, wrong place and not in the word in a shuffled order that is never the usual one; the result says what each meant); One false clue per row (one unblocked clue in every guess is wrong, never on the solving row; after the game the board shows the truth and outlines the false ones); Hard mode (every clue shown must be used in the next guess; blocked clues are not required; not available with mixed-up or false clues); Keyboard hints (on by default; always off with mixed-up or false clues). The word comes from the server (`/api/solo/word`) so it is never a Daily word from yesterday, today or tomorrow, and not one of the player's last 40; guesses are checked on the device. A game in progress survives a reload in the same tab. Regular keeps a solved-in-a-row count on the device. The Custom setup is remembered on the device.
- Solo runs (December 2026), both 5 letters and 6 guesses per word, never rated: Speed run gives 3 minutes to solve as many words as possible; the clock starts with the first guess, a missed word shows the answer and moves on, and the result is the number of words solved. Chain has no clock: each answer becomes the first guess of the next word, and the chain ends with the first word missed. Each keeps a best score on the device (a score kept on the device can be edited, so it never feeds standings). A run in progress survives a reload in the same tab, and a Speed run's clock keeps running while the tab is closed. Words come ten at a time from `/api/solo/word` under the same Daily exclusion.
- Speed run for signed-in players (December 2026) is run by the server (`server/speed.js`, table `speed_runs`): the words stay on the server (the 2,006-word answer pool, never a Daily word from yesterday, today or tomorrow, no repeats in a run), every guess is checked there, and the 180-second clock is the server's, starting when the first guess arrives, with 2 seconds of grace for the network. A guess that arrives sooner than 0.6 seconds after the last is refused. One run at a time: starting a new run closes the old one with the score it had. Ranks shows "Speed run · friends this week": each friend's best run of the week (Monday to Sunday, Europe/Brussels), shown from two players, equal scores share a place, friends only. The result shows the player's best of the week and their place. Guests, and a run the server could not start, are played on the device as before and never count. What this does not stop: a word solver beside the player, or a script typing at human speed; that is why the list is friends-only and there is no public Speed run ranking. Chain stays on the device.
- Bots: Milo plays only as the Normal-queue filler (Medium level). Always untimed. Bots reply within a few seconds (Easy 5–9 s, Medium 3.5–6.5 s, Hard 2–4 s). Bots use public clues and their own guess vocabulary, not the secret answer pool. No promised win rate.

Solo word lists for 4, 6 and 7 letters (3,479 / 11,270 / 15,995 allowed guesses; 1,498 / 2,592 / 2,415 secret answers kept on the server) are built by `scripts/solo-words.mjs` from SCOWL-derived lists; the answer filter is automatic and the lists still need a read-through by a person before a wider launch. English has 6,508 allowed guesses, 500 curated secret answers for friend, Solo and bot games, 2,015 secret answers for online games (kept on the server, never sent to browsers) and 2,254 bot words. Existing licence notices remain published. Portuguese source data and legacy room support are archived; the public client does not offer Portuguese or join Portuguese rooms.

## Daily word

- One five-letter word a day, the same for everyone, solo, six guesses, never rated. Each player gets the new word at their own local midnight. Puzzle #1 was 16 November 2026. Words come from the 2,015-word online pool, never repeat until the pool is used up, and stay on the server until the player finishes.
- After finishing: today's anonymous spread of results, friends' results (signed in), and a spoiler-free share text ("Lexivanto #12 4/6" with square, circle and dark marks per letter, matching the clue shapes).
- Streak: days in a row with at least one finished game of any kind (Daily, Competitive, Normal, a friend game, Solo), with no limit (December 2026; before that only the Daily counted). Every 7th day earns a freeze (hold at most 2), used automatically for a missed day. Guests keep progress on the device; signing in moves it to the account.
- Signed-in players earn 10 XP for a solved daily word and 5 for a finished one. Levels come from XP (level 2 at 100 XP, each next level needs 50 more). Cosmetic only.
- Friends' week (signed-in players): 6 points for solving in 1 guess down to 1 for 6, 0 for unsolved or missed; Monday–Sunday by puzzle date; the best 5 of 7 days count; a place needs 3 counted days; equal totals share a place ("1=, 1=, 3"). A result counts only if its first guess arrived signed in while that puzzle date was today in Europe/Brussels (the league day) and it was finished the same day. Standings show once 2 people (you included) have played that week; with exactly two ranked players the result shows a score line ("You 17 · Rui 14") instead of a place. Shown on the Daily result ("+4 points · 2nd of 5 friends this week", today's friends ranked by guesses) and in Friends this week at the top of Ranks. Friends' results for today still appear only after you finish. Never mixed with Duel rating; no time tie-break; weeks reset on Monday (no manual reset).
- The Daily result offers Challenge a friend to a Duel (the usual Play a friend → Duel screen: invite link, direct challenge or take turns). Friend, online and turn-based rooms never use a Daily word from yesterday, today or tomorrow.
- A signed-in player's Daily is noted against the device, so signing out does not give that device a second attempt that day. Guests on a new device or private window still get a fresh casual attempt, which never counts for standings.
- Me shows level, daily stats (played, solved %, streak, best, freezes, spread) and the recent rating trend.

## First visit and reactions

- No forced game and no sign-in push: a first-time visitor lands on Play with a short welcome note ("To play a friend, choose Play a friend and send them the link. No account needed."). Their first game of any kind, including one joined from an invitation link, shows three short tips above the board. For guests, Play a friend leads with Create invitation link and hides the saved-friends parts that need an account. A practice game in progress survives a page reload in the same tab.
- Friend, online and bot matches offer six preset reactions drawn as the fox (Hello, Nice guess, Wow, Oops, Thanks, Good game). At most 2 in any 10 s (1 s apart) and 30 per match. A reaction plays as a big animated fox (96 to 144 px, about 2.4 s) that jumps out below the sender's avatar and acts the emotion: tears fill and roll for Oops, ears and eyes pop for Wow, a heart beats for Thanks. It may cover the top corners of the board for that time (owner, December 2026), never the typing row, the keyboard or the open tray, and taps pass through it. Wide screens also show the words beside the avatar. Reduced motion shows the final pose, still. Every reaction is announced to screen readers. The fitting answer is marked Reply in the tray, and the result screen offers Good game. Someone who sends 6 in a minute is hidden for the rest of that match. Mute reactions on the device. Milo answers in bot games. No free text.

## App and notifications

- Installable web app: manifest, icons, a service worker that serves an offline page and never caches game pages (players cannot get stuck on an old version). Me shows Install where the browser offers it, and Add to Home Screen instructions on iPhone.
- Notifications, opt-in in Me, with no message text sent through the push services: friend invitations while the game is closed (signed-in players), and a streak reminder at 19:00 local time, only for players with a daily streak who have not played that day (at most one a day). On iPhone they need the Home Screen app. A notification opens the inbox or the daily word.
- Google Play listing as a Trusted Web Activity is prepared (ANDROID.md); the owner creates the developer account and runs the 12-tester closed test.
- Support link to https://ko-fi.com/elbully: in the row of small links at the bottom of Me, in the footer of the guide pages (which keep their full link list), and as one quiet line at the bottom of the result sheet. Not in the home footer. A plain link; no pop-ups or reminders. Change it in `SUPPORT_URL` (`public/app.js`), `#me-support` (`public/index.html`) and the guide page footers.

## Launch animation

- Opening the app plays a short countdown on the tiles (3, 2, 1) and then five tiles flip into a word that changes each time (TODAY when a daily streak is waiting), then fades into Play. About 1.3 s, never longer than 2.5 s, skipped when a notification link opens a specific screen, still under reduced motion. No sound. It plays only when the app opens, not before each game.

## Turn-based friend games

- Play a friend → Duel or Co-op → Or take turns → pick an accepted friend. The game starts at once (no lobby) and appears in both players' **Your games** list on Play (your turn first). Both players must be signed in; the seat belongs to the account, so the game follows the player to any device. Guests keep the live link games.
- Duel: each player locks a guess whenever they like; guesses reveal when both are in. Co-op: players alternate. Race and Word Swap stay live only. Never rated.
- 3 days per move. An overdue Duel goes to the player who had locked; otherwise the game ends without a winner (Co-op unsolved). Rooms stay open 7 days after the last move; at most 20 active turn-based games per player.
- Notifications (the Friend games and invitations switch): a game started with you, your friend locked a guess, a new round opened, your Co-op turn, and the result if you were not there. Never while you made the move yourself.
- Back leaves the game open ("Leave this game for now?" → Back to Play); Resign is in the same dialog. Play again starts the next game straight away, also after a resignation.

## Competitive

- Format (December 2026, approved by the owner): best of 3 words, at most 4 rounds per word. 45 seconds per guess; once one player locks, the other has 20 seconds. If only one player locks in time they win the word; if neither does, nobody does. Nobody solving in 4 rounds means nobody wins that word; both solving in one round goes to the earlier lock. First to 2 words wins. Level going into word 3 (0–0 or 1–1) makes it sudden death: the same word on separate boards, 45 s per guess with no guess limit (a missed clock skips that guess), first correct guess wins. 1–0 going into word 3: a drawn word 3 gives the leader the match; if the trailer wins it (1–1), word 4 is sudden death. Assumption, to confirm with the owner: a player who misses 3 sudden-death clocks in a row loses; if both do at once the match ends with no winner. 3 seconds before word 1 and 4 seconds between words. No ready check and no rematch: the result offers Next match.
- Access: Google sign-in. A rule requiring 5 finished Normal games first is built but switched off while the player base is small (`UNLOCK_NORMAL_GAMES` in `server/ranking.js`).
- Matching: players within ±100 rating, widening by 100 every 15 s, anyone after 60 s; then the search offers Play Normal instead. Never a bot.
- Rating: Elo, start 1,000, floor 400. K 48 for the first 5 rated games (placements, shown as "Placement 2 of 5" with no number), then 32, 24 from 30 games, 16 at 1,400 or above. A settled player facing someone in placements risks half. The stakes (Win/Lose) are shown before word 1. Existing ratings were not recalculated.
- Tiers: Bronze (below 900), Silver 900, Gold 1,000, Platinum 1,100, Diamond 1,200, Master 1,300, with a 25-point buffer before demotion. Bands will be tuned from the real distribution.
- Fair play: at most 3 rated games per pair per day (further games are played but not rated, and say so). Leaving before the first guess makes the match void; leaving later is a loss. Either gives a strike: cooldowns of 5 minutes, 30 minutes, then 2 hours; strikes clear after 24 hours.
- Season 1 started with Phase 3 and runs about 3 months, with no reset. The leaderboard shows players with 5 or more rated games. Season rewards by best tier reached: Gold earns the season emote, Master the Master badge, handed out when the season ends (the best tier is recorded now; the reward items are not built yet).
- Not yet built: solver-speed and tab-switch flags, the Friends leaderboard scope, season rewards and the soft reset.

## Multiplayer and identity

Server-owned D1 room state, revision checks and match generations protect concurrent actions and rematches. Rooms expire after 24 hours. Both players acknowledge online lobbies within 45 seconds; queue leases last 20 seconds. Separate retirement records fence old searches. Only players who polled the queue within the last 6 s are offered as opponents, so a closed tab stops being matchable almost at once. One verified account cannot pair against itself or maintain duplicate live waiting searches. An older match does not lock the account out of a new-device search.

Private hosts can change mode/timer in the same waiting or finished room. Both players must ready again. Invitation links remain for guests. A link does not reserve the free seat. Accepted friends can receive direct challenges lasting five minutes. A challenge appears as a banner above every screen and dialog with a live countdown, a short chime and vibration (when the player has turned those on) and one-tap Accept or Decline; Accept joins the room in place and marks the player ready. In a match the banner shrinks to a strip above the current word and cannot accept until the match ends. Hiding the banner keeps the challenge in the inbox; Decline answers it. The Inbox tab (and the top of Friends) lists: live invitations, friend requests, invitations missed in the last 7 days (with Challenge back) and the status of invitations you sent (sent, seen, accepted, declined, no answer). Any friend can be invited whether online, in a game or offline; it waits in their inbox. The lobby shows the sender what happened to the invitation. Signed-in clients sync friends and presence in one request every 6 s on menus and every 20 s during a match, paused while the tab is hidden. Incoming friend requests also show a banner, are listed first in Friends, and are counted on the Friends button.

Sign-in is a sheet (Me → Sign in, or any Sign in button) with Google and email: the player enters an address, gets a 6-digit code (10 minutes, 5 tries, one code a minute per address, capped per network and per day) and is signed in; no password. Only a one-way hash of the address is stored. Inside in-app browsers (Instagram, Facebook, Messenger, TikTok, Android web views) Google is hidden with a note, because Google blocks sign-in there. Instagram and LinkedIn sign-in are not offered (Instagram's consumer login was withdrawn by Meta in December 2024). Either method gives a seven-day opaque account session, unique player tag, optional username, avatar and colour. Guests keep their preferences on the device. Signed-in appearance is saved when Done succeeds and appears to friends and future opponents. Accounts can show one tag under the name (currently Developer, gold), set by the operator from a fixed list in `public/friends.js` (`BADGES`), never free text; it shows in Me, Friends, search results and Ranks. Friends search uses an exact username/tag, never a bulk directory. Each signed-in player has a friend link (Friends → Share my friend link: lexivanto.com/?friend=LEX-…); opening it shows who it belongs to and asks before sending a request. Guests are asked to sign in and return to the same request; consent, blocking and the caps (100 friends, 10 pending sent) are unchanged. Requests require recipient consent. Accepted friends see recent availability.

Blocking is persistent, removes the friendship and outstanding invitations, and prevents future signed-in social contact, private joins and online matching between those accounts. It does not change the result of a current match. A guest/new account is a separate identity. Players can manage their blocks in Friends and report an opponent from the avatar card.

## Reliability and presentation

The word history scrolls independently of the current word and keyboard on normal-height phones. Duels (December 2026) show it inside one cream board card: each guess carries the player's mini avatar, a dashed line separates rounds, and the typing row sits at the card's foot; a locked player gets a Locked tag and your own locked row turns dashed. Tiles use a consistent grid before and after reveal. Very short or zoomed windows retain scrolling so controls remain reachable. Avatars are 12 flat tile faces (December 2026: the six earlier characters redrawn, plus Beanie, Headphones, Bow, Curls, Glasses and Sprout), small SVG files shown on the player's color; players keep the character they chose. The logo is a compact WebP file. Cache versioning applies only to matching asset versions. Light/dark themes, clue symbols and touch feedback remain; sound and vibration default off.

Room connection heartbeats write at most about once per 15 seconds per seat. After 35 seconds without a peer heartbeat the UI says reconnecting; after 90 seconds it says offline. This never extends deadlines or changes results. A player's own connection failure preserves the draft. Rate-limited polling pauses until retry time; cancellation/leaving has a separate server budget.

## Contact and scope

Help & feedback accepts bugs, ideas, player reports and privacy requests. Messages enter a private database queue, expire after 90 days, and are not automatically emailed. Operator review is manual; see OPERATIONS.md. Public privacy information describes actual storage and limitations. Full operator legal identity, trademark clearance, provider-region assurances and restore testing are not established by this release.

## Measurement

Aggregate daily counters and a one-way hash of the device code kept in the browser (kept 60 days; one visit per device per UTC day, also counted when an open tab is returned to on a new day) measure return rates and invitation use. Two-player finishes are counted once (by the host's browser). Owner and test devices are excluded by visiting /?stats=off (a first-party cookie; /?stats=on undoes it), which stops every counter for that device. No third-party analytics, names, accounts or IP addresses. Queries are in OPERATIONS.md.

## Evidence on Hand

Real assets: the word lists and their licence notices, the avatar SVG files and the logo files, the redesign Figma file (https://www.figma.com/design/KeY08mZ8AcKEfxFJAHAido) and REDESIGN-PLAN.md (critique and roadmap). Usage figures exist only as the aggregate counters described in Measurement. There are no testimonials, reviews, press, player counts or win-rate claims; do not invent them.

## Product Principles

1. Fair first: every match says whether it is rated, and nothing can be bought that helps a player win.
2. The board and keyboard come first during play; nothing may cover or crowd them.
3. An invitation is never silently lost: it is visible wherever the player is, and missed ones stay in the inbox.
4. Expect interruptions: a guess typed offline is kept and sent on reconnect, and online matches resume after a reload.
5. Describe only what is built and measured; promises belong in the roadmap, not the product.

## Accessibility & Inclusion

WCAG 2.2 AA throughout; tile and key letters meet AAA contrast (7:1). Clues carry a mark (tick, two-way arrow, cross) so they do not depend on colour. New controls are at least 48×48 CSS px (keyboard keys at least 44 px tall). One light theme for now (direction C, December 2026; dark mode returns later), 200% text size and reduced motion are supported. AGENTS.md lists the release checks.
