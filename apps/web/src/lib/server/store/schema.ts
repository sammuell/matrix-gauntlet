/**
 * The tables of the data model (specs/006-web-daily-puzzles/data-model.md). Times are UTC with milliseconds, days
 * are Zurich dates, JSON is kept as text (research 3). Drizzle cannot declare a table's character set, so every
 * `CREATE TABLE` in `drizzle/` gets utf8mb4 by hand; test/store/schema.test.ts fails without it.
 */

import { boolean, char, date, datetime, decimal, index, int, longtext, mysqlEnum, mysqlTable, primaryKey, tinyint, unique, varchar } from 'drizzle-orm/mysql-core';
import { COMMENT_MAX_LENGTH } from '../../comment.ts';

const instant = (name: string) => datetime(name, { mode: 'date', fsp: 3 });
const day = (name: string) => date(name, { mode: 'string' });

/** One imported pool record. Pages read it only through the public view (store.ts). */
export const puzzles = mysqlTable('puzzles', {
  id: int('id').autoincrement().primaryKey(),
  level: tinyint('level').notNull(),
  seed: int('seed').notNull(),
  generatorVersion: char('generator_version', { length: 64 }).notNull(),
  format: int('format').notNull(),
  definition: longtext('definition').notNull(),
  noveltyKind: varchar('novelty_kind', { length: 16 }),
  noveltyName: varchar('novelty_name', { length: 128 }),
  difficulty: decimal('difficulty', { precision: 5, scale: 2, mode: 'number' }).notNull(),
  fieldClass: char('field_class', { length: 1 }).notNull(),
  hasHiddenField: boolean('has_hidden_field').notNull(),
  hasNoise: boolean('has_noise').notNull(),
  matrixSvg: longtext('matrix_svg').notNull(),
  optionSvgs: longtext('option_svgs').notNull(),
  answer: tinyint('answer').notNull(),
  blueprint: longtext('blueprint').notNull(),
  solution: longtext('solution').notNull(),
  solvedMatrixSvg: longtext('solved_matrix_svg').notNull(),
  importedAt: instant('imported_at').notNull(),
}, (table) => [
  unique('puzzles_identity').on(table.level, table.seed, table.generatorVersion),
  index('puzzles_level').on(table.level),
]);

export const dailySets = mysqlTable('daily_sets', {
  id: int('id').autoincrement().primaryKey(),
  day: day('day').notNull().unique(),
  createdAt: instant('created_at').notNull(),
});

export const dailySetPuzzles = mysqlTable('daily_set_puzzles', {
  setId: int('set_id').notNull().references(() => dailySets.id),
  position: tinyint('position').notNull(),
  puzzleId: int('puzzle_id').notNull().references(() => puzzles.id),
}, (table) => [
  primaryKey({ columns: [table.setId, table.position] }),
  unique('daily_set_puzzles_once').on(table.setId, table.puzzleId),
]);

export const players = mysqlTable('players', {
  id: int('id').autoincrement().primaryKey(),
  createdAt: instant('created_at').notNull(),
});

export const sessions = mysqlTable('sessions', {
  tokenHash: char('token_hash', { length: 64 }).primaryKey(),
  playerId: int('player_id').notNull().references(() => players.id),
  createdAt: instant('created_at').notNull(),
  lastSeenAt: instant('last_seen_at').notNull(),
});

export const visits = mysqlTable('visits', {
  playerId: int('player_id').notNull().references(() => players.id),
  day: day('day').notNull(),
}, (table) => [primaryKey({ columns: [table.playerId, table.day] })]);

export const RUN_OUTCOMES = ['won', 'failed', 'expired'] as const;

export const runs = mysqlTable('runs', {
  id: int('id').autoincrement().primaryKey(),
  playerId: int('player_id').notNull().references(() => players.id),
  /** The player while the run is in progress, else null: unique, so a player has at most one (data-model.md). */
  activePlayerId: int('active_player_id').unique(),
  startedAt: instant('started_at').notNull(),
  lastActionAt: instant('last_action_at').notNull(),
  endedAt: instant('ended_at'),
  outcome: mysqlEnum('outcome', RUN_OUTCOMES),
}, (table) => [index('runs_player').on(table.playerId), index('runs_started').on(table.startedAt)]);

export const poolRenewals = mysqlTable('pool_renewals', {
  id: int('id').autoincrement().primaryKey(),
  month: char('month', { length: 7 }).notNull(),
  ordinal: tinyint('ordinal').notNull(),
  renewedAt: instant('renewed_at').notNull(),
}, (table) => [unique('pool_renewals_once').on(table.month, table.ordinal)]);

export const poolPuzzles = mysqlTable('pool_puzzles', {
  renewalId: int('renewal_id').notNull().references(() => poolRenewals.id),
  puzzleId: int('puzzle_id').notNull().references(() => puzzles.id),
}, (table) => [primaryKey({ columns: [table.renewalId, table.puzzleId] })]);

/** Daily and run attempts: each has a daily set or a run. */
export const attempts = mysqlTable('attempts', {
  id: int('id').autoincrement().primaryKey(),
  playerId: int('player_id').notNull().references(() => players.id),
  puzzleId: int('puzzle_id').notNull().references(() => puzzles.id),
  dailySetId: int('daily_set_id').references(() => dailySets.id),
  runId: int('run_id').references(() => runs.id),
  /** The puzzle number in the run. */
  runPosition: tinyint('run_position'),
  servedAt: instant('served_at').notNull(),
  answeredAt: instant('answered_at'),
  option: tinyint('option'),
  correct: boolean('correct'),
  timedOut: boolean('timed_out').notNull().default(false),
  /** When the player closed the rating step; the feedback stays hidden until then (specs/007-answer-flow/data-model.md). */
  ratingStepDoneAt: instant('rating_step_done_at'),
}, (table) => [
  unique('attempts_once').on(table.playerId, table.dailySetId, table.puzzleId),
  unique('attempts_run_puzzle').on(table.runId, table.puzzleId),
  unique('attempts_run_position').on(table.runId, table.runPosition),
]);

/** What a player wrote on an attempt (specs/016-puzzle-comments/data-model.md). */
export const comments = mysqlTable('comments', {
  attemptId: int('attempt_id').primaryKey().references(() => attempts.id),
  text: varchar('text', { length: COMMENT_MAX_LENGTH }).notNull(),
  /** Not after the attempt's `rating_step_done_at`: written before the solution showed. */
  writtenAt: instant('written_at').notNull(),
  changedAt: instant('changed_at').notNull(),
});

export const ratings = mysqlTable('ratings', {
  playerId: int('player_id').notNull().references(() => players.id),
  puzzleId: int('puzzle_id').notNull().references(() => puzzles.id),
  value: tinyint('value').notNull(),
  ratedAt: instant('rated_at').notNull(),
}, (table) => [primaryKey({ columns: [table.playerId, table.puzzleId] })]);

export const explanationViews = mysqlTable('explanation_views', {
  playerId: int('player_id').notNull().references(() => players.id),
  puzzleId: int('puzzle_id').notNull().references(() => puzzles.id),
  dailySetId: int('daily_set_id').references(() => dailySets.id),
  viewedAt: instant('viewed_at').notNull(),
}, (table) => [primaryKey({ columns: [table.playerId, table.puzzleId] })]);
