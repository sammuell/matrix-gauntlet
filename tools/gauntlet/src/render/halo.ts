// The halo: a band of the surface color around a scene element that lies on a filled area of an earlier layer
// (decision H1, the scene's `halo`), drawn by an SVG filter on the element itself. A filter on a group would halo
// only its outer edge, not between an element and the filled area below it.
import { HALO_WIDTH } from '../legibility.ts';
import { WHITE } from './colors.ts';
import { element, type SvgElement } from './svg.ts';

/**
 * How far the filter region reaches past an element's bounding box, which leaves out the stroke: a dot of the
 * smallest radius and a thick outline on the smallest thick shape both keep their halo whole.
 */
const REGION_MARGIN = '-50%';
const REGION_SIZE = '200%';

export function haloFilter(id: string): SvgElement {
  return element('filter', { id, x: REGION_MARGIN, y: REGION_MARGIN, width: REGION_SIZE, height: REGION_SIZE }, [
    element('feMorphology', { in: 'SourceAlpha', operator: 'dilate', radius: HALO_WIDTH, result: 'grown' }),
    element('feFlood', { 'flood-color': WHITE }),
    element('feComposite', { in2: 'grown', operator: 'in' }),
    element('feMerge', {}, [element('feMergeNode'), element('feMergeNode', { in: 'SourceGraphic' })]),
  ]);
}

/** The element drawn with the halo of the SVG. */
export function withHalo(node: SvgElement, haloId: string): SvgElement {
  return { ...node, attributes: { ...node.attributes, filter: `url(#${haloId})` } };
}
