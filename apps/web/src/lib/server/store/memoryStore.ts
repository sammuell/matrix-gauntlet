/** The store in memory: the twin of the Drizzle store for tests, keeping the same rules (test/store/storeContract.ts). */

import type { Day } from '../clock.ts';
import { MemoryRunStore } from './memoryRunStore.ts';
import type { Answer, Attempt, DailySet, ExplanationView, NewDailySet, PublicPuzzle, PuzzleRecord, Rating, Serving, Store, StoredPuzzle } from './store.ts';

interface SessionRow {
  readonly playerId: number;
  lastSeenAt: Date;
}

export class MemoryStore extends MemoryRunStore implements Store {
  readonly #sessions = new Map<string, SessionRow>();
  readonly #visits = new Set<string>();
  readonly #ratings = new Map<string, number>();
  readonly #explanationViews = new Map<string, number | null>();
  #players = 0;

  async insertPuzzle(record: PuzzleRecord, _importedAt: Date): Promise<boolean> {
    const known = this.puzzleRows.some((puzzle) => puzzle.level === record.level && puzzle.seed === record.seed && puzzle.generatorVersion === record.generatorVersion);
    if (known) return false;
    this.puzzleRows.push({ ...record, id: this.puzzleRows.length + 1 });
    return true;
  }

  async publicPuzzle(id: number): Promise<PublicPuzzle | undefined> {
    const puzzle = await this.storedPuzzle(id);
    if (puzzle === undefined) return undefined;
    return { id: puzzle.id, level: puzzle.level, hasHiddenField: puzzle.hasHiddenField, matrixSvg: puzzle.matrixSvg, optionSvgs: puzzle.optionSvgs };
  }

  async storedPuzzle(id: number): Promise<StoredPuzzle | undefined> {
    return this.puzzleRows.find((puzzle) => puzzle.id === id);
  }

  async puzzleIdsOfLevel(level: number): Promise<readonly number[]> {
    return this.puzzleRows.filter((puzzle) => puzzle.level === level).map((puzzle) => puzzle.id);
  }

  async usedPuzzleIds(): Promise<ReadonlySet<number>> {
    return new Set(this.sets.flatMap((set) => set.puzzles.map((puzzle) => puzzle.puzzleId)));
  }

  async insertDailySet({ day, kind, puzzleIds }: NewDailySet): Promise<DailySet | undefined> {
    if (this.sets.some((set) => set.day === day)) return undefined;
    const set: DailySet = { id: this.sets.length + 1, day, kind, readyAt: null, puzzles: puzzleIds.map((puzzleId, index) => ({ position: index + 1, puzzleId, explanation: null })) };
    this.sets.push(set);
    return set;
  }

  async dailySetOn(day: Day): Promise<DailySet | undefined> {
    return this.sets.find((set) => set.day === day);
  }

  async dailySetById(id: number): Promise<DailySet | undefined> {
    return this.sets.find((set) => set.id === id);
  }

  async makeAutomatic(setId: number): Promise<void> {
    this.#replaceSet(setId, (set) => ({ ...set, kind: 'automatic' }));
  }

  async setExplanation(setId: number, position: number, text: string): Promise<void> {
    this.#replaceSet(setId, (set) => ({ ...set, puzzles: set.puzzles.map((puzzle) => (puzzle.position === position ? { ...puzzle, explanation: text } : puzzle)) }));
  }

  async markReady(setId: number, at: Date): Promise<void> {
    this.#replaceSet(setId, (set) => ({ ...set, readyAt: at }));
  }

  async createPlayer(_at: Date): Promise<number> {
    this.#players += 1;
    return this.#players;
  }

  async createSession(tokenHash: string, playerId: number, at: Date): Promise<void> {
    this.#sessions.set(tokenHash, { playerId, lastSeenAt: at });
  }

  async touchSession(tokenHash: string, at: Date): Promise<number | undefined> {
    const session = this.#sessions.get(tokenHash);
    if (session === undefined) return undefined;
    session.lastSeenAt = at;
    return session.playerId;
  }

  async recordVisit(playerId: number, day: Day): Promise<void> {
    this.#visits.add(`${playerId} ${day}`);
  }

  async serve({ playerId, dailySetId, puzzleId, at }: Serving): Promise<Attempt> {
    const served = async () => (await this.attemptsOf(playerId, dailySetId)).find((attempt) => attempt.puzzleId === puzzleId);
    const known = await served();
    if (known !== undefined) return known;
    this.addAttempt({ playerId, puzzleId, servedAt: at, dailySetId, runId: null, position: null });
    return (await served()) as Attempt;
  }

  async attemptsOf(playerId: number, dailySetId: number): Promise<readonly Attempt[]> {
    return (await this.attemptsOfSet(dailySetId)).filter((attempt) => attempt.playerId === playerId);
  }

  async answer(attemptId: number, { option, correct, at }: Answer): Promise<boolean> {
    return this.changeAttempt(attemptId, (row) => (row.answeredAt === null ? { ...row, option, correct, answeredAt: at } : undefined));
  }

  async finishRatingStep(attemptId: number, at: Date): Promise<boolean> {
    return this.changeAttempt(attemptId, (row) => (row.answeredAt !== null && row.ratingStepDoneAt === null ? { ...row, ratingStepDoneAt: at } : undefined));
  }

  async rate({ playerId, puzzleId, value }: Rating): Promise<void> {
    this.#ratings.set(`${playerId} ${puzzleId}`, value);
  }

  async ratingOf(playerId: number, puzzleId: number): Promise<number | undefined> {
    return this.#ratings.get(`${playerId} ${puzzleId}`);
  }

  async viewExplanation({ playerId, puzzleId, dailySetId }: ExplanationView): Promise<void> {
    const key = `${playerId} ${puzzleId}`;
    if (!this.#explanationViews.has(key)) this.#explanationViews.set(key, dailySetId);
  }

  async visitorsOn(day: Day): Promise<readonly number[]> {
    return [...this.#visits].filter((visit) => visit.endsWith(` ${day}`)).map((visit) => Number(visit.split(' ')[0]));
  }

  async visitedBefore(day: Day, playerIds: readonly number[]): Promise<readonly number[]> {
    return playerIds.filter((playerId) => [...this.#visits].some((visit) => {
      const [player, visited] = visit.split(' ');
      return Number(player) === playerId && visited !== undefined && visited < day;
    }));
  }

  async attemptsOfSet(dailySetId: number): Promise<readonly Attempt[]> {
    return this.attemptRows
      .filter((row) => row.dailySetId === dailySetId)
      .map(({ runId: _runId, position: _position, ...attempt }) => ({ ...attempt, dailySetId }));
  }

  async ratingCountOfSet(dailySetId: number): Promise<number> {
    const puzzleIds = new Set((await this.dailySetById(dailySetId))?.puzzles.map((puzzle) => puzzle.puzzleId));
    return [...this.#ratings.keys()].filter((key) => puzzleIds.has(Number(key.split(' ')[1]))).length;
  }

  async explanationViewCountOfSet(dailySetId: number): Promise<number> {
    return [...this.#explanationViews.values()].filter((setId) => setId === dailySetId).length;
  }

  #replaceSet(setId: number, change: (set: DailySet) => DailySet): void {
    const index = this.sets.findIndex((set) => set.id === setId);
    const set = this.sets[index];
    if (set !== undefined) this.sets[index] = change(set);
  }
}
