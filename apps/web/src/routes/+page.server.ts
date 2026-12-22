import { appClock, appStore, automaticDrawing } from '$lib/server/runtime.ts';
import { startPage } from '$lib/server/startPage.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => startPage(appStore(), locals.playerId, automaticDrawing(appClock()()));
