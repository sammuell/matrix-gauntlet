# Research: Daily Puzzle Polish

## 1. Sticky instead of fixed

**Decision**: `position: sticky; bottom: 0` on a bar that stays a direct child of `<main>`.

**Rationale**: This is the behavior asked for, without measuring anything: the button keeps its place in the page and
holds at the bottom only while that place is further down. The bar takes its own room in the page, so it hides
nothing at the end, and `body:has(.submit-bar)` with its padding goes. A sticky element stays inside its parent, and
`<main>` holds everything above the button.

**Alternatives**: keep `position: fixed` and switch with script when the page scrolls (measures on every resize and
unfold); a full-height flex column (does not move the button up).

## 2. Line only while stuck

**Decision**: A 1 px sentinel right after the bar, watched by an `IntersectionObserver`. The bar is stuck when the
sentinel is out of view below the screen; `stuck.ts` holds that predicate. The bar always has its padding, white
background and a transparent top border; stuck only colors the border, so nothing shifts.

**Rationale**: Works in all target browsers and follows window height changes and unfolding by itself. A white
background on the white page looks like none, so it can stay always.

**Alternatives**: CSS `scroll-state(stuck)` container queries (not in all target browsers); a `scroll` listener
(more code, misses height changes).

## 3. Width of the bar and the buttons

**Decision**: The bar spans the content column, edge to edge on a phone (negative side margins of the page padding).
Its button fills the column, for Next as for Submit.

**Rationale**: One component, one look, and a full-width bar needs no `100vw` arithmetic, which overflows where a
scrollbar takes room. On a wide desktop window the line now ends with the column.

**Note**: Next is a small button today; the spec does not ask for the wider one. It follows from sharing the bar.

**Focus**: `html:has(.sticky-bar)` sets `scroll-padding-bottom` to the bar's height, so a focused option is not left
behind the stuck bar (WCAG 2.2, 2.4.11).

## 4. Badge

**Decision**: A round 22 px mark, absolutely placed on the card's top right corner, overhanging the card's border
edge by the grid gap. Fill in the marking color, white bold ✓ or ✗, white ring; `aria-hidden`, since the option's
name already says "Your answer" or "Solution".

**Rationale**: Out of the flow, so the letter stays centered. An overhang of the grid gap never reaches a neighbor's
content, and on a 90 px card the badge ends well beside the letter and above the picture.

## 5. No explanation

**Decision**: The page data leaves `explanation` out of the feedback's `parts` for an automatic set; the
`explanation` field and `NO_EXPLANATION` go.

**Rationale**: The parts list already says what the feedback shows; a second field saying "none" repeats it.

**Alternatives**: keep `{ kind: 'none' }` and render nothing (a case without content).

## 6. Next set in the device's time

**Decision**: The server sends the instant of the next Zurich midnight (`nextSetAt`) with the fixed Swiss line. After
mounting, the browser formats the instant with `Intl.DateTimeFormat` in its default locale and time zone.

**Rationale**: Only the browser knows the device's time zone. An instant handles daylight saving on both sides. The
server-rendered Swiss line stays where no script runs, as the share button does already.

**Alternatives**: send the time zone to the server (a new piece of personal data); compute midnight in the browser
(a second home for the day rule of `clock.ts`).
