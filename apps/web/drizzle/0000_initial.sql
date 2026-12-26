CREATE TABLE `attempts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`player_id` int NOT NULL,
	`puzzle_id` int NOT NULL,
	`daily_set_id` int,
	`run_id` int,
	`run_position` tinyint,
	`served_at` datetime(3) NOT NULL,
	`answered_at` datetime(3),
	`option` tinyint,
	`correct` boolean,
	`timed_out` boolean NOT NULL DEFAULT false,
	`rating_step_done_at` datetime(3),
	CONSTRAINT `attempts_id` PRIMARY KEY(`id`),
	CONSTRAINT `attempts_once` UNIQUE(`player_id`,`daily_set_id`,`puzzle_id`),
	CONSTRAINT `attempts_run_puzzle` UNIQUE(`run_id`,`puzzle_id`),
	CONSTRAINT `attempts_run_position` UNIQUE(`run_id`,`run_position`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
CREATE TABLE `comments` (
	`attempt_id` int NOT NULL,
	`text` varchar(1000) NOT NULL,
	`written_at` datetime(3) NOT NULL,
	`changed_at` datetime(3) NOT NULL,
	CONSTRAINT `comments_attempt_id` PRIMARY KEY(`attempt_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
CREATE TABLE `daily_set_puzzles` (
	`set_id` int NOT NULL,
	`position` tinyint NOT NULL,
	`puzzle_id` int NOT NULL,
	CONSTRAINT `daily_set_puzzles_set_id_position_pk` PRIMARY KEY(`set_id`,`position`),
	CONSTRAINT `daily_set_puzzles_once` UNIQUE(`set_id`,`puzzle_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
CREATE TABLE `daily_sets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`day` date NOT NULL,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `daily_sets_id` PRIMARY KEY(`id`),
	CONSTRAINT `daily_sets_day_unique` UNIQUE(`day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
CREATE TABLE `explanation_views` (
	`player_id` int NOT NULL,
	`puzzle_id` int NOT NULL,
	`daily_set_id` int,
	`viewed_at` datetime(3) NOT NULL,
	CONSTRAINT `explanation_views_player_id_puzzle_id_pk` PRIMARY KEY(`player_id`,`puzzle_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
CREATE TABLE `players` (
	`id` int AUTO_INCREMENT NOT NULL,
	`created_at` datetime(3) NOT NULL,
	CONSTRAINT `players_id` PRIMARY KEY(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
CREATE TABLE `pool_puzzles` (
	`renewal_id` int NOT NULL,
	`puzzle_id` int NOT NULL,
	CONSTRAINT `pool_puzzles_renewal_id_puzzle_id_pk` PRIMARY KEY(`renewal_id`,`puzzle_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
CREATE TABLE `pool_renewals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`month` char(7) NOT NULL,
	`ordinal` tinyint NOT NULL,
	`renewed_at` datetime(3) NOT NULL,
	CONSTRAINT `pool_renewals_id` PRIMARY KEY(`id`),
	CONSTRAINT `pool_renewals_once` UNIQUE(`month`,`ordinal`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
CREATE TABLE `puzzles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`level` tinyint NOT NULL,
	`seed` int NOT NULL,
	`generator_version` char(64) NOT NULL,
	`format` int NOT NULL,
	`definition` longtext NOT NULL,
	`novelty_kind` varchar(16),
	`novelty_name` varchar(128),
	`difficulty` decimal(5,2) NOT NULL,
	`field_class` char(1) NOT NULL,
	`has_hidden_field` boolean NOT NULL,
	`has_noise` boolean NOT NULL,
	`matrix_svg` longtext NOT NULL,
	`option_svgs` longtext NOT NULL,
	`answer` tinyint NOT NULL,
	`blueprint` longtext NOT NULL,
	`solution` longtext NOT NULL,
	`solved_matrix_svg` longtext NOT NULL,
	`imported_at` datetime(3) NOT NULL,
	CONSTRAINT `puzzles_id` PRIMARY KEY(`id`),
	CONSTRAINT `puzzles_identity` UNIQUE(`level`,`seed`,`generator_version`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
CREATE TABLE `ratings` (
	`player_id` int NOT NULL,
	`puzzle_id` int NOT NULL,
	`value` tinyint NOT NULL,
	`rated_at` datetime(3) NOT NULL,
	CONSTRAINT `ratings_player_id_puzzle_id_pk` PRIMARY KEY(`player_id`,`puzzle_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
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
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
CREATE TABLE `sessions` (
	`token_hash` char(64) NOT NULL,
	`player_id` int NOT NULL,
	`created_at` datetime(3) NOT NULL,
	`last_seen_at` datetime(3) NOT NULL,
	CONSTRAINT `sessions_token_hash` PRIMARY KEY(`token_hash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
CREATE TABLE `visits` (
	`player_id` int NOT NULL,
	`day` date NOT NULL,
	CONSTRAINT `visits_player_id_day_pk` PRIMARY KEY(`player_id`,`day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
--> statement-breakpoint
ALTER TABLE `attempts` ADD CONSTRAINT `attempts_player_id_players_id_fk` FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attempts` ADD CONSTRAINT `attempts_puzzle_id_puzzles_id_fk` FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attempts` ADD CONSTRAINT `attempts_daily_set_id_daily_sets_id_fk` FOREIGN KEY (`daily_set_id`) REFERENCES `daily_sets`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `attempts` ADD CONSTRAINT `attempts_run_id_runs_id_fk` FOREIGN KEY (`run_id`) REFERENCES `runs`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `comments` ADD CONSTRAINT `comments_attempt_id_attempts_id_fk` FOREIGN KEY (`attempt_id`) REFERENCES `attempts`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `daily_set_puzzles` ADD CONSTRAINT `daily_set_puzzles_set_id_daily_sets_id_fk` FOREIGN KEY (`set_id`) REFERENCES `daily_sets`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `daily_set_puzzles` ADD CONSTRAINT `daily_set_puzzles_puzzle_id_puzzles_id_fk` FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `explanation_views` ADD CONSTRAINT `explanation_views_player_id_players_id_fk` FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `explanation_views` ADD CONSTRAINT `explanation_views_puzzle_id_puzzles_id_fk` FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `explanation_views` ADD CONSTRAINT `explanation_views_daily_set_id_daily_sets_id_fk` FOREIGN KEY (`daily_set_id`) REFERENCES `daily_sets`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `pool_puzzles` ADD CONSTRAINT `pool_puzzles_renewal_id_pool_renewals_id_fk` FOREIGN KEY (`renewal_id`) REFERENCES `pool_renewals`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `pool_puzzles` ADD CONSTRAINT `pool_puzzles_puzzle_id_puzzles_id_fk` FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ratings` ADD CONSTRAINT `ratings_player_id_players_id_fk` FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `ratings` ADD CONSTRAINT `ratings_puzzle_id_puzzles_id_fk` FOREIGN KEY (`puzzle_id`) REFERENCES `puzzles`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `runs` ADD CONSTRAINT `runs_player_id_players_id_fk` FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_player_id_players_id_fk` FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `visits` ADD CONSTRAINT `visits_player_id_players_id_fk` FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `puzzles_level` ON `puzzles` (`level`);--> statement-breakpoint
CREATE INDEX `runs_player` ON `runs` (`player_id`);--> statement-breakpoint
CREATE INDEX `runs_started` ON `runs` (`started_at`);