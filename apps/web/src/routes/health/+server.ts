import { json } from '@sveltejs/kit';
import { healthOf } from '$lib/server/health.ts';
import { databasePool } from '$lib/server/runtime.ts';
import { ping } from '$lib/server/store/database.ts';

export async function GET() {
  return json(await healthOf(() => ping(databasePool())));
}
