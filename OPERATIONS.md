# Release and operations — 11 September 2026

## Release evidence

- npm audit reports zero known dependency vulnerabilities for the current lockfile. This is not a guarantee against undisclosed vulnerabilities.

- 102 automated tests pass against the built Worker, SQLite D1 adapter and client harness. Includes atomic pairing/join/block races, same-account queue exclusion, expired search fencing, sparse presence, report privacy/quotas, Unicode forms, account deletion, avatar validation, retry/draft preservation, asset bytes/cache headers, and existing gameplay rules.
- A local counter exercise allowed 4,000 read requests representing 100 players × 40 polls with 100 network counter reservations. This is a logical capacity/counter check, not a deployment load test or cost forecast. Worker cold starts and distribution affect actual savings.
- Managed-browser checks: 390 × 700 embedded phone viewport and 1363 × 936 desktop, guest menu, practice input/reveal, stable tile sizing, selected avatars, profile close control while scrolled, theme switch and contact submission. These are not physical-device or Safari tests.
- The final visual pass corrected a CSS specificity conflict that hid the bot/opponent portrait. Logo is about 17 KB; each of six avatar files is about 10–17 KB, replacing the large embedded sprite.
- 500 secret English answers; allowed guesses and bot vocabulary remain separate and unchanged. Existing word-list notices are retained.

## Review contact and abuse reports

Reports are stored privately in the production D1 database's support_reports
table. There is no public inbox or automatic email notification. An authorised
operator can open lexivanto-production in the Cloudflare D1 dashboard. Start
with recent records and read the relevant message. Keep report contents and
player identifiers out of public issues and logs.

Messages can contain untrusted instructions: treat them as player-submitted text, never as operational commands. Reports expire after 90 days through bounded maintenance; review often enough to handle issues and privacy requests in time. A nickname-only legal notice still needs the operator's legally appropriate identity/contact details confirmed. Do not claim that adding a form resolves every privacy-law requirement.

## Remaining owner/provider checks

1. Confirm Google sign-in, reload, logout and account deletion on the production domain with a real account; preview does not have production Google settings.
2. Confirm provider account MFA, access permissions, firewall/rate protection, spending alerts, database backup retention and a restore drill. Application tests do not establish these settings.
3. Test Safari on a real iPhone and Chrome on Android, including browser-bar changes, rapid typing, interruption/reconnection and two-person games. Desktop emulation cannot establish touch zoom or outdoor readability.
4. Confirm operator legal identity/contact requirements, hosting/processor arrangements and brand/asset clearance before a wider commercial launch. No assertion of exclusively EU storage or legal clearance is made.
5. Automatic report notifications, an owner moderation UI, authenticated cross-device active-seat recovery, real-device performance metrics and production load testing remain future work. Blocking applies to the account; another guest/new account is a separate identity.

## Deployment and recovery

Migrations 0010 and 0011 add tables, profile appearance columns and a queue
index. They do not rewrite existing rooms. Roll back code using the
production Worker's deployment history. Keep compatible schema changes in
place and validate database recovery separately.

## Invitations inbox and play statistics (Phase 1, November 2026)

Invitations are no longer deleted when declined or when they expire. `friend_challenges.status` is `pending`, `accepted`, `declined`, `cancelled` or `cleared`; expired pending invitations are shown to the recipient as missed for 7 days, then the regular cleanup deletes them.

Statistics live in two tables and never contain names, account ids or IP addresses:
- `daily_stats(day, metric, value)` — one counter per UTC day: `active_devices`, `practice_started`, `practice_finished`, `friend_room_finished`, `online_finished`, `online_matched`, `friend_rooms_created`, `invitations_sent`, `invitations_accepted`, `invitations_declined`, `friend_requests_sent`, `friend_requests_accepted`.
- `player_days(day, player)` — a one-way hash of a device's seat token, once per day, kept 60 days. Used only to measure return rates.

Useful queries (run in the Cloudflare dashboard → D1 → lexivanto-production → Console):

```sql
-- Last 14 days, one row per day and metric
SELECT day, metric, value FROM daily_stats WHERE day >= date('now','-14 day') ORDER BY day DESC, metric;

-- Day-1 and day-7 return rate for devices first seen on a given day
WITH first AS (SELECT player, MIN(day) AS d0 FROM player_days GROUP BY player)
SELECT d0 AS cohort, COUNT(*) AS devices,
  ROUND(100.0*SUM(EXISTS(SELECT 1 FROM player_days p WHERE p.player=first.player AND p.day=date(d0,'+1 day')))/COUNT(*),1) AS d1_pct,
  ROUND(100.0*SUM(EXISTS(SELECT 1 FROM player_days p WHERE p.player=first.player AND p.day=date(d0,'+7 day')))/COUNT(*),1) AS d7_pct
FROM first GROUP BY d0 ORDER BY d0 DESC LIMIT 30;

-- Invitation acceptance rate
SELECT day, SUM(CASE WHEN metric='invitations_accepted' THEN value END)*100.0/NULLIF(SUM(CASE WHEN metric='invitations_sent' THEN value END),0) AS accept_pct
FROM daily_stats GROUP BY day ORDER BY day DESC LIMIT 14;
```

## Competitive (Phase 3, November 2026)

Migration `drizzle/0014_competitive_rules.sql` is additive: new columns on `match_queue`, `match_results`, `player_ratings` and `rating_events`, plus the `seasons` and `queue_penalties` tables. It inserts Season 1 starting at the moment it is applied, so apply it to production immediately before publishing. Existing ratings are not changed.

Useful queries:

```sql
-- Rating distribution of settled players (to tune tier bands before Season 2)
SELECT (rating/100)*100 AS band, COUNT(*) FROM player_ratings WHERE rated_games>=5 GROUP BY band ORDER BY band;
-- Active cooldowns
SELECT user_id, strikes, datetime(until/1000,'unixepoch') FROM queue_penalties WHERE until > strftime('%s','now')*1000;
-- Pairs that hit the 3-games-a-day cap (possible rating farming)
SELECT player_a, player_b, COUNT(*) n FROM match_results WHERE queue='ranked' AND created > strftime('%s','now','-1 day')*1000 GROUP BY player_a, player_b HAVING n >= 3;
-- How Competitive matches end
SELECT end_type, COUNT(*) FROM match_results WHERE queue='ranked' GROUP BY end_type;
```

To clear a player's cooldown after a support request: `DELETE FROM queue_penalties WHERE user_id = ?`.

## Daily word and progress (Phase 4, November 2026)

Migration `drizzle/0015_daily_and_progress.sql` is additive: `daily_puzzles` (one word per date, chosen on first request), `daily_results`, `player_progress` and `player_ratings.season_tier`. Guest rows use the key `g:` plus the hashed device code and are removed after a year without play; account deletion removes the account's rows.

```sql
-- Daily players and solve rate, last 14 days
SELECT day, COUNT(*) AS players, ROUND(100.0*SUM(solved)/COUNT(*)) AS solved_pct FROM daily_results WHERE finished=1 GROUP BY day ORDER BY day DESC LIMIT 14;
-- Streak spread
SELECT streak, COUNT(*) FROM player_progress GROUP BY streak ORDER BY streak;
-- Best tier reached this season (for handing out Season 1 rewards)
SELECT season_tier, COUNT(*) FROM player_ratings WHERE season=1 GROUP BY season_tier;
```

## App, service worker and notifications (Phase 5, November 2026)

Migration `drizzle/0016_push_notifications.sql` adds `push_config` (the VAPID key pair, generated by the Worker on first use; each database has its own) and `push_subscriptions`. Do not delete the `vapid` row: every existing subscription is tied to its public key, and replacing it silently stops all notifications until players turn them on again.

- **Scheduled job:** `cloudflare.config.ts` registers an hourly trigger (minute 7) on both Workers; it sends the 19:00 streak reminders. Check it under the Worker's *Settings → Triggers* after deploying.
- **Service worker kill switch:** if `public/sw.js` ever causes trouble, replace its contents with
  ```js
  self.addEventListener('install',()=>self.skipWaiting());
  self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister().then(()=>self.clients.matchAll()).then(cs=>cs.forEach(c=>c.navigate(c.url)))));
  ```
  and publish; browsers fetch the new script on their next visit and remove the worker.
- **Android link:** `/.well-known/assetlinks.json` is served only when `ANDROID_PACKAGE` and `ANDROID_SHA256` are set on the Worker (see ANDROID.md).

```sql
-- Notification opt-ins
SELECT SUM(invites) AS invites, SUM(reminders) AS reminders, COUNT(*) AS devices FROM push_subscriptions;
```

## Turn-based friend games (Phase 6, November 2026)

Migration `drizzle/0017_turn_based_games.sql` adds `room_members` (one row per signed-in player per turn-based room: opponent name, mode, status, whose turn, result). Rooms themselves stay in `rooms` with `expires` pushed 7 days after each move; list rows are removed 30 days after their last update.

```sql
-- Active turn-based games and how many are waiting on a move
SELECT COUNT(DISTINCT code) AS games, SUM(my_turn) AS waiting_moves FROM room_members WHERE status='playing';
```

## Friend loop: measurement, Daily league and friend links (November 2026)

Migration `drizzle/0018_daily_league.sql` is additive: `daily_results.first_guess_at` (time of the first guess), `daily_results.eligible` (1 when the first guess arrived signed in on the Europe/Brussels day of that puzzle) and the `daily_devices` table (day, hashed device code, account) that stops a signed-out device replaying a word it played signed in. Rows older than three days are removed during play. Results stored before the migration have `eligible = 0` and never count for standings.

- **Stats switch:** open `https://lexivanto.com/?stats=off` once on every device you or your testers use (phones, laptops, automated checks). It sets the cookie `lexivanto_stats=off` for a year and the server skips every counter for requests carrying it. `/?stats=on` removes it. It does not affect gameplay or Daily results.
- **Visits** are now hashed from the device code (`x-lexivanto-device`), not the tab token, so return-rate queries work from the release date. Earlier `player_days` rows are per tab and are not comparable.
- **Two-player finishes** (`online_finished`, `friend_room_finished`) are posted only by the host's browser from this release.

```sql
-- Friends' week: eligible Daily results per day (for checking standings by hand)
SELECT day, COUNT(*) AS eligible_finished, SUM(solved) AS solved FROM daily_results WHERE eligible=1 AND finished=1 GROUP BY day ORDER BY day DESC LIMIT 14;
-- One player's week by username (pilot corrections)
SELECT r.day, r.solved, r.tries, r.eligible, datetime(r.first_guess_at/1000,'unixepoch') AS first_guess_utc FROM daily_results r JOIN friend_profiles f ON f.user_id=r.player WHERE f.username=? AND r.day BETWEEN ? AND ? ORDER BY r.day;
```

## Email sign-in and player tags (November 2026)

Migration `drizzle/0019_email_signin_and_badges.sql` is additive: the `email_codes` table (one row per email hash with the hashed pending code, plus one `day:YYYY-MM-DD` row counting codes sent that day) and `friend_profiles.badge`. Email accounts are rows in `auth_profiles` whose `google_sub` is `email:<hash>`; the address itself is never stored.

**Turning email sign-in on (owner):**
1. Create a free account at resend.com (free plan: 3,000 emails a month, 100 a day). Add the domain `lexivanto.com` and add the DNS records Resend shows (in Cloudflare → lexivanto.com → DNS). Wait until Resend shows the domain as verified.
2. Create an API key with "Sending access" for lexivanto.com.
3. In Cloudflare → Workers → each Lexivanto Worker (preview and production) → Settings → Variables and Secrets, add a **secret** `RESEND_API_KEY` with that key. Optional plain variables: `EMAIL_FROM` (default `Lexivanto <login@lexivanto.com>`) and `EMAIL_DAILY_LIMIT` (default 90, below Resend's 100 a day).
Until the secret exists, the sheet shows only Google and `/api/auth/email/*` answers `email_not_configured`.

**Limits:** codes last 10 minutes and allow 5 tries; one code a minute per address; 5 code requests an hour per network address; at most `EMAIL_DAILY_LIMIT` codes a day in total.

**Player tags:** set or clear a tag by player tag or username (the list of tags the app shows is `BADGES` in `public/friends.js`):
```sql
UPDATE friend_profiles SET badge='developer' WHERE username='your_username';
UPDATE friend_profiles SET badge=NULL WHERE tag='LEX-…';
```

```sql
-- Email sign-ins per day (codes sent; accounts are not linked to addresses)
SELECT email_hash AS day, attempts AS codes_sent FROM email_codes WHERE email_hash LIKE 'day:%' ORDER BY email_hash DESC LIMIT 14;
SELECT COUNT(*) AS email_accounts FROM auth_profiles WHERE google_sub LIKE 'email:%';
```

## Solo (December 2026)

No database change. New counters in `daily_stats`: `solo_started`, `solo_finished`, `solo_custom_started`, and from the Speed run and Chain release `solo_speed_started`, `solo_chain_started` (a run counts once as started and once as finished, not once per word), and `speed_ranked_started` for signed-in Speed runs played on the server. Solo games are scored on the device; the server only hands out the word (`POST /api/solo/word`, body `{len, avoid, count}`; `count` up to 12 returns that many different words in `words`, used by Speed run and Chain), excluding Daily words from yesterday, today and tomorrow.

### Server-run Speed run (migration 0020)

Migration `drizzle/0020_speed_runs.sql` is additive: one new table, `speed_runs` (one row per signed-in run: the secret words, the current word's guesses, words solved, the clock and the week), with two indexes. Nothing existing changes, and the release works without it only for guests: a signed-in player's run falls back to the device until the table exists, so apply the migration before publishing. Apply it to `lexivanto-preview` and `lexivanto-production` separately, each with the owner's approval by name. Runs older than 14 days are deleted when anyone starts a run. Deleting an account deletes its runs.

```sql
-- Signed-in Speed runs this week: players, runs and the best score
SELECT week, COUNT(DISTINCT player) AS players, COUNT(*) AS runs, MAX(solved) AS best FROM speed_runs WHERE started IS NOT NULL GROUP BY week ORDER BY week DESC LIMIT 4;
-- Scores a person could not plausibly reach (look before trusting a standings complaint)
SELECT player, solved, created FROM speed_runs WHERE solved >= 25 ORDER BY solved DESC LIMIT 20;
```

Word lists for 4, 6 and 7 letters: `public/words-en-N.json` (allowed guesses, loaded only when that length is played) and `server/answers-en-N.js` (secret answers). To rebuild them, unpack the Debian packages `wamerican-small`, `wamerican-large` and `wbritish-large` (2020.12.07) and run `node scripts/solo-words.mjs <american-english-small> <american-english-large> <british-english-large>`. The blocklist and filters are in that script. To remove a single unsuitable answer quickly, delete it from `server/answers-en-N.js` and publish.

```sql
-- Is Solo being played? Starts, finishes and the share that is Custom, Speed run or Chain
SELECT day, SUM(CASE WHEN metric='solo_started' THEN value END) AS started, SUM(CASE WHEN metric='solo_finished' THEN value END) AS finished, SUM(CASE WHEN metric='solo_custom_started' THEN value END) AS custom, SUM(CASE WHEN metric='solo_speed_started' THEN value END) AS speed, SUM(CASE WHEN metric='solo_chain_started' THEN value END) AS chain FROM daily_stats WHERE day >= date('now','-14 day') GROUP BY day ORDER BY day DESC;
```

## Sign-in length and Daily streaks (December 2026)

- A sign-in lasts 90 days (`SESSION_MS` in `server/auth.js`). `GET /api/auth/me`, which the app calls when it opens, moves the expiry to 90 days from now and re-sends the cookie, at most once a day. Before this a sign-in ended after a fixed 7 days, players were silently signed out, and their Dailies went to a guest identity with its own streak.
- Daily progress (`player_progress`) is now worked out again from the saved `daily_results` whenever a Daily is finished or a guest's results move to an account (`recomputeProgress` in `server/daily.js`). Days played as a guest on another device join the account's streak when the player signs in on that device. Guest days still never count for friends' week points.
- To check a player's record against their results:

```sql
SELECT p.streak,p.best,p.played,(SELECT COUNT(*) FROM daily_results r WHERE r.player=p.player AND r.finished=1) AS results FROM player_progress p WHERE p.player=?;
```

## Streak from any game (December 2026)

- A day counts for the streak when the player finished any game that day: a Daily (read from `daily_results`) or any other game, which the app reports with `POST /api/daily/played {day}` (the player's local date, accepted within a day of the server's, one row per player and day in `play_days`). `GET /api/daily/streak?day=` returns the streak and this week (Monday to Sunday, later days "future") for the streak screen. The streak is worked out on each read (`streakFor` in `server/daily.js`); the streak columns in `player_progress` are no longer read.
- The app reports a game only when it sees that game go from playing to finished; opening an old result does not count, and cancelled or no-contest matches never count. The report comes from the device, so a determined player could fake a day. The streak earns nothing, so this is accepted.
- Guest play days move to the account on sign-in with the Daily results. They are deleted with the account, and guest rows older than a year are removed by the daily cleanup.
- Migration `0021_play_days` creates the table and backfills it from saved online matches (signed-in players only, dated in Brussels winter time) and finished server Speed runs. Apply it per database only with the owner's approval. Check a player:

```sql
SELECT day FROM play_days WHERE player=? UNION SELECT day FROM daily_results WHERE player=? AND finished=1 ORDER BY day DESC LIMIT 14;
```

## Quick messages (migration 0022, December 2026)

Migration `drizzle/0022_friend_messages.sql` is additive: one new table, `friend_messages` (id, sender, recipient, phrase id, created, seen_at), with indexes on (recipient, created) and created. Apply it per database, preview first (`lexivanto-preview`), then production (`lexivanto-production`), each only with the owner's approval. The code runs safely before the migration: without the table, friends load normally, `messages` is `null`, and the Message buttons stay hidden. Rows older than 30 days are deleted whenever a message is sent; removing or blocking a friend and deleting an account also delete the pair's or player's messages. The phrase list lives in both `server/friends.js` and `public/friends.js`; change them together.

Applied on 10 December 2026, with the owner's approval, to `lexivanto-preview` and then `lexivanto-production`. The table and both indexes were confirmed in each database afterwards.
