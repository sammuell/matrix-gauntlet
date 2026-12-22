import { redirect } from '@sveltejs/kit';
import { zurichDay } from '$lib/server/clock.ts';
import { currentPlay, submitAnswer } from '$lib/server/daily/play.ts';
import { logExplanationView, rate, skipRating, type RatingStepOutcome } from '$lib/server/logging.ts';
import { BLOCKED_PAGE, dailyPage } from '$lib/server/pageData.ts';
import { cookiesBlocked, refused } from '$lib/server/replies.ts';
import { numberField, requestedPosition } from '$lib/server/requests.ts';
import { appClock, appStore, automaticDrawing } from '$lib/server/runtime.ts';
import type { Actions, PageServerLoad } from './$types';

async function playOf(playerId: number, now: Date) {
  return currentPlay(appStore(), { playerId, today: zurichDay(now) }, automaticDrawing(now));
}

/** A closed rating step leads to the feedback; a redirect, so a reload of the feedback never sends the rating again. */
function afterRatingStep(outcome: RatingStepOutcome) {
  if (outcome.kind === 'refused') return refused();
  redirect(303, `/daily?puzzle=${outcome.position}`);
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const now = appClock()();
  if (locals.playerId === undefined) return BLOCKED_PAGE;
  return dailyPage(appStore(), await playOf(locals.playerId, now), {
    requestedPosition: requestedPosition(url),
    siteOrigin: url.origin,
    now,
  });
};

export const actions: Actions = {
  answer: async ({ locals, request }) => {
    if (locals.playerId === undefined) return cookiesBlocked();
    const now = appClock()();
    const form = await request.formData();
    const outcome = await submitAnswer(appStore(), await playOf(locals.playerId, now), { puzzleId: numberField(form, 'puzzle'), option: numberField(form, 'option'), at: now });
    if (outcome.kind === 'refused') return refused();
    redirect(303, `/daily?puzzle=${outcome.position}`);
  },
  explain: async ({ locals, request }) => {
    if (locals.playerId === undefined) return cookiesBlocked();
    const now = appClock()();
    const puzzleId = numberField(await request.formData(), 'puzzle');
    const explanation = await logExplanationView(appStore(), await playOf(locals.playerId, now), { puzzleId, at: now });
    if (explanation === undefined) return refused();
    return { explanation, puzzleId };
  },
  rate: async ({ locals, request }) => {
    if (locals.playerId === undefined) return cookiesBlocked();
    const now = appClock()();
    const form = await request.formData();
    return afterRatingStep(await rate(appStore(), await playOf(locals.playerId, now), { puzzleId: numberField(form, 'puzzle'), value: numberField(form, 'value'), at: now }));
  },
  skip: async ({ locals, request }) => {
    if (locals.playerId === undefined) return cookiesBlocked();
    const now = appClock()();
    return afterRatingStep(await skipRating(appStore(), await playOf(locals.playerId, now), { puzzleId: numberField(await request.formData(), 'puzzle'), at: now }));
  },
};
