/** `maintain renew-pool`: renews the active pool of the run now (FR-015). */

import type { AutomaticDrawing } from '../daily/todaysSet.ts';
import { renewActivePool } from '../run/activePool.ts';
import type { Store } from '../store/store.ts';
import { refused, type Report } from './report.ts';

export async function renewPool(store: Store, drawing: AutomaticDrawing): Promise<Report> {
  const renewal = await renewActivePool(store, drawing);
  if (renewal.missingLevel !== undefined) return refused(`renew-pool: no puzzle of level ${renewal.missingLevel} in the stock.`);
  return { ok: true, lines: renewal.levels.map(({ level, active, fresh }) => `level ${level}: ${active} active, ${fresh} never active before`) };
}
