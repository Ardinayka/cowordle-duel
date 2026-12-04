CREATE TABLE `speed_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`player` text NOT NULL,
	`week` text NOT NULL,
	`words` text NOT NULL,
	`idx` integer DEFAULT 0 NOT NULL,
	`guesses` text DEFAULT '[]' NOT NULL,
	`solved` integer DEFAULT 0 NOT NULL,
	`started` integer,
	`ends` integer,
	`last_guess` integer,
	`finished` integer DEFAULT 0 NOT NULL,
	`created` integer NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_speed_runs_player` ON `speed_runs` (`player`,`finished`);--> statement-breakpoint
CREATE INDEX `idx_speed_runs_week` ON `speed_runs` (`week`,`player`);