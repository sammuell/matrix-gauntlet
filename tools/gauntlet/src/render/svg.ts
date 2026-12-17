/** A tiny SVG element model and its serializer: the renderer builds plain objects, not DOM nodes. */

/** Numbers are positions and sizes in px; strings are written as given (dash patterns need finer steps). */
export type AttributeValue = string | number;

export interface SvgElement {
  tag: string;
  attributes: Record<string, AttributeValue>;
  children: SvgElement[];
}

/** Decimals of every number attribute: 0.1 px is below what the eye sees and keeps the SVG short. */
const DECIMALS = 1;
const ROUNDING = 10 ** DECIMALS;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

export function element(tag: string, attributes: Record<string, AttributeValue> = {}, children: SvgElement[] = []): SvgElement {
  return { tag, attributes, children };
}

/** A number rounded to 0.1, without a trailing ".0" and never as "-0". */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) throw new Error(`Cannot write ${value} into an SVG`);
  const rounded = Math.round(value * ROUNDING) / ROUNDING;
  return String(rounded === 0 ? 0 : rounded);
}

function escape(text: string): string {
  return text.replace(/[&<>"]/g, (character) => ESCAPES[character] ?? character);
}

function formatValue(value: AttributeValue): string {
  return typeof value === 'number' ? formatNumber(value) : value;
}

/** Attributes in alphabetical order, so the same element always gives the same text and golden SVGs compare exactly. */
function attributesOf(node: SvgElement): string {
  return Object.keys(node.attributes)
    .sort()
    .map((name) => ` ${name}="${escape(formatValue(node.attributes[name] as AttributeValue))}"`)
    .join('');
}

export function serialize(node: SvgElement): string {
  const open = `<${node.tag}${attributesOf(node)}`;
  if (node.children.length === 0) return `${open}/>`;
  return `${open}>${node.children.map(serialize).join('')}</${node.tag}>`;
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** A standalone SVG of fixed size in px, readable as a file and inline in a page. */
export function svgRoot(width: number, height: number, children: SvgElement[]): SvgElement {
  return element('svg', { xmlns: SVG_NAMESPACE, width, height, viewBox: `0 0 ${width} ${height}` }, children);
}
