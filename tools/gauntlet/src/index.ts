/**
 * The library entry: what another package of the workspace (the web app) may use. Everything else is internal and
 * may change without notice. No side effects on import.
 */

export { DEFINITION_FORMAT, readDefinition, type PuzzleDefinition } from './definition.ts';
export { generate, GenerateFailure, type Generated, type GenerateRequest } from './generator/generate.ts';
export { SOLUTION_BLOCK_VERSION, type HiddenFacts, type LayerFacts, type SolutionBlock, type VisibleLine } from './generator/solution.ts';
export { explanationOf } from './explanation/explanation.ts';
export type { Level } from './level.ts';
export { POOL_RECORD_KEYS, poolRecordOf, type PoolRecord } from './pool/poolRecord.ts';
export { layerMatricesOf } from './render/layerMatrices.ts';
export { renderPuzzle, type RenderedPuzzle } from './render/renderPuzzle.ts';
export { renderSolvedMatrix } from './render/solvedMatrix.ts';
