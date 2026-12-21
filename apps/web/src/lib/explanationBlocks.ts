/** An explanation is plain text: "- " lines become a list, every other line a paragraph (research 8). */

export type ExplanationBlock = { readonly kind: 'paragraph'; readonly text: string } | { readonly kind: 'list'; readonly items: readonly string[] };

const LIST_MARK = '- ';

export function explanationBlocks(text: string): ExplanationBlock[] {
  const blocks: ExplanationBlock[] = [];
  for (const line of text.split('\n').map((raw) => raw.trim()).filter((raw) => raw !== '')) {
    const last = blocks.at(-1);
    if (!line.startsWith(LIST_MARK)) blocks.push({ kind: 'paragraph', text: line });
    else if (last?.kind === 'list') blocks[blocks.length - 1] = { kind: 'list', items: [...last.items, line.slice(LIST_MARK.length)] };
    else blocks.push({ kind: 'list', items: [line.slice(LIST_MARK.length)] });
  }
  return blocks;
}
