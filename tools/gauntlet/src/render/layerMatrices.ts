// The layers of a stroke overlay as small matrices of their own, shown with the explanation: no field shows a layer
// alone and no word names its figures. They show the solution, so they never leave before the answer.
import { toPlaces } from '../bits.ts';
import { boxOf, DEFAULT_DIRECTION } from '../generator/fieldGeometry.ts';
import { strokeElements } from '../generator/strokeElements.ts';
import type { LayerFacts, SolutionBlock } from '../generator/solution.ts';
import { isStrokeLayout, layoutOf } from '../layouts.ts';
import { ALL_POSITIONS, samePosition, type Position } from '../matrix.ts';
import type { Picture, Scene } from '../scene.ts';
import { drawMatrix } from './matrix.ts';
import { solutionFrame } from './solvedMatrix.ts';
import { serialize, type SvgElement } from './svg.ts';

/** Small beside the puzzle, large enough that every stroke stays easy to see. */
const LAYER_MATRIX_SIDE = 210;

function pictureOf(layer: LayerFacts, figure: number): Picture {
  const { layout } = layer;
  if (!isStrokeLayout(layout)) throw new RangeError(`${layer.feature}: ${layout} is no stroke layout`);
  return strokeElements({ region: 'whole', box: boxOf('whole', 1, DEFAULT_DIRECTION) }, layoutOf(layout!), toPlaces(figure));
}

function marked(field: SvgElement, position: Position, question: Position): SvgElement {
  return samePosition(position, question) ? { ...field, children: [...field.children, solutionFrame()] } : field;
}

function matrixOf(layer: LayerFacts, matrix: NonNullable<LayerFacts['matrix']>, question: Position): string {
  const fields = matrix.map((row) => row.map((figure) => pictureOf(layer, figure)));
  const scene: Scene = { fields, options: [], separations: [] };
  const drawn = drawMatrix(scene, question, { idPrefix: 'l-', spiralGap: 0 });
  const children = drawn.children.map((field, index) => marked(field, ALL_POSITIONS[index]!, question));
  return serialize({ ...drawn, attributes: { ...drawn.attributes, width: LAYER_MATRIX_SIDE, height: LAYER_MATRIX_SIDE }, children });
}

/** One SVG per layer that holds its figures; none for any other puzzle. */
export function layerMatricesOf(block: SolutionBlock): readonly string[] {
  const { question } = block;
  if (question === undefined) return [];
  return block.layers.flatMap((layer) => (layer.matrix === undefined ? [] : [matrixOf(layer, layer.matrix, question)]));
}
