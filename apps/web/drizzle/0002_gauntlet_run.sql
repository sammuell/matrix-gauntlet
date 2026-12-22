CREATE TABLE `pool_puzzles` (
	`renewal_id` int NOT NULL,
	`puzzle_id` int NOT NULL,
	CONSTRAINT `pool_puzzles_renewal_id_puzzle_id_pk` PRIMARY KEY(`renewal_id`,`puzzle_id`)
);
--> statement-breakpoint
CREATE TABLE `pool_renewals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`month` char(7) NOT NULL,
	`ordinal` tinyint NOT NULL,
	`renewed_at` datetime(3) NOT NULL,
	CONSTRAINT `pool_renewals_id` PRIMARY KEY(`id`),
	CONSTRAINT `pool_renewals_once` UNIQUE(`month`,`ordinal`)
);
--> statement-breakpoint
CREATE TABLE `runs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`player_id` int NOT NULL,
	`active_player_id` int,
	`started_at` datetime(3) NOT NULL,
	`last_action_at` datetime(3) NOT NULL,
	`ended_at` datetime(3),
	`outcome` enum('won','failed','expired'),
	CONSTRAINT `runs_id` PRIMARY KEY(`id`),
	CONSTRAINT `runs_active_player_id_unique` UNIQUE(`active_player_id`)
);
--> statement-breakpoint
ALTER TABLE `attempts` ADD `run_position` tinyint;--> statement-breakpoint
ALTER TABLE `attempts` ADD CONSTRAINT `attempts_run_puzzle` UNIQUE(`run_id`,`puzzle_id`);--> statement-breakpoint
ALTER TABLE `attempts` ADD CONSTRAINT `attempts_run_position` UNIQUE(`run_id`,`run_position`);--> statement-breakpoint
ALTER TABLE `pool_puzzles` ADD CONSTRAINT `pool_puzzles_renewal_id_pool_renewals_id_fk` FOREIGN KEY (`renewal_id`) REFERENCES `pool_renewals`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `pool_puzzles` ADD CONSTRAINT `pool_puzzles_puzzle_id_puzzles_id_fk` FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `runs` ADD CONSTRAINT `runs_player_id_players_id_fk` FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `runs_player` ON `runs` (`player_id`);--> statement-breakpoint
CREATE INDEX `runs_started` ON `runs` (`started_at`);--> statement-breakpoint
ALTER TABLE `attempts` ADD CONSTRAINT `attempts_run_id_runs_id_fk` FOREIGN KEY (`run_id`) REFERENCES `runs`(`id`) ON DELETE no action ON UPDATE no action;