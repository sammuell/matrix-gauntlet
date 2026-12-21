/**
 * The tables of the data model (specs/006-web-daily-puzzles/data-model.md). Times are UTC with milliseconds, days
 * are Zurich dates, JSON is kept as text (research 3).
 */

import { boolean, char, date, datetime, decimal, index, int, longtext, mysqlEnum, mysqlTable, primaryKey, text, tinyint, unique, varchar } from 'drizzle-orm/mysql-core';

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

export const DAILY_SET_KINDS = ['scheduled', 'automatic'] as const;

export const dailySets = mysqlTable('daily_sets', {
  id: int('id').autoincrement().primaryKey(),
  day: day('day').notNull().unique(),
  kind: mysqlEnum('kind', DAILY_SET_KINDS).notNull(),
  readyAt: instant('ready_at'),
  createdAt: instant('created_at').notNull(),
});

export const dailySetPuzzles = mysqlTable('daily_set_puzzles', {
  setId: int('set_id').notNull().references(() => dailySets.id),
  position: tinyint('position').notNull(),
  puzzleId: int('puzzle_id').notNull().references(() => puzzles.id),
  explanation: text('explanation'),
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

export const attempts = mysqlTable('attempts', {
  id: int('id').autoincrement().primaryKey(),
  playerId: int('player_id').notNull().references(() => players.id),
  puzzleId: int('puzzle_id').notNull().references(() => puzzles.id),
  dailySetId: int('daily_set_id').references(() => dailySets.id),
  /** Reserved for the run of slice 3. */
  runId: int('run_id'),
  servedAt: instant('served_at').notNull(),
  answeredAt: instant('answered_at'),
  option: tinyint('option'),
  correct: boolean('correct'),
  timedOut: boolean('timed_out').notNull().default(false),
  /** When the player rated or skipped; the feedback stays hidden until then (specs/007-answer-flow/data-model.md). */
  ratingStepDoneAt: instant('rating_step_done_at'),
}, (table) => [unique('attempts_once').on(table.playerId, table.dailySetId, table.puzzleId)]);

export const ratings = mysqlTable('ratings', {
  playerId: int('player_id').notNull().references(() => players.id),
  puzzleId: int('puzzle_id').notNull().references(() => puzzles.id),
  value: tinyint('value').notNull(),
  ratedAt: instant('rated_at').notNull(),
}, (table) => [primaryKey({ columns: [table.playerId, table.puzzleId] })]);

export const explanationViews = mysqlTable('explanation_views', {
  playerId: int('player_id').notNull().references(() => players.id),
  puzzleId: int('puzzle_id').notNull().references(() => puzzles.id),
  dailySetId: int('daily_set_id').notNull().references(() => dailySets.id),
  viewedAt: instant('viewed_at').notNull(),
}, (table) => [primaryKey({ columns: [table.playerId, table.puzzleId] })]);
