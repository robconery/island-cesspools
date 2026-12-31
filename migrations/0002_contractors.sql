CREATE TABLE `contractor` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`islands` text NOT NULL,
	`services` text NOT NULL,
	`license_number` text,
	`license_class` text,
	`license_checked_on` text,
	`phone` text,
	`website` text,
	`about` text,
	`lead_email` text,
	`hidden` integer DEFAULT false NOT NULL,
	`private_note` text
);
--> statement-breakpoint
CREATE TABLE `match` (
	`lead_id` text NOT NULL,
	`contractor_id` text NOT NULL,
	`position` integer NOT NULL,
	`found_at` integer NOT NULL,
	`sent_at` integer,
	`chosen_at` integer,
	PRIMARY KEY(`lead_id`, `contractor_id`),
	FOREIGN KEY (`lead_id`) REFERENCES `lead`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`contractor_id`) REFERENCES `contractor`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `match_contractor_idx` ON `match` (`contractor_id`);--> statement-breakpoint
CREATE TABLE `review` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` text NOT NULL,
	`contractor_id` text NOT NULL,
	`island` text NOT NULL,
	`rating` integer NOT NULL,
	`text` text NOT NULL,
	`name` text NOT NULL,
	`created_at` integer NOT NULL,
	`status` text DEFAULT 'waiting' NOT NULL,
	`removed_for` text,
	FOREIGN KEY (`lead_id`) REFERENCES `lead`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`contractor_id`) REFERENCES `contractor`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `review_once_idx` ON `review` (`lead_id`,`contractor_id`);--> statement-breakpoint
CREATE INDEX `review_contractor_idx` ON `review` (`contractor_id`,`status`);--> statement-breakpoint
ALTER TABLE `lead` ADD `match_token` text;--> statement-breakpoint
ALTER TABLE `lead` ADD `summary` text;--> statement-breakpoint
CREATE UNIQUE INDEX `lead_match_token_idx` ON `lead` (`match_token`);