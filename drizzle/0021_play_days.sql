CREATE TABLE `play_days` (
	`player` text NOT NULL,
	`day` text NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`player`, `day`)
);
--> statement-breakpoint
-- Backfill: online matches already saved (only signed-in players were recorded), dated in Brussels winter time
-- (UTC+1; every saved match is from November or December 2026). Cancelled and no-contest matches do not count.
INSERT OR IGNORE INTO `play_days` (`player`,`day`,`created`) SELECT `player_a`,date(`created`/1000,'unixepoch','+1 hour'),`created` FROM `match_results` WHERE `player_a` IS NOT NULL AND `reason` NOT IN ('cancelled','no_contest');--> statement-breakpoint
INSERT OR IGNORE INTO `play_days` (`player`,`day`,`created`) SELECT `player_b`,date(`created`/1000,'unixepoch','+1 hour'),`created` FROM `match_results` WHERE `player_b` IS NOT NULL AND `reason` NOT IN ('cancelled','no_contest');--> statement-breakpoint
-- Finished server-run Speed runs.
INSERT OR IGNORE INTO `play_days` (`player`,`day`,`created`) SELECT `player`,date(COALESCE(`last_guess`,`updated`)/1000,'unixepoch','+1 hour'),`updated` FROM `speed_runs` WHERE `finished`=1 AND `started` IS NOT NULL;
