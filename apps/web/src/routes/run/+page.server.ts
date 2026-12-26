import { redirect } from '@sveltejs/kit';
import { goesOn, saveComment, sentComment, sentText } from '$lib/server/comments.ts';
import { runFeedback } from '$lib/server/feedbackAccess.ts';
import { logRunExplanationView } from '$lib/server/logging.ts';
import { commentReply, cookiesBlocked, refused } from '$lib/server/replies.ts';
import { numberField, requestedPosition } from '$lib/server/requests.ts';
import { BLOCKED_RUN_PAGE, runPage } from '$lib/server/run/runPage.ts';
import { answerRun, closeRunRating, currentRun, endRunEarly, nextPuzzle, startRun, timeOutRun, type RunActionOutcome, type RunState } from '$lib/server/run/runPlay.ts';
import { appClock, appStore, automaticDrawing } from '$lib/server/runtime.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  if (locals.playerId === undefined) return BLOCKED_RUN_PAGE;
  const drawing = automaticDrawing(appClock()());
  return runPage(appStore(), await currentRun(appStore(), locals.playerId, drawing), {
    requestedPosition: requestedPosition(url),
    siteOrigin: url.origin,
    drawing,
  });
};

/** What a form sends, with the run it acts on. */
interface Sent {
  readonly state: RunState;
  readonly form: FormData;
  readonly at: Date;
}

/** A form of the player of a known cookie; without one nothing is stored (FR-040 of slice 2). */
function withRun<Result>(act: (sent: Sent) => Promise<Result>) {
  return async ({ locals, request }: RequestEvent) => {
    if (locals.playerId === undefined) return cookiesBlocked();
    const at = appClock()();
    const state = await currentRun(appStore(), locals.playerId, automaticDrawing(at));
    return act({ state, form: await request.formData(), at });
  };
}

const puzzleIdOf = (form: FormData): number => numberField(form, 'puzzle');

/** A redirect, so a reload never sends the form again. */
function follow(outcome: RunActionOutcome, address: (position: number) => string) {
  if (outcome.kind === 'refused') return refused();
  redirect(303, address(outcome.position));
}

const toRun = () => '/run';
const toFeedback = (position: number) => `/run?puzzle=${position}`;

const savedComment = ({ state, form, at }: Sent) => saveComment(appStore(), runFeedback(state, puzzleIdOf(form)), { comment: sentComment(form), at });

export const actions: Actions = {
  start: async ({ locals }) => {
    if (locals.playerId === undefined) return cookiesBlocked();
    await startRun(appStore(), locals.playerId, automaticDrawing(appClock()()));
    redirect(303, '/run');
  },
  answer: withRun(async ({ state, form, at }) =>
    follow(await answerRun(appStore(), state, { puzzleId: puzzleIdOf(form), option: numberField(form, 'option'), at }), toRun)),
  timeout: withRun(async ({ state, form, at }) => follow(await timeOutRun(appStore(), state, { puzzleId: puzzleIdOf(form), at }), toRun)),
  rate: withRun(async ({ state, form, at }) =>
    follow(await closeRunRating(appStore(), state, { puzzleId: puzzleIdOf(form), value: numberField(form, 'value'), comment: sentText(form), at }), toFeedback)),
  skip: withRun(async ({ state, form, at }) =>
    follow(await closeRunRating(appStore(), state, { puzzleId: puzzleIdOf(form), value: undefined, comment: sentText(form), at }), toFeedback)),
  end: withRun(async ({ state, at }) => {
    await endRunEarly(appStore(), state, at);
    redirect(303, '/run');
  }),
  explain: withRun(async ({ state, form, at }) => {
    const puzzleId = puzzleIdOf(form);
    const explanation = await logRunExplanationView(appStore(), state, { puzzleId, at });
    if (explanation === undefined) return refused();
    return { explanation, puzzleId };
  }),
  comment: withRun(async (sent) => commentReply(await savedComment(sent))),
  next: withRun(async (sent) => {
    // Before the next puzzle is served: its time starts only once the comment is safe.
    const outcome = await savedComment(sent);
    if (!goesOn(outcome)) return commentReply(outcome);
    await nextPuzzle(appStore(), sent.state, automaticDrawing(sent.at));
    redirect(303, '/run');
  }),
};
