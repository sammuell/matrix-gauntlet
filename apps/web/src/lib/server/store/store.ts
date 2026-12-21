/**
 * The store the server logic uses: one interface, with a Drizzle implementation for MariaDB and an in-memory twin
 * for tests (research 4). Pages read a puzzle only through `publicPuzzle`, which holds nothing private (research 14).
 */

import type { Day } from '../clock.ts';

export interface OptionSvg {
  readonly letter: string;
  readonly svg: string;
}

/** A puzzle as the import stores it. JSON parts stay text: the site never reads into them. */
export interface PuzzleRecord {
  readonly level: number;
  readonly seed: number;
  readonly generatorVersion: string;
  readonly format: number;
  readonly definition: string;
  readonly noveltyKind: string | null;
  readonly noveltyName: string | null;
  readonly difficulty: number;
  readonly fieldClass: string;
  readonly hasHiddenField: boolean;
  readonly hasNoise: boolean;
  readonly matrixSvg: string;
  readonly optionSvgs: readonly OptionSvg[];
  readonly answer: number;
  readonly blueprint: string;
  readonly solution: string;
  readonly solvedMatrixSvg: string;
}

/** What a page may show before the answer. Whether a field is hidden shows in the picture anyway. */
export interface PublicPuzzle {
  readonly id: number;
  readonly level: number;
  readonly hasHiddenField: boolean;
  readonly matrixSvg: string;
  readonly optionSvgs: readonly OptionSvg[];
}

/** Everything about a puzzle: for the answer check, the feedback after it, and the maintainer. */
export interface StoredPuzzle extends PuzzleRecord {
  readonly id: number;
}

export type DailySetKind = 'scheduled' | 'automatic';

export interface DailySetPuzzle {
  readonly position: number;
  readonly puzzleId: number;
  readonly explanation: string | null;
}

export interface DailySet {
  readonly id: number;
  readonly day: Day;
  readonly kind: DailySetKind;
  readonly readyAt: Date | null;
  /** Ordered by position. */
  readonly puzzles: readonly DailySetPuzzle[];
}

export interface NewDailySet {
  readonly day: Day;
  readonly kind: DailySetKind;
  readonly puzzleIds: readonly number[];
  readonly createdAt: Date;
}

export interface Attempt {
  readonly id: number;
  readonly playerId: number;
  readonly puzzleId: number;
  readonly dailySetId: number;
  readonly servedAt: Date;
  readonly answeredAt: Date | null;
  readonly option: number | null;
  readonly correct: boolean | null;
  /** When the player rated or skipped the answered puzzle; null while the rating step is open. */
  readonly ratingStepDoneAt: Date | null;
}

export interface Answer {
  readonly option: number;
  readonly correct: boolean;
  readonly at: Date;
}

/** A puzzle served to a player in a daily set. */
export interface Serving {
  readonly playerId: number;
  readonly dailySetId: number;
  readonly puzzleId: number;
  readonly at: Date;
}

export interface Rating {
  readonly playerId: number;
  readonly puzzleId: number;
  readonly value: number;
  readonly at: Date;
}

/** A player unfolding the explanation of a puzzle in a daily set. */
export type ExplanationView = Serving;

export interface Store {
  /** Stores the puzzle unless one with its level, seed and generator version is there; true when stored. */
  insertPuzzle(record: PuzzleRecord, importedAt: Date): Promise<boolean>;
  publicPuzzle(id: number): Promise<PublicPuzzle | undefined>;
  storedPuzzle(id: number): Promise<StoredPuzzle | undefined>;
  puzzleIdsOfLevel(level: number): Promise<readonly number[]>;
  /** Puzzles in any daily set, past or future. */
  usedPuzzleIds(): Promise<ReadonlySet<number>>;

  /** Undefined when the day has a set already: at most one set a day. */
  insertDailySet(set: NewDailySet): Promise<DailySet | undefined>;
  dailySetOn(day: Day): Promise<DailySet | undefined>;
  dailySetById(id: number): Promise<DailySet | undefined>;
  makeAutomatic(setId: number): Promise<void>;
  setExplanation(setId: number, position: number, text: string): Promise<void>;
  markReady(setId: number, at: Date): Promise<void>;

  createPlayer(at: Date): Promise<number>;
  createSession(tokenHash: string, playerId: number, at: Date): Promise<void>;
  /** The session's player, renewing when it was last seen; undefined for an unknown token. */
  touchSession(tokenHash: string, at: Date): Promise<number | undefined>;
  recordVisit(playerId: number, day: Day): Promise<void>;

  /** The attempt, written when first served; a later call returns it unchanged. */
  serve(serving: Serving): Promise<Attempt>;
  attemptsOf(playerId: number, dailySetId: number): Promise<readonly Attempt[]>;
  /** Writes the answer only while the attempt has none: the first answer is final. True when written. */
  answer(attemptId: number, answer: Answer): Promise<boolean>;

  /** Closes the rating step of an answered attempt, only while it is open: the first rating or skip is final. True when written. */
  finishRatingStep(attemptId: number, at: Date): Promise<boolean>;
  /** One rating per player and puzzle: the first is kept, a later one changes nothing. */
  rate(rating: Rating): Promise<void>;
  ratingOf(playerId: number, puzzleId: number): Promise<number | undefined>;
  /** Logged once per player and puzzle; a later call changes nothing. */
  viewExplanation(view: ExplanationView): Promise<void>;

  visitorsOn(day: Day): Promise<readonly number[]>;
  /** Of the given players, those who visited before the day. */
  visitedBefore(day: Day, playerIds: readonly number[]): Promise<readonly number[]>;
  attemptsOfSet(dailySetId: number): Promise<readonly Attempt[]>;
  ratingCountOfSet(dailySetId: number): Promise<number>;
  explanationViewCountOfSet(dailySetId: number): Promise<number>;
}
