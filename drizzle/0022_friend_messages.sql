CREATE TABLE `friend_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`sender` text NOT NULL,
	`recipient` text NOT NULL,
	`phrase` text NOT NULL,
	`created` integer NOT NULL,
	`seen_at` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_friend_messages_recipient` ON `friend_messages` (`recipient`,`created`);--> statement-breakpoint
CREATE INDEX `idx_friend_messages_created` ON `friend_messages` (`created`);