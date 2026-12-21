ALTER TABLE `attempts` ADD `rating_step_done_at` datetime(3);--> statement-breakpoint
-- Attempts answered before the rating step existed have seen their feedback already: their step counts as done.
UPDATE `attempts` SET `rating_step_done_at` = `answered_at` WHERE `answered_at` IS NOT NULL;
