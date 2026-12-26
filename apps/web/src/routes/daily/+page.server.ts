import { redirect } from '@sveltejs/kit';
import { zurichDay } from '$lib/server/clock.ts';
import { goesOn, saveComment, sentComment, sentText } from '$lib/server/comments.ts';
import { feedbackAddress, nextAddress, resultRedirect } from '$lib/server/daily/dailyRoute.ts';
import { playOn, submitAnswer, type Play } from '$lib/server/daily/play.ts';
import { dailyFeedback } from '$lib/server/feedbackAccess.ts';
import { logExplanationView, rate, skipRating } from '$lib/server/logging.ts';
import { BLOCKED_PAGE, dailyPage } from '$lib/server/pageData.ts';
import { commentReply, cookiesBlocked, refused } from '$lib/server/replies.ts';
import { numberField, requestedDay, requestedPosition } from '$lib/server/requests.ts';
import { appClock, appStore, automaticDrawing } from '$lib/server/runtime.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

/** The play an address asks for, at a time. */
function playAt(playerId: number, url: URL, now: Date): Promise<Play> {
  return playOn(appStore(), { playerId, today: zurichDay(now), requestedDay: requestedDay(url) }, automaticDrawing(now));
}

export const load: PageServerLoad = async ({ locals, url }) => {
  if (locals.playerId === undefined) return BLOCKED_PAGE;
  const now = appClock()();
  const play = await playAt(locals.playerId, url, now);
  const requested = { requestedDay: requestedDay(url), requestedPosition: requestedPosition(url) };
  const resultAddress = resultRedirect(play, requested);
  if (resultAddress !== undefined) redirect(303, resultAddress);
  return dailyPage(appStore(), play, { ...requested, siteOrigin: url.origin, now });
};

/** What a form sends, with the play it acts on. */
interface Sent {
  readonly play: Play;
  readonly form: FormData;
  readonly at: Date;
}

/** A form of the player of a known cookie; without one nothing is stored (FR-040). */
function withPlay<Result>(act: (sent: Sent) => Promise<Result>) {
  return async ({ locals, request, url }: RequestEvent) => {
    if (locals.playerId === undefined) return cookiesBlocked();
    const at = appClock()();
    return act({ play: await playAt(locals.playerId, url, at), form: await request.formData(), at });
  };
}

const puzzleIdOf = (form: FormData): number => numberField(form, 'puzzle');

/** A redirect, so a reload never sends the form again. */
function toFeedback(play: Play, outcome: { readonly kind: 'refused' } | { readonly kind: 'answered' | 'done'; readonly position: number }) {
  if (outcome.kind === 'refused') return refused();
  redirect(303, feedbackAddress(play, outcome.position));
}

const savedComment = ({ play, form, at }: Sent) => saveComment(appStore(), dailyFeedback(play, puzzleIdOf(form)), { comment: sentComment(form), at });

export const actions: Actions = {
  answer: withPlay(async ({ play, form, at }) =>
    toFeedback(play, await submitAnswer(appStore(), play, { puzzleId: puzzleIdOf(form), option: numberField(form, 'option'), at }))),
  explain: withPlay(async ({ play, form, at }) => {
    const puzzleId = puzzleIdOf(form);
    const explanation = await logExplanationView(appStore(), play, { puzzleId, at });
    if (explanation === undefined) return refused();
    return { explanation, puzzleId };
  }),
  comment: withPlay(async (sent) => commentReply(await savedComment(sent))),
  next: withPlay(async (sent) => {
    const outcome = await savedComment(sent);
    if (!goesOn(outcome)) return commentReply(outcome);
    redirect(303, nextAddress(sent.play));
  }),
  rate: withPlay(async ({ play, form, at }) =>
    toFeedback(play, await rate(appStore(), play, { puzzleId: puzzleIdOf(form), value: numberField(form, 'value'), comment: sentText(form), at }))),
  skip: withPlay(async ({ play, form, at }) =>
    toFeedback(play, await skipRating(appStore(), play, { puzzleId: puzzleIdOf(form), comment: sentText(form), at }))),
};
