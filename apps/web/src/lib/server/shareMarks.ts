/** The parts every share text is made of: one square per puzzle. */

const CORRECT_MARK = '🟩';
const WRONG_MARK = '🟥';

export function markRow(marks: readonly boolean[]): string {
  return marks.map((mark) => (mark ? CORRECT_MARK : WRONG_MARK)).join('');
}
