import { fail, redirect } from '@sveltejs/kit';
import { zurichDay } from '$lib/server/clock.ts';
import { currentPlay, submitAnswer } from '$lib/server/daily/play.ts';
import { logExplanationView, rate, skipRating, type RatingStepOutcome } from '$lib/server/logging.ts';
import { BLOCKED_PAGE, dailyPage, NOTICES } from '$lib/server/pageData.ts';
import { appClock, appStore, automaticDrawing, serverConfig } from '$lib/server/runtime.ts';
import type { Actions, PageServerLoad } from './$types';

async function playOf(playerId: number, now: Date) {
  return currentPlay(appStore(), { playerId, today: zurichDay(now) }, automaticDrawing(now));
}

function numberField(form: FormData, name: string): number {
  return Number(form.get(name));
}

/** A closed rating step leads to the feedback; a redirect, so a reload of the feedback never sends the rating again. */
function afterRatingStep(outcome: RatingStepOutcome) {
  if (outcome.kind === 'refused') return fail(400, { notice: NOTICES.refused });
  redirect(303, `/?puzzle=${outcome.position}`);
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const now = appClock()();
  if (locals.playerId === undefined) return BLOCKED_PAGE;
  const requested = Number(url.searchParams.get('puzzle'));
  return dailyPage(appStore(), await playOf(locals.playerId, now), {
    requestedPosition: Number.isInteger(requested) && requested > 0 ? requested : undefined,
    siteOrigin: serverConfig().siteOrigin,
    now,
  });
};

export const actions: Actions = {
  answer: async ({ locals, request }) => {
    if (locals.playerId === undefined) return fail(400, { notice: NOTICES.cookiesBlocked });
    const now = appClock()();
    const form = await request.formData();
    const outcome = await submitAnswer(appStore(), await playOf(locals.playerId, now), { puzzleId: numberField(form, 'puzzle'), option: numberField(form, 'option'), at: now });
    if (outcome.kind === 'refused') return fail(400, { notice: NOTICES.refused });
    redirect(303, `/?puzzle=${outcome.position}`);
  },
  explain: async ({ locals, request }) => {
    if (locals.playerId === undefined) return fail(400, { notice: NOTICES.cookiesBlocked });
    const now = appClock()();
    const puzzleId = numberField(await request.formData(), 'puzzle');
    const explanation = await logExplanationView(appStore(), await playOf(locals.playerId, now), { puzzleId, at: now });
    if (explanation === undefined) return fail(400, { notice: NOTICES.refused });
    return { explanation, puzzleId };
  },
  rate: async ({ locals, request }) => {
    if (locals.playerId === undefined) return fail(400, { notice: NOTICES.cookiesBlocked });
    const now = appClock()();
    const form = await request.formData();
    return afterRatingStep(await rate(appStore(), await playOf(locals.playerId, now), { puzzleId: numberField(form, 'puzzle'), value: numberField(form, 'value'), at: now }));
  },
  skip: async ({ locals, request }) => {
    if (locals.playerId === undefined) return fail(400, { notice: NOTICES.cookiesBlocked });
    const now = appClock()();
    return afterRatingStep(await skipRating(appStore(), await playOf(locals.playerId, now), { puzzleId: numberField(await request.formData(), 'puzzle'), at: now }));
  },
};
