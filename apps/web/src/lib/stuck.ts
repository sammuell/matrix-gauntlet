/**
 * Whether a bar with `position: sticky; bottom: 0` is held at the bottom of the screen, judged by the sentinel right
 * after it: the sentinel is then out of view below. Out of view above means the player scrolled past the bar's place.
 */
export function isStuck(sentinel: { readonly isIntersecting: boolean; readonly boundingClientRect: { readonly top: number } }): boolean {
  return !sentinel.isIntersecting && sentinel.boundingClientRect.top > 0;
}
