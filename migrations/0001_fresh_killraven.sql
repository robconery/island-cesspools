CREATE TABLE `lead` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text,
	`island` text NOT NULL,
	`need` text NOT NULL,
	`timeline` text NOT NULL,
	`notes` text,
	`plan` text
);
--> statement-breakpoint
CREATE INDEX `lead_email_idx` ON `lead` (`email`,`created_at`);