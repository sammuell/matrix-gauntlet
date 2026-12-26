// Generated from tools/gauntlet/src by pnpm build. Do not edit by hand.

// src/main.ts
import { randomInt } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join as join3 } from "node:path";
import { fileURLToPath } from "node:url";

// src/bits.ts
function fromPlaces(places) {
  return places.reduce((mask, place) => mask | 1 << place, 0);
}
function toPlaces(mask) {
  const places = [];
  for (let place = 0; mask >> place !== 0; place++) {
    if (hasPlace(mask, place)) places.push(place);
  }
  return places;
}
function hasPlace(mask, place) {
  return (mask >> place & 1) === 1;
}
function popcount(mask) {
  return toPlaces(mask).length;
}
function fullMask(size) {
  return (1 << size) - 1;
}
function complement(mask, size) {
  return ~mask & fullMask(size);
}
function permute(mask, permutation) {
  return fromPlaces(toPlaces(mask).map((place) => imageOf(permutation, place)));
}
function imageOf(permutation, place) {
  const image = permutation[place];
  if (image === void 0) throw new RangeError(`Place ${place} outside the permutation`);
  return image;
}

// src/matrix.ts
var INDICES = [0, 1, 2];
var ALL_POSITIONS = INDICES.flatMap((row) => INDICES.map((column) => ({ row, column })));
var CLASS_BY_DIAGONAL = ["E", "D", "C", "B", "A"];
function toIndex(value) {
  const wrapped = (value % 3 + 3) % 3;
  if (wrapped === 0 || wrapped === 1 || wrapped === 2) return wrapped;
  throw new RangeError(`Not an index: ${value}`);
}
function positionAt(scope, line2, step) {
  switch (scope) {
    case "row":
      return { row: line2, column: step };
    case "column":
      return { row: step, column: line2 };
    case "diagonal":
      return { row: step, column: toIndex(line2 + step) };
    case "antiDiagonal":
      return { row: step, column: toIndex(2 - line2 - step) };
  }
}
function lineAt(scope, line2) {
  return [positionAt(scope, line2, 0), positionAt(scope, line2, 1), positionAt(scope, line2, 2)];
}
function linesOf(scope) {
  return INDICES.map((line2) => lineAt(scope, line2));
}
function samePosition(a, b) {
  return a.row === b.row && a.column === b.column;
}
function locate(scope, position) {
  for (const line2 of INDICES) {
    const step = lineAt(scope, line2).findIndex((candidate) => samePosition(candidate, position));
    if (step >= 0) return { line: line2, step: toIndex(step) };
  }
  throw new RangeError(`Position ${position.row},${position.column} lies on no ${scope}`);
}
function positionInLine(scope, position) {
  return locate(scope, position).step;
}
function fieldClass(position) {
  const fieldClassValue = CLASS_BY_DIAGONAL[position.row + position.column];
  if (fieldClassValue === void 0) throw new RangeError("Position outside the matrix");
  return fieldClassValue;
}
function valueAt(matrix, position) {
  return matrix[position.row][position.column];
}
function mapMatrix(matrix, transform) {
  const row = (r) => [
    transform(matrix[r][0], { row: r, column: 0 }),
    transform(matrix[r][1], { row: r, column: 1 }),
    transform(matrix[r][2], { row: r, column: 2 })
  ];
  return [row(0), row(1), row(2)];
}
function matrixFrom(valueOf) {
  return mapMatrix(
    [
      [null, null, null],
      [null, null, null],
      [null, null, null]
    ],
    (_value, position) => valueOf(position)
  );
}
function lineValues(matrix, line2) {
  return [valueAt(matrix, line2[0]), valueAt(matrix, line2[1]), valueAt(matrix, line2[2])];
}
var SCOPE_WORDS = { row: "row", column: "column", diagonal: "diagonal", antiDiagonal: "anti-diagonal" };
function scopeWord(scope) {
  return SCOPE_WORDS[scope];
}
function isOnLine(line2, position) {
  return line2.some((other) => samePosition(other, position));
}

// src/layouts.ts
var STROKE_LAYOUT_NAMES = ["rays", "squareBlock", "diagonalBox"];
var LAYOUT_NAMES = ["corners4", "edges4", "grid2x2", "grid3x3", "ring8", "halves6", "halves8", "leftRight8", "diagonal8", "antiDiagonal8", ...STROKE_LAYOUT_NAMES];
var PLACE_LAYOUT_NAMES = ["corners4", "edges4", "grid2x2", "grid3x3", "ring8", "halves6"];
var DIVISIONS = ["horizontal", "vertical", "diagonal", "antiDiagonal"];
var SIDE_LAYOUTS = {
  horizontal: "halves8",
  vertical: "leftRight8",
  diagonal: "diagonal8",
  antiDiagonal: "antiDiagonal8"
};
var SYMMETRY_NAMES = [
  "rotate90",
  "rotate180",
  "rotate270",
  "mirrorLeftRight",
  "mirrorTopBottom",
  "mirrorDiagonal",
  "mirrorAntiDiagonal"
];
var THIRD = 1 / 3;
var DIAGONAL_STEP = 0.37;
var D = DIAGONAL_STEP;
var HALF_SQUARE = Math.SQRT1_2;
var RAY_ENDS = [[0, -1], [HALF_SQUARE, -HALF_SQUARE], [1, 0], [HALF_SQUARE, HALF_SQUARE], [0, 1], [-HALF_SQUARE, HALF_SQUARE], [-1, 0], [-HALF_SQUARE, -HALF_SQUARE]];
var BLOCK_EDGES = [
  ...[-1, 0, 1].flatMap((y) => [-1, 0].map((x) => [[x, y], [x + 1, y]])),
  ...[-1, 0].flatMap((y) => [-1, 0, 1].map((x) => [[x, y], [x, y + 1]]))
];
var H = 0.5;
var BOX_LINES = [
  [[-1, -H], [1, -H]],
  [[1, -H], [1, H]],
  [[-1, H], [1, H]],
  [[-1, -H], [-1, H]],
  [[-1, -H], [0, H]],
  [[0, H], [1, -H]],
  [[-1, H], [0, -H]],
  [[0, -H], [1, H]]
];
var range = (from, length) => Array.from({ length }, (_unused, index) => from + index);
function strokeSpec(segments, regions) {
  const points = segments.map(([[x1, y1], [x2, y2]]) => [(x1 + x2) / 2, (y1 + y2) / 2]);
  return { points, regions, spread: "box", segments };
}
var SPECS = {
  rays: strokeSpec(RAY_ENDS.map((end) => [[0, 0], end]), {}),
  squareBlock: strokeSpec(BLOCK_EDGES, { horizontal: range(0, 6), vertical: range(6, 6) }),
  diagonalBox: strokeSpec(BOX_LINES, { sides: range(0, 4), diagonals: range(4, 4) }),
  corners4: { points: [[-1, -1], [1, -1], [1, 1], [-1, 1]], regions: {} },
  edges4: { points: [[0, -1], [1, 0], [0, 1], [-1, 0]], regions: {} },
  grid2x2: {
    points: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    regions: { top: [0, 1], bottom: [2, 3], left: [0, 2], right: [1, 3] }
  },
  grid3x3: {
    points: [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
    regions: {}
  },
  ring8: {
    points: [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]],
    regions: {}
  },
  halves6: {
    points: [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]],
    regions: { top: [0, 1, 2], bottom: [3, 4, 5] }
  },
  halves8: {
    points: [[-1, -1], [-THIRD, -1], [THIRD, -1], [1, -1], [-1, 1], [-THIRD, 1], [THIRD, 1], [1, 1]],
    regions: { top: [0, 1, 2, 3], bottom: [4, 5, 6, 7] },
    divider: [[-1, 0], [1, 0]]
  },
  leftRight8: {
    points: [[-1, -1], [-1, -THIRD], [-1, THIRD], [-1, 1], [1, -1], [1, -THIRD], [1, THIRD], [1, 1]],
    regions: { left: [0, 1, 2, 3], right: [4, 5, 6, 7] },
    divider: [[0, -1], [0, 1]]
  },
  // The line runs from the top left corner of the box to the bottom right one, so in a band it is flatter than 45°.
  diagonal8: {
    points: [[-D, -2 * D], [0, -D], [D, 0], [2 * D, D], [D, 2 * D], [0, D], [-D, 0], [-2 * D, -D]],
    regions: { upper: [0, 1, 2, 3], lower: [4, 5, 6, 7] },
    spread: "box",
    divider: [[-1, -1], [1, 1]]
  },
  // diagonal8 mirrored left to right.
  antiDiagonal8: {
    points: [[D, -2 * D], [0, -D], [-D, 0], [-2 * D, D], [-D, 2 * D], [0, D], [D, 0], [2 * D, -D]],
    regions: { upper: [0, 1, 2, 3], lower: [4, 5, 6, 7] },
    spread: "box",
    divider: [[-1, 1], [1, -1]]
  }
};
var TRANSFORMS = {
  rotate90: ([x, y]) => [-y, x],
  rotate180: ([x, y]) => [-x, -y],
  rotate270: ([x, y]) => [y, -x],
  mirrorLeftRight: ([x, y]) => [-x, y],
  mirrorTopBottom: ([x, y]) => [x, -y],
  mirrorDiagonal: ([x, y]) => [y, x],
  mirrorAntiDiagonal: ([x, y]) => [-y, -x]
};
function samePoint(a, b) {
  return a[0] === b[0] && a[1] === b[1];
}
function samePlace(a, b) {
  return a.length === b.length && a.every((point) => b.some((other) => samePoint(point, other)));
}
function permutationOf(places, transform) {
  const images = places.map((place) => {
    const image = place.map(transform);
    return places.findIndex((other) => samePlace(image, other));
  });
  return images.every((image) => image >= 0) ? images : null;
}
function symmetriesOf(places) {
  return SYMMETRY_NAMES.flatMap((name) => {
    const permutation = permutationOf(places, TRANSFORMS[name]);
    return permutation === null ? [] : [{ name, permutation }];
  });
}
function buildLayout(name) {
  const spec = SPECS[name];
  return {
    name,
    size: spec.points.length,
    points: spec.points,
    regions: spec.regions,
    symmetries: symmetriesOf(spec.segments ?? spec.points.map((point) => [point])),
    spread: spec.spread ?? "cells",
    divider: spec.divider ?? null,
    segments: spec.segments ?? null
  };
}
var LAYOUTS = new Map(LAYOUT_NAMES.map((name) => [name, buildLayout(name)]));
function isLayoutName(value) {
  return typeof value === "string" && LAYOUT_NAMES.includes(value);
}
function isStrokeLayout(name) {
  return name !== null && STROKE_LAYOUT_NAMES.includes(name);
}
function layoutOf(name) {
  return LAYOUTS.get(name) ?? buildLayout(name);
}

// src/countPlaces.ts
var DICE = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
  7: [0, 2, 3, 4, 5, 6, 8],
  8: [0, 1, 2, 3, 5, 6, 7, 8],
  9: [0, 1, 2, 3, 4, 5, 6, 7, 8]
};
var FILL_ORDERS = [
  "topLeftByRow",
  "topLeftByColumn",
  "topRightByRow",
  "topRightByColumn",
  "bottomLeftByRow",
  "bottomLeftByColumn",
  "bottomRightByRow",
  "bottomRightByColumn"
];
var DICE_PLACEMENT = "dice";
var COUNT_PLACEMENTS = [DICE_PLACEMENT, ...FILL_ORDERS];
var GRID_SIDE = 3;
function isCountPlacement(value) {
  return COUNT_PLACEMENTS.includes(value);
}
function startsAtBottom(placement2) {
  return placement2.startsWith("bottom");
}
function fillSequence(order, side2) {
  const line2 = Array.from({ length: side2 }, (_unused, index) => index);
  const rows = order.startsWith("top") ? line2 : [...line2].reverse();
  const columns2 = order.includes("Left") ? line2 : [...line2].reverse();
  const byRow2 = order.endsWith("ByRow");
  return (byRow2 ? rows : columns2).flatMap((outer) => (byRow2 ? columns2 : rows).map((inner) => byRow2 ? outer * side2 + inner : inner * side2 + outer));
}
function placesOf(placement2, count2, side2 = GRID_SIDE) {
  if (placement2 !== DICE_PLACEMENT) return fillSequence(placement2, side2).slice(0, count2);
  if (side2 !== GRID_SIDE) throw new RangeError("Dice patterns need the 3\xD73 grid");
  const places = DICE[count2];
  if (places === void 0) throw new RangeError(`No dice pattern for a count of ${count2}`);
  return places;
}
var SCATTERS = [
  [4, 0, 7, 2, 5, 6, 1, 8, 3],
  [1, 6, 5, 0, 8, 3, 4, 2, 7],
  [3, 2, 8, 7, 0, 4, 6, 5, 1],
  [5, 7, 0, 1, 6, 2, 8, 3, 4],
  [6, 1, 3, 8, 2, 5, 0, 4, 7],
  [8, 3, 1, 4, 7, 0, 2, 6, 5],
  [2, 4, 6, 0, 3, 8, 7, 1, 5],
  [7, 5, 2, 6, 1, 4, 3, 0, 8]
];
var SMALL_SCATTERS = [
  [3, 0, 2, 1],
  [1, 2, 0, 3],
  [2, 1, 3, 0],
  [0, 3, 1, 2],
  [3, 1, 0, 2],
  [1, 3, 2, 0],
  [2, 0, 1, 3],
  [0, 2, 3, 1]
];
function scatteredPlaces(scatter, count2, side2 = GRID_SIDE) {
  const order = (side2 === GRID_SIDE ? SCATTERS : SMALL_SCATTERS)[scatter];
  if (order === void 0) throw new RangeError(`No scattered order ${scatter}`);
  return order.slice(0, count2);
}

// src/generator/pools.ts
var COUNT_PLACES_NOISE = "countPlaces";
var LINE_STYLE_NOISE = "lineStyle";
var SECTOR_POSITION_NOISE = "sectorPosition";
var MIN_NOISE_LINE_STYLES = 2;
var STROKE_WIDTHS = ["thin", "medium", "thick"];
var BASE_STROKE_WIDTH = STROKE_WIDTHS[1];
var FILLS = ["black", "white", "gray"];
var CORNER_SHAPES = ["circle", "teardrop", "lens", "triangle", "square", "pentagon", "hexagon", "heptagon", "octagon"];
var ARROW_SHAPES = ["arrow", "dart"];
var SHAPES = [...CORNER_SHAPES, ...ARROW_SHAPES];
var BASE_SHAPES = ["circle", "teardrop", "lens", "triangle", ...ARROW_SHAPES];
var LAYOUTS2 = PLACE_LAYOUT_NAMES;
var SIZE_GRADES = 4;
var DIRECTIONAL_SHAPES = ["teardrop", "triangle", ...ARROW_SHAPES];
var NOISE_KINDS = [
  { name: "rotationPerShape", carrier: "rotation", rotation: true, needs: null, kind: { type: "cyclic", size: 8 }, attribute: "rotation" },
  { name: "rotationPerField", carrier: "rotation", rotation: true, needs: null, kind: { type: "cyclic", size: 8 }, attribute: "rotation" },
  { name: "size", carrier: "size", rotation: false, needs: null, kind: { type: "ordinal", min: 1, max: SIZE_GRADES }, attribute: null },
  { name: "type", carrier: "type", rotation: false, needs: null, kind: { type: "nominal", values: BASE_SHAPES }, attribute: null },
  { name: SECTOR_POSITION_NOISE, carrier: "sectorStart", rotation: false, needs: "sectors", kind: { type: "cyclic", size: 8 }, attribute: null },
  // Its values are the styles every element of the puzzle has room for (blueprint.fittingLineStyles), not this list.
  { name: LINE_STYLE_NOISE, carrier: "lineStyle", rotation: false, needs: null, kind: { type: "nominal", values: [] }, attribute: null },
  { name: COUNT_PLACES_NOISE, carrier: null, rotation: false, needs: "count", kind: { type: "nominal", values: SCATTERS.map((_order, index) => `scatter${index + 1}`) }, attribute: null }
];

// src/rayPlaces.ts
var RAY_COUNT = 8;
var RAY_DIRECTIONS = ["Clockwise", "Counterclockwise"];
var STARTS = Array.from({ length: RAY_COUNT }, (_unused, index) => index);
var RAY_FILL_ORDERS = STARTS.flatMap((start) => RAY_DIRECTIONS.map((direction) => `rays${start}${direction}`));
function isRayFillOrder(value) {
  return RAY_FILL_ORDERS.includes(value);
}
function raysShown(order, count2, start = Number(order.charAt("rays".length))) {
  const step = order.endsWith("Counterclockwise") ? -1 : 1;
  return STARTS.slice(0, count2).map((index) => (start + step * index + RAY_COUNT) % RAY_COUNT);
}
var RAY_SCATTERS = [
  [0, 3, 6, 1, 4, 7, 2, 5],
  [5, 1, 3, 7, 0, 2, 6, 4],
  [2, 7, 4, 0, 6, 3, 5, 1],
  [6, 4, 1, 3, 7, 5, 0, 2],
  [3, 0, 5, 2, 1, 6, 4, 7],
  [7, 2, 0, 5, 3, 1, 4, 6],
  [1, 6, 3, 5, 2, 4, 7, 0],
  [4, 2, 7, 5, 0, 6, 1, 3]
];
function scatteredRays(scatter, count2) {
  const order = RAY_SCATTERS[scatter];
  if (order === void 0) throw new RangeError(`No scattered order ${scatter}`);
  return order.slice(0, count2);
}

// src/scene.ts
var REGION_DIRECTIONS = ["topToBottom", "leftToRight"];
var PLACE_DISPLAYS = ["guideLines", "faintDots"];
var SECTOR_DIRECTIONS = ["clockwise", "counterclockwise"];
function isSectorDirection(value) {
  return SECTOR_DIRECTIONS.some((direction) => direction === value);
}

// src/level.ts
var MIN_LEVEL = 1;
var MAX_LEVEL = 10;
var ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
function isLevel(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= MIN_LEVEL && value <= MAX_LEVEL;
}
function levelFrom(value) {
  if (isLevel(value)) return value;
  throw new RangeError(`Not a level: ${value}`);
}
function toRoman(level2) {
  return ROMAN[level2 - 1] ?? String(level2);
}

// src/rules/descriptionLength.ts
var SCOPE_EXTRA_DESCRIPTION_LENGTH = { row: 0, column: 0, diagonal: 2, antiDiagonal: 2, matrix: 0 };
var DERIVED_VIEW_DESCRIPTION_LENGTH = 1;
var MAX_OFFSET = 3;
var BASIC = {
  constant: { descriptionLength: 1 },
  latin: { descriptionLength: 2 },
  distributeThree: { descriptionLength: 3 },
  allDifferent: { descriptionLength: 4 }
};
var PROGRESSION = {
  bothDirections: { descriptionLength: 1 },
  freeStart: { descriptionLength: 2 },
  stepByLine: { descriptionLength: 4 },
  variableStep: { descriptionLength: 4 },
  sequence: { descriptionLength: 5 }
};
var MAX_SPIRAL_STEP = 2;
var EMPTY_VALUE = "empty";
var ARITHMETIC = {
  absoluteDifference: { descriptionLength: 3 },
  constantSum: { descriptionLength: 3 }
};
function linearDescriptionLength(a, b) {
  if (a === 1 && b === 1) return 2;
  if (a + b === 0) return 3;
  if (a === 0 || b === 0) return a + b > 0 ? 3 : 5;
  return 5;
}
var SET_RULES = {
  symmetryStep: { descriptionLength: 2 },
  inversion: { descriptionLength: 2 },
  postProcessing: { descriptionLength: 2 }
};
var SYMBOL_RULES = {
  sum: { descriptionLength: 3 },
  difference: { descriptionLength: 4 },
  postProcessing: { descriptionLength: 2 }
};
var SIDE_RULES = {
  sum: { descriptionLength: 3 },
  difference: { descriptionLength: 4 },
  swapSides: { descriptionLength: 2 }
};

// src/rules/id.ts
var RULE_SCOPES = ["row", "column", "diagonal", "antiDiagonal", "matrix"];
var ID_PATTERN = /^([A-Za-z]+)(?:\(([^()]*)\))?\/([A-Za-z]+)$/;
var INTEGER_PATTERN = /^-?\d+$/;
function formatRuleId(id) {
  const params = Object.keys(id.params).sort().map((key) => `${key}=${String(id.params[key])}`).join(",");
  return params === "" ? `${id.family}/${id.scope}` : `${id.family}(${params})/${id.scope}`;
}
function parseRuleId(text) {
  const match = ID_PATTERN.exec(text);
  if (match === null) throw new SyntaxError(`Malformed rule id "${text}"`);
  const [, family = "", params = "", scope = ""] = match;
  return { family, params: parseParams(params, text), scope: parseScope(scope, text) };
}
function parseScope(scope, text) {
  const found = RULE_SCOPES.find((candidate) => candidate === scope);
  if (found === void 0) throw new SyntaxError(`Unknown scope "${scope}" in rule id "${text}"`);
  return found;
}
function parseParams(params, text) {
  if (params === "") return {};
  return Object.fromEntries(params.split(",").map((pair) => parseParam(pair, text)));
}
function parseParam(pair, text) {
  const [key, value, ...rest2] = pair.split("=");
  if (key === void 0 || key === "" || value === void 0 || value === "" || rest2.length > 0) {
    throw new SyntaxError(`Malformed parameter "${pair}" in rule id "${text}"`);
  }
  return [key, INTEGER_PATTERN.test(value) ? Number(value) : value];
}

// src/symbols.ts
var SYMBOL_BASE = 3;
function fromDigits(digits) {
  return digits.reduceRight((value, digit) => value * SYMBOL_BASE + digit, 0);
}
function toDigits(value, places) {
  return Array.from({ length: places }, (_unused, place) => Math.floor(value / SYMBOL_BASE ** place) % SYMBOL_BASE);
}
function symbolDomainSize(places) {
  return SYMBOL_BASE ** places;
}
function combineDigits(first, second, places, combine) {
  const a = toDigits(first, places);
  const b = toDigits(second, places);
  return fromDigits(a.map((digit, place) => combine(digit, b[place] ?? 0)));
}
function permuteDigits(value, permutation) {
  const digits = toDigits(value, permutation.length);
  const moved = new Array(permutation.length).fill(0);
  digits.forEach((digit, place) => {
    const target = permutation[place];
    if (target !== void 0) moved[target] = digit;
  });
  return fromDigits(moved);
}
function placesWith(value, places, accept) {
  return toDigits(value, places).reduce((mask, digit, place) => accept(digit) ? mask | 1 << place : mask, 0);
}

// src/reader.ts
var ProblemList = class {
  problems = [];
  add(path, message) {
    this.problems.push(`${path}: ${message}`);
  }
  get all() {
    return this.problems;
  }
};
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readObject(value, path, problems) {
  if (isObject(value)) return value;
  problems.add(path, "expected an object");
  return void 0;
}
function readArray(value, path, problems) {
  if (Array.isArray(value)) return value;
  problems.add(path, "expected a list");
  return void 0;
}
function readString(value, path, problems) {
  if (typeof value === "string" && value !== "") return value;
  problems.add(path, "expected a non-empty text");
  return void 0;
}
function readInteger(value, path, problems) {
  if (typeof value === "number" && Number.isInteger(value)) return value;
  problems.add(path, "expected a whole number");
  return void 0;
}
function readStringList(value, path, problems) {
  const list = readArray(value, path, problems);
  if (list === void 0) return void 0;
  const strings = list.map((item, index) => readString(item, `${path}[${index}]`, problems));
  return strings.every((item) => item !== void 0) ? strings : void 0;
}
function readEach(value, path, problems, read) {
  const list = readArray(value, path, problems);
  if (list === void 0) return void 0;
  const items = [];
  let complete2 = true;
  list.forEach((item, index) => {
    const result = read(item, `${path}[${index}]`);
    if (result === void 0) complete2 = false;
    else items.push(result);
  });
  return complete2 ? items : void 0;
}

// src/optional.ts
function definedOnly(fields) {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== void 0));
}
function mapDefined(value, convert) {
  return value === void 0 ? void 0 : convert(value);
}

// src/model.ts
var isPlacement = (value) => isCountPlacement(value) || isRayFillOrder(value);
var CLOCKWISE = "clockwise";
var SPIRAL_ENDS = ["inner", "outer"];
function isSpiralEnd(value) {
  return SPIRAL_ENDS.some((end) => end === value);
}
var PuzzleFormatError = class extends Error {
  problems;
  constructor(problems) {
    super(`Invalid puzzle file:
${problems.map((problem) => `- ${problem}`).join("\n")}`);
    this.name = "PuzzleFormatError";
    this.problems = problems;
  }
};
var ROLES = ["layer", "constant", "noise"];
function loadPuzzle(raw) {
  const problems = new ProblemList();
  const puzzle = readPuzzle(raw, problems);
  if (puzzle === void 0 || problems.all.length > 0) throw new PuzzleFormatError(problems.all);
  return puzzle;
}
function optionValue(option, featureName) {
  const value = option?.get(featureName);
  if (value === void 0) throw new RangeError(`Option has no value for ${featureName}`);
  return value;
}
function readPuzzle(raw, problems) {
  const object = readObject(raw, "puzzle", problems);
  if (object === void 0) return void 0;
  const level2 = readLevel(object["level"], problems);
  const features = readEach(object["features"], "features", problems, (item, path) => readFeature(item, path, problems));
  const question = readPosition(object["question"], "question", problems);
  const hidden = readHidden(object["hidden"], question, problems);
  const options2 = features === void 0 ? void 0 : readOptions(object["options"], features, problems);
  const answer = readAnswer(object["answer"], options2, problems);
  const history2 = readHistory(object["history"], problems);
  const lineStyle = object["lineStyle"] === void 0 ? void 0 : readString(object["lineStyle"], "lineStyle", problems);
  if (level2 === void 0 || features === void 0 || question === void 0) return void 0;
  if (hidden === void 0 || options2 === void 0 || answer === void 0 || history2 === void 0) return void 0;
  return { level: level2, features, hidden, question, options: options2, answer, history: history2, ...definedOnly({ lineStyle }) };
}
function readLevel(value, problems) {
  if (isLevel(value)) return value;
  problems.add("level", "expected a level from 1 to 10");
  return void 0;
}
function readIndex(value, path, problems) {
  if (value === 0 || value === 1 || value === 2) return value;
  problems.add(path, "expected 0, 1 or 2");
  return void 0;
}
function readPosition(value, path, problems) {
  const object = readObject(value, path, problems);
  if (object === void 0) return void 0;
  const row = readIndex(object["row"], `${path}.row`, problems);
  const column = readIndex(object["column"], `${path}.column`, problems);
  return row === void 0 || column === void 0 ? void 0 : { row, column };
}
function readHidden(value, question, problems) {
  const hidden = readEach(value, "hidden", problems, (item, path) => readPosition(item, path, problems));
  if (hidden === void 0) return void 0;
  if (question !== void 0 && hidden.some((position) => samePosition(position, question))) {
    problems.add("hidden", 'the "?" field cannot be hidden');
  }
  hidden.forEach((position, index) => {
    if (hidden.findIndex((other) => samePosition(other, position)) < index) {
      problems.add("hidden", `field ${position.row},${position.column} is listed twice`);
    }
  });
  return hidden;
}
function readFeature(value, path, problems) {
  const object = readObject(value, path, problems);
  if (object === void 0) return void 0;
  const name = readString(object["name"], `${path}.name`, problems);
  const kind = readKind(object["kind"], `${path}.kind`, problems);
  const role = readRole(object["role"], `${path}.role`, problems);
  const rule = role === void 0 ? void 0 : readRule(object["rule"], role, `${path}.rule`, problems);
  const attribute = object["attribute"] === void 0 ? null : readString(object["attribute"], `${path}.attribute`, problems);
  const values = kind === void 0 ? void 0 : readMatrix(object["values"], kind, `${path}.values`, problems);
  if (name === void 0 || kind === void 0 || role === void 0 || rule === void 0) return void 0;
  const variants = object["variants"] === void 0 ? null : readInteger(object["variants"], `${path}.variants`, problems);
  if (attribute === void 0 || values === void 0 || variants === void 0) return void 0;
  if (variants !== null && variants < 1) problems.add(`${path}.variants`, "expected at least 1 plausible value");
  const placement2 = object["placement"];
  if (placement2 !== void 0 && !isPlacement(placement2)) problems.add(`${path}.placement`, `expected one of ${COUNT_PLACEMENTS.join(", ")} or a ray fill order such as rays0Clockwise`);
  const sectorFill = readSectorSetup(object["sectorFill"], `${path}.sectorFill`, problems);
  const shapes = readShapes(object["shapes"], `${path}.shapes`, problems);
  const end = object["end"];
  if (end !== void 0 && end !== "outer") problems.add(`${path}.end`, 'expected "outer"');
  return {
    name,
    kind: markEmptyUse(kind, values),
    role,
    rule,
    attribute,
    variants,
    values,
    ...isPlacement(placement2) ? { placement: placement2 } : {},
    ...definedOnly({ sectorFill, shapes }),
    ...end === "outer" ? { end } : {}
  };
}
function readShapes(value, path, problems) {
  if (value === void 0) return void 0;
  const shapes = readStringList(value, path, problems);
  const unknown = shapes?.filter((shape) => !SHAPES.includes(shape)) ?? [];
  if (unknown.length > 0) problems.add(path, `unknown shape ${unknown.map((shape) => `"${shape}"`).join(", ")}`);
  return unknown.length > 0 ? void 0 : shapes;
}
function readSectorSetup(value, path, problems) {
  if (value === void 0) return void 0;
  const object = readObject(value, path, problems);
  if (object === void 0) return void 0;
  const pieces = readInteger(object["pieces"], `${path}.pieces`, problems);
  const throughCorners = object["throughCorners"];
  if (typeof throughCorners !== "boolean") problems.add(`${path}.throughCorners`, "expected true or false");
  const filled = object["filled"] === void 0 ? void 0 : readInteger(object["filled"], `${path}.filled`, problems);
  const direction = object["direction"] ?? CLOCKWISE;
  if (!isSectorDirection(direction)) problems.add(`${path}.direction`, `expected one of ${SECTOR_DIRECTIONS.join(", ")}`);
  if (pieces === void 0 || typeof throughCorners !== "boolean" || !isSectorDirection(direction)) return void 0;
  return { pieces, throughCorners, direction, ...definedOnly({ filled }) };
}
function markEmptyUse(kind, values) {
  if (kind.type !== "nominal") return kind;
  const index = kind.values.indexOf(EMPTY_VALUE);
  if (index < 0) return kind;
  return { ...kind, usesEmpty: values.flat().includes(index) };
}
function readRole(value, path, problems) {
  const role = ROLES.find((candidate) => candidate === value);
  if (role === void 0) problems.add(path, 'expected "layer", "constant" or "noise"');
  return role;
}
function readRule(value, role, path, problems) {
  if (role === "noise") {
    if (value !== void 0) problems.add(path, "noise follows no rule");
    return null;
  }
  if (value === void 0) {
    problems.add(path, `a ${role} needs a rule`);
    return void 0;
  }
  const text = readString(value, path, problems);
  if (text === void 0) return void 0;
  try {
    return parseRuleId(text);
  } catch (error) {
    problems.add(path, error instanceof Error ? error.message : String(error));
    return void 0;
  }
}
function readKind(value, path, problems) {
  const object = readObject(value, path, problems);
  if (object === void 0) return void 0;
  switch (object["type"]) {
    case "nominal":
      return readNominalKind(object, path, problems);
    case "ordinal":
      return readOrdinalKind(object, path, problems);
    case "cyclic":
      return readCyclicKind(object, path, problems);
    case "placeset":
    case "symbols":
      return readLayoutKind(object["type"], object, path, problems);
    case "sides":
      return readSidesKind(object, path, problems);
    default:
      problems.add(`${path}.type`, 'expected "nominal", "ordinal", "cyclic", "placeset", "symbols" or "sides"');
      return void 0;
  }
}
function readNominalKind(object, path, problems) {
  const values = readStringList(object["values"], `${path}.values`, problems);
  return values === void 0 ? void 0 : { type: "nominal", values };
}
function readOrdinalKind(object, path, problems) {
  const min = readInteger(object["min"], `${path}.min`, problems);
  const max = readInteger(object["max"], `${path}.max`, problems);
  if (min === void 0 || max === void 0) return void 0;
  if (min > max) problems.add(path, "min is larger than max");
  return { type: "ordinal", min, max };
}
function readCyclicKind(object, path, problems) {
  const size = readInteger(object["size"], `${path}.size`, problems);
  return size === void 0 ? void 0 : { type: "cyclic", size };
}
function readSidesKind(object, path, problems) {
  const capacity = readInteger(object["capacity"], `${path}.capacity`, problems);
  if (capacity === void 0) return void 0;
  if (capacity < 1) {
    problems.add(`${path}.capacity`, "expected a capacity of at least 1 element per side");
    return void 0;
  }
  return { type: "sides", capacity };
}
function readLayoutKind(type, object, path, problems) {
  const layout = object["layout"];
  if (!isLayoutName(layout)) problems.add(`${path}.layout`, `unknown layout ${JSON.stringify(layout)}`);
  else if (type === "symbols" && isStrokeLayout(layout)) problems.add(`${path}.layout`, "symbols sit on places, not on strokes");
  else return { type, layout };
  return void 0;
}
function readValue(value, kind, path, problems) {
  switch (kind.type) {
    case "nominal":
      return readNominalValue(value, kind.values, path, problems);
    case "placeset":
      return readPlaces(value, path, problems);
    case "symbols":
      return readSymbols(value, layoutOf(kind.layout).size, path, problems);
    case "ordinal":
    case "cyclic":
    case "sides":
      return readInteger(value, path, problems);
  }
}
function readSymbols(value, places, path, problems) {
  const digits = readEach(value, path, problems, (item, itemPath) => readInteger(item, itemPath, problems));
  if (digits === void 0) return void 0;
  if (digits.length !== places) {
    problems.add(path, `expected a symbol for each of ${places} places, found ${digits.length}`);
    return void 0;
  }
  if (digits.some((digit) => digit < 0 || digit >= SYMBOL_BASE)) {
    problems.add(path, "expected 0, 1 or 2 on each place");
    return void 0;
  }
  return fromDigits(digits);
}
function readNominalValue(value, names, path, problems) {
  const index = names.findIndex((name) => name === value);
  if (index >= 0) return index;
  problems.add(path, `unknown value ${JSON.stringify(value)}`);
  return void 0;
}
function readPlaces(value, path, problems) {
  const places = readEach(value, path, problems, (item, itemPath) => readInteger(item, itemPath, problems));
  return places === void 0 ? void 0 : fromPlaces(places);
}
function readMatrix(value, kind, path, problems) {
  const rows = readArray(value, path, problems);
  if (rows === void 0) return void 0;
  if (rows.length !== 3) {
    problems.add(path, "expected 3 rows");
    return void 0;
  }
  const [first, second, third] = rows.map((row, index) => readRow(row, kind, `${path}[${index}]`, problems));
  return first === void 0 || second === void 0 || third === void 0 ? void 0 : [first, second, third];
}
function readRow(value, kind, path, problems) {
  const fields = readArray(value, path, problems);
  if (fields === void 0) return void 0;
  if (fields.length !== 3) {
    problems.add(path, "expected 3 fields");
    return void 0;
  }
  const [a, b, c] = fields.map((field, index) => readValue(field, kind, `${path}[${index}]`, problems));
  return a === void 0 || b === void 0 || c === void 0 ? void 0 : [a, b, c];
}
function readOptions(value, features, problems) {
  return readEach(value, "options", problems, (item, path) => readOption(item, features, path, problems));
}
function readOption(value, features, path, problems) {
  const object = readObject(value, path, problems);
  if (object === void 0) return void 0;
  const entries = features.map((feature) => {
    const featurePath = `${path}.${feature.name}`;
    const raw = object[feature.name];
    if (raw === void 0) problems.add(featurePath, "missing");
    return [feature.name, raw === void 0 ? void 0 : readValue(raw, feature.kind, featurePath, problems)];
  });
  const complete2 = entries.filter((entry) => entry[1] !== void 0);
  return complete2.length === entries.length ? new Map(complete2) : void 0;
}
function readAnswer(value, options2, problems) {
  const isIndex2 = typeof value === "number" && Number.isInteger(value) && value >= 0;
  if (isIndex2 && (options2 === void 0 || value < options2.length)) return value;
  problems.add("answer", "expected an option index");
  return void 0;
}
function readHistory(value, problems) {
  if (value === void 0 || value === null) return null;
  if (!isObject(value)) {
    problems.add("history", "expected an object");
    return void 0;
  }
  const question = readPosition(value["question"], "history.question", problems);
  const rules = readStringList(value["rules"], "history.rules", problems);
  if (question === void 0 || rules === void 0) return void 0;
  return { question, rules };
}

// src/strokeFigures.ts
var STROKE_OPERATIONS = ["or", "and", "xor", "firstErasedBySecond", "secondErasedByFirst"];
var TOGGLED_STROKES = 3;
var STROKE_FIGURE_OPTIONS = 2 ** TOGGLED_STROKES;
function isStrokeFigure(carrier2, layout) {
  return carrier2 === "places" && isStrokeLayout(layout);
}
function isStrokeFeature(kind) {
  return kind.type === "placeset" && isStrokeLayout(kind.layout);
}
function layoutTakes(layout, rule) {
  if (!isStrokeLayout(layout)) return true;
  const { family, params, scope } = rule.id;
  return (scope === "row" || scope === "column") && family === "setOperation" && STROKE_OPERATIONS.includes(String(params["op"])) && params["post"] === void 0;
}
var MOST_STROKES = 3;
var MOST_STROKES_OF_A_FIELD = { rays: 6, squareBlock: 7, diagonalBox: 6 };
var MOST_EMPTY_FIELDS = 2;
var FIGURES_PER_LAYER = 3;
var EPSILON = 1e-9;
function side([ox, oy], [ax, ay], [bx, by]) {
  const cross = (ax - ox) * (by - oy) - (ay - oy) * (bx - ox);
  return Math.abs(cross) < EPSILON ? 0 : Math.sign(cross);
}
function within([x, y], [[x1, y1], [x2, y2]]) {
  return Math.min(x1, x2) - EPSILON <= x && x <= Math.max(x1, x2) + EPSILON && Math.min(y1, y2) - EPSILON <= y && y <= Math.max(y1, y2) + EPSILON;
}
function meet(a, b) {
  const sides = [[b, a[0]], [b, a[1]], [a, b[0]], [a, b[1]]].map(([line2, point]) => {
    const [from, to] = line2;
    return { at: side(from, to, point), touches: within(point, line2) };
  });
  const [first = 0, second = 0, third = 0, fourth = 0] = sides.map(({ at: at2 }) => at2);
  return first * second < 0 && third * fourth < 0 || sides.some(({ at: at2, touches }) => at2 === 0 && touches);
}
function isConnected(layout, strokes) {
  const segments = strokes.map((stroke) => layout.segments?.[stroke]);
  const reached = /* @__PURE__ */ new Set([0]);
  for (const from of reached) {
    for (const [to, segment] of segments.entries()) if (meet(segments[from], segment)) reached.add(to);
  }
  return reached.size === segments.length;
}
function isMirrored(layout, strokes) {
  return layout.symmetries.some(({ name, permutation }) => name.startsWith("mirror") && strokes.every((stroke) => strokes.includes(permutation[stroke] ?? -1)));
}
function readsAsOne(layout, strokes) {
  if (strokes.length < 2) return true;
  if (layout.name === "rays") return isMirrored(layout, strokes);
  return isConnected(layout, strokes) || strokes.length === 2 && isMirrored(layout, strokes);
}
function subsetsOf(count2, size, from = 0) {
  if (size === 0) return [[]];
  return Array.from({ length: count2 - from }, (_unused, index) => from + index).flatMap((first) => subsetsOf(count2, size - 1, first + 1).map((rest2) => [first, ...rest2]));
}
var catalogs = /* @__PURE__ */ new Map();
function figureCatalog(name) {
  const known = catalogs.get(name);
  if (known !== void 0) return known;
  const layout = layoutOf(name);
  const sizes = Array.from({ length: MOST_STROKES + 1 }, (_unused, size) => subsetsOf(layout.size, size).filter((strokes) => readsAsOne(layout, strokes)).map(fromPlaces));
  catalogs.set(name, sizes);
  return sizes;
}
function drawFigures(random, name) {
  const sizes = figureCatalog(name);
  const drawn = [];
  while (drawn.length < FIGURES_PER_LAYER) {
    const figure = random.pick(random.pick(sizes));
    if (!drawn.includes(figure)) drawn.push(figure);
  }
  return drawn;
}
function isOverlayRule({ family, scope }) {
  return family === "latin" || family === "constant" && (scope === "row" || scope === "column");
}
function combines(first, second) {
  if (!isOverlayRule(first) || !isOverlayRule(second)) return false;
  if (first.family !== second.family) return true;
  return first.family === "latin" ? first.params["orientation"] !== second.params["orientation"] : first.scope !== second.scope;
}
function figureIndexOf({ family, params, scope }) {
  if (family === "constant") return scope === "row" ? ({ row }) => row : ({ column }) => column;
  return params["orientation"] === "rising" ? ({ row, column }) => (row + column) % 3 : ({ row, column }) => (row - column + 3) % 3;
}
function isStrokeOverlay(features) {
  const [first, second, ...more] = features.filter((feature) => feature.role === "layer");
  if (first === void 0 || second === void 0 || more.length > 0) return false;
  const [a, b] = [first.kind, second.kind];
  if (a.type !== "placeset" || b.type !== "placeset" || a.layout !== b.layout || !isStrokeLayout(a.layout)) return false;
  return first.rule !== null && second.rule !== null && combines(first.rule, second.rule);
}

// src/derived.ts
var TOTAL_ELEMENTS_VIEW = "elements";
function viewsOf(puzzle) {
  const placesets = puzzle.features.filter((feature) => feature.kind.type === "placeset");
  return [
    ...puzzle.features.map(featureView),
    ...placesets.flatMap(countViews),
    ...puzzle.features.flatMap(symbolViews),
    ...puzzle.features.flatMap(sideViews),
    ...strokeViews(puzzle.features),
    ...unionViews(puzzle.features),
    ...combinedSideViews(puzzle.features.filter((feature) => feature.kind.type === "sides")),
    ...placesets.length >= 2 ? [totalView(placesets)] : []
  ];
}
function featureView(feature) {
  return {
    name: feature.name,
    sources: [feature.name],
    kind: feature.kind,
    attribute: feature.attribute,
    extraDescriptionLength: 0,
    values: feature.values,
    valueOfOption: (option) => optionValue(option, feature.name)
  };
}
function placeCount(feature) {
  return feature.kind.type === "placeset" ? layoutOf(feature.kind.layout).size : 0;
}
function derivedView(source, { suffix, max }, map) {
  return viewWithKind(source, { suffix, kind: { type: "ordinal", min: 0, max } }, map);
}
function viewWithKind(source, { suffix, kind }, map) {
  return {
    name: `${source.name}.${suffix}`,
    sources: source.sources,
    kind,
    attribute: null,
    extraDescriptionLength: DERIVED_VIEW_DESCRIPTION_LENGTH,
    values: mapMatrix(source.values, map),
    valueOfOption: (option) => map(source.valueOfOption(option))
  };
}
function countViews(feature) {
  return feature.kind.type === "placeset" ? placeCountViews(featureView(feature)) : [];
}
function placeCountViews(view2) {
  if (view2.kind.type !== "placeset") return [];
  const { size, regions } = layoutOf(view2.kind.layout);
  return [
    derivedView(view2, { suffix: "count", max: size }, popcount),
    ...Object.entries(regions).map(([region, places]) => {
      const regionMask = places.reduce((mask, place) => mask | 1 << place, 0);
      return derivedView(view2, { suffix: region, max: places.length }, (mask) => popcount(mask & regionMask));
    })
  ];
}
var UNION_VIEW = "union";
function unionViews(features) {
  if (!isStrokeOverlay(features)) return [];
  const layers = features.filter((feature) => feature.role === "layer");
  const sum = (valueOf) => layers.reduce((strokes, feature) => strokes | valueOf(feature), 0);
  const union = {
    name: UNION_VIEW,
    sources: layers.map((feature) => feature.name),
    kind: layers[0].kind,
    attribute: null,
    extraDescriptionLength: 0,
    values: matrixFrom((position) => sum((feature) => valueAt(feature.values, position))),
    valueOfOption: (option) => sum((feature) => optionValue(option, feature.name))
  };
  return [union, ...placeCountViews(union)];
}
function totalView(features) {
  const total = (valueOf) => features.reduce((sum, feature) => sum + popcount(valueOf(feature)), 0);
  const values = matrixFrom((position) => total((feature) => valueAt(feature.values, position)));
  return {
    name: TOTAL_ELEMENTS_VIEW,
    sources: features.map((feature) => feature.name),
    kind: { type: "ordinal", min: 0, max: features.reduce((sum, feature) => sum + placeCount(feature), 0) },
    attribute: null,
    extraDescriptionLength: DERIVED_VIEW_DESCRIPTION_LENGTH,
    values,
    valueOfOption: (option) => total((feature) => optionValue(option, feature.name))
  };
}
function symbolViews(feature) {
  if (feature.kind.type !== "symbols") return [];
  const layout = feature.kind.layout;
  const size = layoutOf(layout).size;
  const places = (accept) => (value) => placesWith(value, size, accept);
  const placeset = { type: "placeset", layout };
  return [
    viewWithKind(featureView(feature), { suffix: "ones", kind: placeset }, places((digit) => digit === 1)),
    viewWithKind(featureView(feature), { suffix: "twos", kind: placeset }, places((digit) => digit === 2)),
    viewWithKind(featureView(feature), { suffix: "occupied", kind: placeset }, places((digit) => digit > 0)),
    derivedView(featureView(feature), { suffix: "count", max: size }, (value) => popcount(placesWith(value, size, (digit) => digit > 0))),
    derivedView(featureView(feature), { suffix: "sum", max: size * (SYMBOL_BASE - 1) }, (value) => toDigits(value, size).reduce((sum, digit) => sum + digit, 0))
  ];
}
var plusSide = (net) => Math.max(net, 0);
var minusSide = (net) => Math.max(-net, 0);
function sideViews(feature) {
  if (feature.kind.type !== "sides") return [];
  const capacity = feature.kind.capacity;
  return [
    derivedView(featureView(feature), { suffix: "plus", max: capacity }, plusSide),
    derivedView(featureView(feature), { suffix: "minus", max: capacity }, minusSide),
    derivedView(featureView(feature), { suffix: "count", max: capacity }, Math.abs)
  ];
}
function playerValueOf(feature, value) {
  return feature.end === "outer" && feature.kind.type === "ordinal" ? feature.kind.max - value + 1 : value;
}
var SPIRAL = "spiral";
function twoEndsOf(features) {
  const ends = features.filter((feature) => feature.role === "layer" && feature.attribute === SPIRAL);
  const inner = ends.find((feature) => feature.end !== "outer");
  const outer = ends.find((feature) => feature.end === "outer");
  return inner === void 0 || outer === void 0 ? void 0 : { inner, outer };
}
function strokeViews(features) {
  const ends = twoEndsOf(features);
  if (ends !== void 0) return [betweenView(ends)];
  return features.flatMap((feature) => {
    if (feature.end !== "outer" || feature.kind.type !== "ordinal") return [];
    const view2 = viewWithKind(featureView(feature), { suffix: "strokes", kind: feature.kind }, (value) => playerValueOf(feature, value));
    return [{ ...view2, attribute: feature.attribute, extraDescriptionLength: 0 }];
  });
}
function betweenView({ inner, outer }) {
  const strokes = (valueOf) => valueOf(inner) - valueOf(outer) + 1;
  return {
    name: `${inner.name}.strokes`,
    sources: [inner.name, outer.name],
    kind: inner.kind,
    attribute: inner.attribute,
    extraDescriptionLength: 0,
    values: matrixFrom((position) => strokes((feature) => valueAt(feature.values, position))),
    valueOfOption: (option) => strokes((feature) => optionValue(option, feature.name))
  };
}
var SIDES_VIEW = "sides";
function combinedSideViews(features) {
  if (features.length < 2) return [];
  const capacity = features.reduce((sum, feature) => sum + (feature.kind.type === "sides" ? feature.kind.capacity : 0), 0);
  const ordinal2 = { type: "ordinal", min: 0, max: capacity };
  return [
    combinedView(features, "plus", ordinal2, plusSide),
    combinedView(features, "minus", ordinal2, minusSide),
    combinedView(features, "count", ordinal2, Math.abs),
    combinedView(features, "net", { type: "sides", capacity }, (net) => net)
  ];
}
function combinedView(features, suffix, kind, map) {
  const total = (valueOf) => features.reduce((sum, feature) => sum + map(valueOf(feature)), 0);
  return {
    name: `${SIDES_VIEW}.${suffix}`,
    sources: features.map((feature) => feature.name),
    kind,
    attribute: null,
    extraDescriptionLength: DERIVED_VIEW_DESCRIPTION_LENGTH,
    values: matrixFrom((position) => total((feature) => valueAt(feature.values, position))),
    valueOfOption: (option) => total((feature) => optionValue(option, feature.name))
  };
}

// src/rules/axes.ts
var SOURCE_ORDER = ["family", "axis", "carrier", "scope"];
function axis(name, values) {
  return { name, values };
}
function entryOf(axisOrTable, value, name) {
  const entry = axisOrTable[String(value)];
  if (entry === void 0) throw new RangeError(`No ${name} value ${String(value)}`);
  return entry;
}
function axisContribution(from, value) {
  return { source: "axis", name: from.name, value: String(value), ...withToolkit(entryOf(from.values, value, from.name)) };
}
function withToolkit(entry) {
  return { level: entry.level, group: entry.group, difficulty: entry.difficulty, toolkit: entry.toolkit !== false };
}
function familyContribution(family, level2, difficulty, group = family) {
  return { source: "family", name: "family", value: family, level: level2, group, difficulty, toolkit: true };
}
function numericValues(from) {
  return Object.keys(from.values).map(Number);
}
var FAMILIES = {
  constant: familyContribution("constant", 1, 1),
  latin: familyContribution("latin", 2, 2),
  distributeThree: familyContribution("distributeThree", 4, 4),
  allDifferent: familyContribution("allDifferent", 9, 9, "wholeMatrix"),
  progression: familyContribution("progression", 1, 1),
  variableStep: familyContribution("variableStep", 7, 7),
  stepByLine: familyContribution("stepByLine", 5, 5),
  sequence: familyContribution("sequence", 9, 9),
  linear: familyContribution("linear", 5, 5, "arithmetic"),
  absoluteDifference: familyContribution("absoluteDifference", 5, 5, "arithmetic"),
  constantSum: familyContribution("constantSum", 5, 5, "arithmetic"),
  symmetryStep: familyContribution("symmetryStep", 2, 2, "symmetry"),
  inversion: familyContribution("inversion", 2, 2),
  symbolSum: familyContribution("symbolSum", 9, 8, "symbolArithmetic"),
  symbolDifference: familyContribution("symbolDifference", 9, 9, "symbolArithmetic"),
  sideSum: familyContribution("sideSum", 8, 7, "sideAsSign"),
  sideDifference: familyContribution("sideDifference", 8, 8, "sideAsSign")
};
var PROGRESSION_START = axis("start", {
  both: { level: 1, group: "progression", difficulty: 0 },
  free: { level: 4, group: "freeStart", difficulty: 3 }
});
var PROGRESSION_STEP = axis("step", {
  1: { level: 1, group: "progression", difficulty: 0 },
  2: { level: 5, group: "stepTwo", difficulty: 3 },
  3: { level: 6, group: "stepThree", difficulty: 5 }
});
var MAX_STEP = Math.max(...numericValues(PROGRESSION_STEP));
var SET_GROUPS = {
  simple: { level: 5, group: "simpleSet", difficulty: 4 },
  xorErasure: { level: 6, group: "xorErasure", difficulty: 6 },
  nor: { level: 7, group: "nor", difficulty: 7 },
  xnor: { level: 8, group: "xnor", difficulty: 8 },
  /** NOT of one field: part of the toolkit, but only ever a counter-rule in practice. */
  notOperand: { level: 10, group: "notOperand", difficulty: 10 },
  /** Operations that are never the intended rule: they only serve as counter-rules. */
  exotic: { level: 10, group: "exoticSet", difficulty: 13, toolkit: false }
};
var SET_OPERATION_ENTRIES = {
  empty: SET_GROUPS.exotic,
  nor: SET_GROUPS.nor,
  secondErasedByFirst: SET_GROUPS.xorErasure,
  notFirst: SET_GROUPS.notOperand,
  firstErasedBySecond: SET_GROUPS.xorErasure,
  notSecond: SET_GROUPS.notOperand,
  xor: SET_GROUPS.xorErasure,
  nand: SET_GROUPS.exotic,
  and: SET_GROUPS.simple,
  xnor: SET_GROUPS.xnor,
  second: SET_GROUPS.exotic,
  firstImpliesSecond: SET_GROUPS.exotic,
  first: SET_GROUPS.exotic,
  secondImpliesFirst: SET_GROUPS.exotic,
  or: SET_GROUPS.simple,
  full: SET_GROUPS.exotic
};
var SET_OPERATION = axis("op", SET_OPERATION_ENTRIES);
var POST_PROCESSING = axis("post", {
  any: { level: 7, group: "postProcessing", difficulty: 3 }
});
function postContributions(post) {
  return post === null ? [] : [{ ...axisContribution(POST_PROCESSING, "any"), value: post }];
}
var CARRIER_ENTRIES = {
  corners: { progression: { level: 2, group: "corners", difficulty: 1 } },
  /** The angle of a single shape: rotation is level II. */
  rotation: { progression: { level: 2, group: "rotation", difficulty: 1 } },
  /** The position of one of two moving elements: movement is level IV. */
  movement: { progression: { level: 4, group: "movement", difficulty: 3 } },
  /**
   * Strokes of a spiral end: step ±1 is level II; free start and step ±2 are already raised by their axes. An end is
   * read off one line, so both add less difficulty than on other features.
   */
  spiral: { progression: { level: 2, group: "spiral", difficulty: 1, axisDifficulties: { "start=free": 1, "step=2": 1 } } },
  /** The first filled piece of a sector fill: a fill that turns is a rotation, level II. */
  sectorStart: { progression: { level: 2, group: "rotation", difficulty: 1 } },
  /** The start ray of counted rays: rays that rotate, like a rotating sector fill. */
  rayStart: { progression: { level: 2, group: "rotation", difficulty: 1 } }
};
var EMPTY_VALUE_ENTRIES = {
  latin: { level: 5, group: "emptyValue", difficulty: 3 },
  distributeThree: { level: 5, group: "emptyValue", difficulty: 3 }
};
function carrierContribution(name, entry) {
  return { source: "carrier", name: "carrier", value: name, ...withToolkit(entry) };
}
function carrierContributions(family, kind, attribute) {
  const found = [];
  const entry = attribute === null ? void 0 : CARRIER_ENTRIES[attribute]?.[family];
  if (attribute !== null && entry !== void 0) found.push(carrierContribution(attribute, entry));
  const usesEmpty = kind.type === "nominal" && kind.values.includes(EMPTY_VALUE) && kind.usesEmpty !== false;
  const emptyEntry = usesEmpty ? EMPTY_VALUE_ENTRIES[family] : void 0;
  if (emptyEntry !== void 0) found.push(carrierContribution(EMPTY_VALUE, emptyEntry));
  return found;
}
var axisKey = (contribution) => `${contribution.name}=${contribution.value}`;
function weighedOnCarrier(contributions, family, attribute) {
  const weights = attribute === null ? void 0 : CARRIER_ENTRIES[attribute]?.[family]?.axisDifficulties;
  if (weights === void 0) return contributions;
  return contributions.map((contribution) => {
    const difficulty = contribution.source === "axis" ? weights[axisKey(contribution)] : void 0;
    return difficulty === void 0 ? contribution : { ...contribution, difficulty };
  });
}
var SCOPE_ENTRIES = {
  row: { level: 1, group: "row", difficulty: 0 },
  column: { level: 1, group: "column", difficulty: 0 },
  diagonal: { level: 9, group: "wholeMatrix", difficulty: 6 },
  antiDiagonal: { level: 9, group: "wholeMatrix", difficulty: 6 },
  matrix: { level: 1, group: "matrix", difficulty: 0 }
};
function scopeContribution(scope) {
  return { source: "scope", name: "scope", value: scope, ...withToolkit(SCOPE_ENTRIES[scope]) };
}
function inDeclaredOrder(contributions) {
  return [...contributions].sort((a, b) => SOURCE_ORDER.indexOf(a.source) - SOURCE_ORDER.indexOf(b.source));
}
function winnerOf(contributions) {
  return contributions.reduce((best, next) => best === void 0 || next.level > best.level ? next : best, void 0);
}
function summarize(contributions) {
  const winner = winnerOf(contributions);
  return {
    level: levelFrom(winner?.level ?? 1),
    type: winner?.group ?? "unknown",
    difficulty: contributions.reduce((sum, entry) => sum + entry.difficulty, 0),
    toolkit: contributions.every((entry) => entry.toolkit)
  };
}
function allRows() {
  const plain = (contribution) => ({ contribution, appliesTo: null });
  const axes = [PROGRESSION_START, PROGRESSION_STEP, SET_OPERATION, POST_PROCESSING];
  const reweighed = Object.entries(CARRIER_ENTRIES).flatMap(
    ([attribute, byFamily]) => Object.keys(byFamily).flatMap((family) => {
      const listed = axes.flatMap((from) => Object.keys(from.values).map((value) => axisContribution(from, value)));
      const changed = weighedOnCarrier(listed, family, attribute).filter((contribution, index) => contribution !== listed[index]);
      return changed.map((contribution) => ({ contribution, appliesTo: `${family} on ${attribute}` }));
    })
  );
  const carriers = [
    ...Object.entries(CARRIER_ENTRIES).flatMap(
      ([attribute, byFamily]) => Object.entries(byFamily).map(([family, entry]) => ({ contribution: carrierContribution(attribute, entry), appliesTo: family }))
    ),
    ...Object.entries(EMPTY_VALUE_ENTRIES).map(([family, entry]) => ({ contribution: carrierContribution(EMPTY_VALUE, entry), appliesTo: family }))
  ];
  return [
    ...Object.values(FAMILIES).map(plain),
    ...axes.flatMap((from) => Object.keys(from.values).map((value) => plain(axisContribution(from, value)))),
    ...reweighed,
    ...carriers,
    ...Object.keys(SCOPE_ENTRIES).map((scope) => plain(scopeContribution(scope)))
  ];
}

// src/rules/types.ts
function identify(spec, scope) {
  const id = { family: spec.family, params: spec.params ?? {}, scope };
  const contributions = inDeclaredOrder([...spec.contributions, scopeContribution(scope)]);
  const operation = spec.operation ?? "none";
  return {
    id,
    key: formatRuleId(id),
    descriptionLength: spec.descriptionLength + SCOPE_EXTRA_DESCRIPTION_LENGTH[scope],
    contributions,
    ...summarize(contributions),
    operation,
    needsCompleteLine: spec.needsCompleteLine ?? operation !== "none"
  };
}
var DISTRIBUTE_THREE = "distributeThree";
function needsVisibleSolutionLine(rule) {
  return rule.needsCompleteLine || rule.id.family === DISTRIBUTE_THREE;
}
function onCarrier(rule, added) {
  if (added.length === 0) return rule;
  const contributions = inDeclaredOrder([...rule.contributions, ...added]);
  return { ...rule, contributions, ...summarize(contributions) };
}
function lineRule(spec, scope, form) {
  return { ...identify(spec, scope), form: "line", scope, holds: form.holds, third: form.third ?? null, placeWise: form.placeWise ?? null };
}
function matrixRule(spec, scope, symbolic, holds) {
  return { ...identify(spec, scope), form: "matrix", symbolic, holds };
}
function inEveryScope(spec, form) {
  return LINE_SCOPES.map((scope) => lineRule(spec, scope, form));
}
var LINE_SCOPES = ["row", "column", "diagonal", "antiDiagonal"];
function ruleHolds(rule, matrix) {
  if (rule.form === "matrix") return rule.holds(matrix);
  return linesOf(rule.scope).every((line2) => rule.holds(...lineValues(matrix, line2)));
}

// src/rules/arithmetic.ts
var COEFFICIENTS = [-1, 0, 1];
function arithmeticRules(kind) {
  if (kind.type !== "ordinal") return [];
  const offsets = Array.from({ length: 2 * MAX_OFFSET + 1 }, (_unused, index) => index - MAX_OFFSET);
  const sums = Array.from({ length: 3 * (kind.max - kind.min) + 1 }, (_unused, index) => 3 * kind.min + index);
  return [
    ...COEFFICIENTS.flatMap((a) => COEFFICIENTS.flatMap((b) => a === 0 && b === 0 ? [] : offsets.flatMap((offset) => linear(a, b, offset)))),
    ...offsets.flatMap(absoluteDifference),
    ...sums.flatMap(constantSum)
  ];
}
function linear(a, b, offset) {
  const compute = (first, second) => a * first + b * second + offset;
  const spec = {
    family: "linear",
    params: { a, b, offset },
    descriptionLength: linearDescriptionLength(a, b) + Math.abs(offset),
    contributions: [FAMILIES.linear],
    operation: a !== 0 && b !== 0 ? "invertible" : "forwardOnly"
  };
  return inEveryScope(spec, { holds: (first, second, third) => compute(first, second) === third, third: compute });
}
function absoluteDifference(offset) {
  const compute = (first, second) => Math.abs(first - second) + offset;
  const spec = {
    family: "absoluteDifference",
    params: { offset },
    descriptionLength: ARITHMETIC.absoluteDifference.descriptionLength + Math.abs(offset),
    contributions: [FAMILIES.absoluteDifference],
    operation: "forwardOnly"
  };
  return inEveryScope(spec, { holds: (first, second, third) => compute(first, second) === third, third: compute });
}
function constantSum(sum) {
  const spec = { family: "constantSum", params: { sum }, ...ARITHMETIC.constantSum, contributions: [FAMILIES.constantSum], needsCompleteLine: true };
  return inEveryScope(spec, { holds: (a, b, c) => a + b + c === sum, third: (a, b) => sum - a - b });
}

// src/rules/basic.ts
var ORIENTATIONS = ["rising", "falling"];
function basicRules() {
  return [
    ...inEveryScope({ family: "constant", ...BASIC.constant, contributions: [FAMILIES.constant] }, { holds: (a, b, c) => a === b && b === c, third: (_a, b) => b }),
    ...ORIENTATIONS.map(
      (orientation) => matrixRule({ family: "latin", params: { orientation }, ...BASIC.latin, contributions: [FAMILIES.latin] }, "matrix", true, (matrix) => isLatin(matrix, orientation))
    ),
    ...LINE_SCOPES.map(
      (scope) => matrixRule({ family: "distributeThree", ...BASIC.distributeThree, contributions: [FAMILIES.distributeThree] }, scope, true, (matrix) => isDistributed(matrix, scope))
    ),
    matrixRule({ family: "allDifferent", ...BASIC.allDifferent, contributions: [FAMILIES.allDifferent] }, "matrix", true, (matrix) => new Set(matrix.flat()).size === 9)
  ];
}
function stripeStart(position, orientation) {
  const { row, column } = position;
  return { row: 0, column: toIndex(orientation === "rising" ? column + row : column - row) };
}
function isLatin(matrix, orientation) {
  if (new Set(matrix[0]).size !== 3) return false;
  return ALL_POSITIONS.every((position) => valueAt(matrix, position) === valueAt(matrix, stripeStart(position, orientation)));
}
function sameSet(a, b) {
  return [...a].sort((x, y) => x - y).join() === [...b].sort((x, y) => x - y).join();
}
function isDistributed(matrix, scope) {
  const [first, ...rest2] = linesOf(scope).map((line2) => lineValues(matrix, line2));
  if (first === void 0 || new Set(first).size !== 3) return false;
  return rest2.every((line2) => sameSet(line2, first));
}

// src/rules/scale.ts
function wrapFor(kind) {
  if (kind.type !== "cyclic") return (value) => value;
  const size = kind.size;
  return (value) => (value % size + size) % size;
}
function signedSteps(sizes) {
  return sizes.flatMap((size) => [size, -size]);
}

// src/rules/progression.ts
var STEP_CHANGES = [-2, -1, 1, 2];
var FIRST_STEPS = [-3, -2, -1, 0, 1, 2, 3];
var ORDERS = ["reading", "snake"];
function progressionRules(kind) {
  const wrap = wrapFor(kind);
  const steps = signedSteps(numericValues(PROGRESSION_STEP));
  return [
    ...steps.flatMap((step) => freeStart(step, wrap)),
    ...steps.flatMap((across) => steps.map((down) => bothDirections(across, down, wrap))),
    ...FIRST_STEPS.flatMap((first) => STEP_CHANGES.flatMap((change) => variableStep(first, change, wrap))),
    ...FIRST_STEPS.flatMap((first) => STEP_CHANGES.flatMap((change) => LINE_SCOPES.map((scope) => stepByLine(first, change, scope, wrap)))),
    ...ORDERS.flatMap((order) => steps.map((step) => sequence(order, step, wrap)))
  ];
}
function stepDescriptionLength(step) {
  return Math.abs(step) - 1;
}
function freeStart(step, wrap) {
  const spec = {
    family: "progression",
    params: { start: "free", step },
    descriptionLength: PROGRESSION.freeStart.descriptionLength + stepDescriptionLength(step),
    contributions: [FAMILIES.progression, axisContribution(PROGRESSION_START, "free"), axisContribution(PROGRESSION_STEP, Math.abs(step))]
  };
  return inEveryScope(spec, { holds: (a, b, c) => wrap(a + step) === b && wrap(b + step) === c, third: (_a, b) => wrap(b + step) });
}
function bothDirections(across, down, wrap) {
  const spec = {
    family: "progression",
    params: { across, down },
    descriptionLength: PROGRESSION.bothDirections.descriptionLength + Math.max(stepDescriptionLength(across), stepDescriptionLength(down)),
    contributions: [FAMILIES.progression, axisContribution(PROGRESSION_START, "both"), axisContribution(PROGRESSION_STEP, Math.max(Math.abs(across), Math.abs(down)))]
  };
  return matrixRule(spec, "matrix", false, (matrix) => {
    const start = matrix[0][0];
    return ALL_POSITIONS.every((p) => valueAt(matrix, p) === wrap(start + p.column * across + p.row * down));
  });
}
function variableStep(first, change, wrap) {
  const spec = { family: "variableStep", params: { first, change }, ...PROGRESSION.variableStep, contributions: [FAMILIES.variableStep] };
  return inEveryScope(spec, {
    holds: (a, b, c) => wrap(a + first) === b && wrap(b + first + change) === c,
    third: (_a, b) => wrap(b + first + change)
  });
}
function stepByLine(first, change, scope, wrap) {
  const spec = { family: "stepByLine", params: { first, change }, ...PROGRESSION.stepByLine, contributions: [FAMILIES.stepByLine] };
  return matrixRule(
    spec,
    scope,
    false,
    (matrix) => linesOf(scope).every((line2, index) => {
      const step = first + index * change;
      const [a, b, c] = lineValues(matrix, line2);
      return wrap(a + step) === b && wrap(b + step) === c;
    })
  );
}
function orderOf(order) {
  return INDICES.flatMap((row) => {
    const columns2 = order === "snake" && row === 1 ? [...INDICES].reverse() : INDICES;
    return columns2.map((column) => ({ row, column }));
  });
}
function sequence(order, step, wrap) {
  const spec = { family: "sequence", params: { order, step }, descriptionLength: PROGRESSION.sequence.descriptionLength + stepDescriptionLength(step), contributions: [FAMILIES.sequence] };
  const path = orderOf(order);
  return matrixRule(
    spec,
    "matrix",
    false,
    (matrix) => path.every((position, index) => index === 0 || valueAt(matrix, position) === wrap(valueAt(matrix, path[0] ?? position) + index * step))
  );
}

// src/rules/sets.ts
var SET_OPERATIONS = [
  { name: "empty", table: 0, descriptionLength: 6 },
  { name: "nor", table: 1, descriptionLength: 3 },
  { name: "secondErasedByFirst", table: 2, descriptionLength: 3 },
  { name: "notFirst", table: 3, descriptionLength: 5 },
  { name: "firstErasedBySecond", table: 4, descriptionLength: 2 },
  { name: "notSecond", table: 5, descriptionLength: 5 },
  { name: "xor", table: 6, descriptionLength: 2 },
  { name: "nand", table: 7, descriptionLength: 4 },
  { name: "and", table: 8, descriptionLength: 1 },
  { name: "xnor", table: 9, descriptionLength: 3 },
  { name: "second", table: 10, descriptionLength: 5 },
  { name: "firstImpliesSecond", table: 11, descriptionLength: 5 },
  { name: "first", table: 12, descriptionLength: 5 },
  { name: "secondImpliesFirst", table: 13, descriptionLength: 5 },
  { name: "or", table: 14, descriptionLength: 1 },
  { name: "full", table: 15, descriptionLength: 6 }
];
var SET_BASE = 2;
function tableBit(table, first, second) {
  return (table >> (first ? 2 : 0) + (second ? 1 : 0) & 1) === 1;
}
function fillsEmptyPlaces(name) {
  const operation = SET_OPERATIONS.find((candidate) => candidate.name === name);
  return operation !== void 0 && tableBit(operation.table, false, false);
}
function applyTable(table, first, second, size) {
  const notFirst = complement(first, size);
  const notSecond = complement(second, size);
  let mask = 0;
  if ((table & 1) === 1) mask |= notFirst & notSecond;
  if ((table & 2) === 2) mask |= notFirst & second;
  if ((table & 4) === 4) mask |= first & notSecond;
  if ((table & 8) === 8) mask |= first & second;
  return mask & fullMask(size);
}
function operationKind(table) {
  const flipsWith = (second) => tableBit(table, false, second) !== tableBit(table, true, second);
  const flipsWithSecond = (first) => tableBit(table, first, false) !== tableBit(table, first, true);
  const invertible = flipsWith(false) && flipsWith(true) && flipsWithSecond(false) && flipsWithSecond(true);
  return invertible ? "invertible" : "forwardOnly";
}
function transformsOf(layout) {
  const size = layoutOf(layout).size;
  const symmetries = layoutOf(layout).symmetries.map((symmetry) => ({
    name: symmetry.name,
    apply: (mask) => permute(mask, symmetry.permutation),
    target: symmetry.permutation,
    inverts: false
  }));
  const identity = Array.from({ length: size }, (_unused, place) => place);
  return [...symmetries, { name: "complement", apply: (mask) => complement(mask, size), target: identity, inverts: true }];
}
function operationGroups(size, post) {
  return Array.from({ length: size }, (_unused, place) => [place, place, post?.target[place] ?? place]);
}
function stepGroups(transform) {
  return transform.target.map((place, start) => [start, place, transform.target[place] ?? place]);
}
function setRules(layout) {
  const size = layoutOf(layout).size;
  const transforms = transformsOf(layout);
  return [
    ...SET_OPERATIONS.flatMap((operation) => setOperation(operation, size, null)),
    ...SET_OPERATIONS.flatMap((operation) => transforms.flatMap((post) => setOperation(operation, size, post))),
    ...transforms.flatMap(transformStep)
  ];
}
function setOperation(operation, size, post) {
  const compute = (first, second) => {
    const result = applyTable(operation.table, first, second, size);
    return post === null ? result : post.apply(result);
  };
  const spec = {
    family: "setOperation",
    params: post === null ? { op: operation.name } : { op: operation.name, post: post.name },
    descriptionLength: operation.descriptionLength + (post === null ? 0 : SET_RULES.postProcessing.descriptionLength),
    contributions: [axisContribution(SET_OPERATION, operation.name), ...postContributions(post?.name ?? null)],
    operation: operationKind(operation.table)
  };
  const inverts = post?.inverts ?? false;
  const placeWise = {
    base: SET_BASE,
    places: size,
    groups: operationGroups(size, post),
    holdsAt: (first, second, third) => tableBit(operation.table, first === 1, second === 1) !== inverts === (third === 1)
  };
  return inEveryScope(spec, { holds: (first, second, third) => compute(first, second) === third, third: compute, placeWise });
}
function transformStep(transform) {
  const spec = transform.name === "complement" ? { family: "inversion", ...SET_RULES.inversion, contributions: [FAMILIES.inversion] } : { family: "symmetryStep", params: { by: transform.name }, ...SET_RULES.symmetryStep, contributions: [FAMILIES.symmetryStep] };
  const step = (digit) => transform.inverts ? 1 - digit : digit;
  const placeWise = {
    base: SET_BASE,
    places: transform.target.length,
    groups: stepGroups(transform),
    holdsAt: (first, second, third) => step(first) === second && step(second) === third
  };
  return inEveryScope(spec, {
    holds: (a, b, c) => transform.apply(a) === b && transform.apply(b) === c,
    third: (_a, b) => transform.apply(b),
    placeWise
  });
}

// src/rules/sides.ts
var OPERATIONS = [
  { family: "sideSum", params: {}, descriptionLength: SIDE_RULES.sum.descriptionLength, combine: (a, b) => a + b },
  { family: "sideDifference", params: { order: "firstMinusSecond" }, descriptionLength: SIDE_RULES.difference.descriptionLength, combine: (a, b) => a - b },
  { family: "sideDifference", params: { order: "secondMinusFirst" }, descriptionLength: SIDE_RULES.difference.descriptionLength, combine: (a, b) => b - a }
];
function sideRule(operation, swapSides) {
  const compute = (first, second) => {
    const result = operation.combine(first, second);
    return swapSides ? -result : result;
  };
  const spec = {
    family: operation.family,
    params: swapSides ? { ...operation.params, post: "swap" } : operation.params,
    descriptionLength: operation.descriptionLength + (swapSides ? SIDE_RULES.swapSides.descriptionLength : 0),
    contributions: [FAMILIES[operation.family]],
    operation: "invertible"
  };
  return inEveryScope(spec, { holds: (first, second, third) => compute(first, second) === third, third: compute });
}
function sideRules() {
  return OPERATIONS.flatMap((operation) => [...sideRule(operation, false), ...sideRule(operation, true)]);
}

// src/rules/symbols.ts
var rest = (value) => (value % SYMBOL_BASE + SYMBOL_BASE) % SYMBOL_BASE;
var identityDigit = (digit) => digit;
var OPERATIONS2 = [
  { family: "symbolSum", params: {}, descriptionLength: SYMBOL_RULES.sum.descriptionLength, combine: (a, b) => rest(a + b) },
  { family: "symbolDifference", params: { order: "firstMinusSecond" }, descriptionLength: SYMBOL_RULES.difference.descriptionLength, combine: (a, b) => rest(a - b) },
  { family: "symbolDifference", params: { order: "secondMinusFirst" }, descriptionLength: SYMBOL_RULES.difference.descriptionLength, combine: (a, b) => rest(b - a) }
];
function transformsOf2(layout) {
  const { size, symmetries } = layoutOf(layout);
  const identity = Array.from({ length: size }, (_unused, place) => place);
  const swap = { name: "swap", apply: (value) => combineDigits(value, 0, size, (digit) => rest(-digit)), target: identity, digit: (digit) => rest(-digit) };
  const moves = symmetries.map((symmetry) => ({
    name: symmetry.name,
    apply: (value) => permuteDigits(value, symmetry.permutation),
    target: symmetry.permutation,
    digit: (digit) => digit
  }));
  return [...moves, swap];
}
function symbolRule(operation, size, post) {
  const compute = (first, second) => {
    const result = combineDigits(first, second, size, operation.combine);
    return post === null ? result : post.apply(result);
  };
  const spec = {
    family: operation.family,
    params: post === null ? operation.params : { ...operation.params, post: post.name },
    descriptionLength: operation.descriptionLength + (post === null ? 0 : SYMBOL_RULES.postProcessing.descriptionLength),
    contributions: [FAMILIES[operation.family]],
    operation: "invertible"
  };
  const placeWise = {
    base: SYMBOL_BASE,
    places: size,
    // Place s of fields 1 and 2 decides place target[s] of field 3.
    groups: Array.from({ length: size }, (_unused, place) => [place, place, post?.target[place] ?? place]),
    holdsAt: (first, second, third) => (post?.digit ?? identityDigit)(operation.combine(first, second)) === third
  };
  return inEveryScope(spec, { holds: (first, second, third) => compute(first, second) === third, third: compute, placeWise });
}
function symbolRules(layout) {
  const size = layoutOf(layout).size;
  const posts = [null, ...transformsOf2(layout)];
  return OPERATIONS2.flatMap((operation) => posts.flatMap((post) => symbolRule(operation, size, post)));
}

// src/rules/index.ts
var catalogue = /* @__PURE__ */ new Map();
function buildRules(kind) {
  switch (kind.type) {
    case "nominal":
      return basicRules();
    case "ordinal":
      return [...basicRules(), ...progressionRules(kind), ...arithmeticRules(kind)];
    case "cyclic":
      return [...basicRules(), ...progressionRules(kind)];
    case "placeset":
      return [...basicRules(), ...setRules(kind.layout)];
    case "symbols":
      return [...basicRules(), ...symbolRules(kind.layout)];
    case "sides":
      return [...basicRules(), ...sideRules()];
  }
}
function onFeature(rules, kind, attribute) {
  return rules.map((rule) => {
    const weighed = { ...rule, contributions: weighedOnCarrier(rule.contributions, rule.id.family, attribute) };
    return onCarrier(weighed, carrierContributions(rule.id.family, kind, attribute));
  });
}
function rulesFor(kind, attribute = null) {
  const key = JSON.stringify({ kind, attribute });
  const cached = catalogue.get(key);
  if (cached !== void 0) return cached;
  const rules = onFeature(buildRules(kind), kind, attribute);
  catalogue.set(key, rules);
  return rules;
}
function findRule(kind, id, attribute = null) {
  const key = typeof id === "string" ? formatRuleId(parseRuleId(id)) : formatRuleId(id);
  return rulesFor(kind, attribute).find((rule) => rule.key === key);
}

// src/legibility.ts
var MIN_RADIUS = 7;
var MIN_THICK_RADIUS = 16;
var MIN_DASHED_RADIUS = 16;
var MIN_THICK_DASHED_RADIUS = 26;
var MIN_WAVY_RADIUS = 26;
var MIN_MANY_CORNERS_RADIUS = 20;
var MIN_ARROW_RADIUS = 12;
var MIN_DART_RADIUS = 14;
var SHAPE_RADIUS = { arrow: MIN_ARROW_RADIUS, dart: MIN_DART_RADIUS };
var SMALL_SHAPE_FILL = "black";
var MIN_SECTORS_RADIUS = 20;
var SECTOR_PIECES = { min: 2, max: 8 };
var EVEN_SECTOR_PIECES = [2, 4, 8];
var THIN_SHAPES = ["lens", "teardrop"];
var MAX_THIN_SECTOR_PIECES = 6;
var UNDIVIDED_SHAPES = ["arrow", "dart"];
function maxSectorPieces(type) {
  if (type !== null && UNDIVIDED_SHAPES.includes(type)) return 0;
  return type === null || THIN_SHAPES.includes(type) ? MAX_THIN_SECTOR_PIECES : SECTOR_PIECES.max;
}
var MIN_DOT_RADIUS = 3;
var HALO_WIDTH = 1;
var DOT = "dot";
var DOT_FILL = "black";
var DOT_GRADE = 4;
var THICK = "thick";
var SOLID = "solid";
var DASHED_STYLES = ["longDash", "shortDash", "dashDot", "dotted"];
var WAVY_STYLES = ["wavy", "zigzag"];
var MANY_CORNERS = ["heptagon", "octagon"];
function minimumRadius(shape) {
  if (shape.type === DOT) return MIN_DOT_RADIUS;
  const thick = shape.strokeWidth === THICK;
  const limits = [MIN_RADIUS];
  if (thick) limits.push(MIN_THICK_RADIUS);
  if (DASHED_STYLES.includes(shape.lineStyle)) limits.push(thick ? MIN_THICK_DASHED_RADIUS : MIN_DASHED_RADIUS);
  if (WAVY_STYLES.includes(shape.lineStyle)) limits.push(MIN_WAVY_RADIUS);
  if (MANY_CORNERS.includes(shape.type)) limits.push(MIN_MANY_CORNERS_RADIUS);
  if (shape.fill !== SMALL_SHAPE_FILL) limits.push(SHAPE_RADIUS[shape.type] ?? MIN_RADIUS);
  if ((shape.sectors ?? 0) > 0) limits.push(MIN_SECTORS_RADIUS);
  return Math.max(...limits);
}
function isLegibleSize(shape) {
  if (shape.type === STROKE) return shape.strokeWidth === STROKE_FIGURE_WIDTH;
  return shape.radius >= minimumRadius(shape);
}
function lineStylesThatFit(pool, smallestRadius2, widestStroke) {
  return pool.filter((lineStyle) => lineStyle === SOLID || minimumRadius({ type: "circle", lineStyle, strokeWidth: widestStroke }) <= smallestRadius2);
}
function countAsDots(smallestRadius2) {
  return smallestRadius2 < MIN_RADIUS;
}
var COUNTED_LINE_STYLE = SOLID;
var SPIRAL_STROKE_CAPS = { triangle: 7, square: 10, pentagon: 12, hexagon: 15 };
var SPIRAL_MIN_STROKES_BETWEEN_ENDS = 2;
function tooFewStrokes(inner, outer) {
  return inner - outer + 1 < SPIRAL_MIN_STROKES_BETWEEN_ENDS;
}
var SPIRAL_GAP = 6;
var SPIRAL_WAVE_GAP = 8;
var SPIRAL_GAPS = [SPIRAL_GAP, SPIRAL_WAVE_GAP];
var SPIRAL_MAX_EXTENT = 90;
var SPIRAL_FULL_RADIUS = SPIRAL_MAX_EXTENT / 2;
var SPIRAL_INNER_CLEARANCE = 4;
var SPIRAL_FORBIDDEN_STYLES = ["shortDash"];
var SPIRAL_DOTTED_SHAPES = ["triangle", "square"];
var SPIRAL_WAVY_STROKE_WIDTHS = ["thin", "medium"];
var THICKEST_STROKE = "thick";
var SPIRAL_HOLELESS_SHAPES = ["triangle"];
function spiralRuleStyles(pool, widthVaries) {
  return pool.filter((lineStyle) => Object.keys(SPIRAL_STROKE_CAPS).every((type) => spiralLineStyleAllowed(type, lineStyle)) && (!widthVaries || spiralStrokeWidthAllowed(lineStyle, THICKEST_STROKE)));
}
function spiralGap(lineStyles) {
  return [...lineStyles].some((style) => WAVY_STYLES.includes(style)) ? SPIRAL_WAVE_GAP : SPIRAL_GAP;
}
function spiralLineStyleAllowed(type, lineStyle) {
  if (SPIRAL_FORBIDDEN_STYLES.includes(lineStyle)) return false;
  return lineStyle !== "dotted" || SPIRAL_DOTTED_SHAPES.includes(type);
}
function spiralStrokeWidthAllowed(lineStyle, strokeWidth) {
  return !WAVY_STYLES.includes(lineStyle) || SPIRAL_WAVY_STROKE_WIDTHS.includes(strokeWidth);
}
function spiralHoldsInnerFigure(type) {
  return !SPIRAL_HOLELESS_SHAPES.includes(type);
}
function spiralInnerRoom(holeRadius) {
  return holeRadius - SPIRAL_INNER_CLEARANCE;
}
function spiralHoleRadius(type, outerRadius, strokes, gap) {
  const corners = CORNERS[type] ?? 0;
  return outerRadius * Math.cos(Math.PI / corners) - gap * strokes / corners;
}
function spiralMaxStrokes(type, radius, gap) {
  const cap = SPIRAL_STROKE_CAPS[type] ?? 0;
  if (SPIRAL_HOLELESS_SHAPES.includes(type)) return radius >= SPIRAL_FULL_RADIUS ? cap : 0;
  const corners = CORNERS[type] ?? 0;
  const roomy = Math.floor((radius * Math.cos(Math.PI / corners) - gap) * corners / gap);
  return roomy < corners ? 0 : Math.min(cap, roomy);
}
var OUTER_SHAPES = ["circle", "square", "pentagon", "hexagon", "heptagon", "octagon"];
var NO_FILL = "none";
var OUTER_FILL = "white";
var OUTER_GRADE = 4;
var INNER_SHARE = 0.6;
function outerShapeAllowed(type) {
  return OUTER_SHAPES.includes(type);
}
var CONFUSION_RADIUS = 26;
var CONFUSION_CORNERS = 6;
var CORNERS = { circle: 0, triangle: 3, square: 4, pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8 };
function isConfusable(a, b, look2) {
  if (look2.lineStyle === SOLID && look2.radius >= CONFUSION_RADIUS) return false;
  const [first, second] = [CORNERS[a], CORNERS[b]];
  if (first === void 0 || second === void 0 || first === second) return false;
  const [fewer, more] = first < second ? [first, second] : [second, first];
  if (more < CONFUSION_CORNERS) return false;
  return fewer === 0 || fewer >= CONFUSION_CORNERS && more - fewer === 1;
}
var STROKE = "stroke";
var STROKE_FIGURE_WIDTH = "medium";
var MIN_STROKE_SPACING = 12;
var MIN_RAY_LENGTH = Math.ceil(MIN_STROKE_SPACING / (2 * Math.sin(Math.PI / 8)));
var CENTER_DOT_RADIUS = 4;
var STROKE_BOX_SIDE = { rays: 84, squareBlock: 70, diagonalBox: 80 };
var SAME_PX = 0.5;
function tooClose(distance2) {
  return distance2 > SAME_PX && distance2 < MIN_STROKE_SPACING;
}
function strokesTellApart([a, b], [c, d]) {
  if ([a, b].some((end) => [c, d].some((other2) => tooClose(Math.hypot(end[0] - other2[0], end[1] - other2[1]))))) return false;
  const [along, other] = [[b[0] - a[0], b[1] - a[1]], [d[0] - c[0], d[1] - c[1]]];
  const length = Math.hypot(along[0], along[1]);
  const isParallel = Math.abs(along[0] * other[1] - along[1] * other[0]) < SAME_PX * length;
  return !isParallel || !tooClose(Math.abs(along[0] * (c[1] - a[1]) - along[1] * (c[0] - a[0])) / length);
}

// src/difficulty.ts
var FIELD_CLASS_DIFFICULTY = { A: 0, B: 1, C: 2, D: 3, E: 4 };
var HIDDEN_FIELD_DIFFICULTY = 3;
var HIDDEN_FIELD_OPERATION_DIFFICULTY = 6;
var BOTTOM_UP_FILL_DIFFICULTY = 0.5;
var UNEVEN_DIVISION_DIFFICULTY = 0.5;
var COUNTERCLOCKWISE_FILL_DIFFICULTY = 0.5;
var TRIANGLE_DIRECTION_DIFFICULTY = 0.5;
var TRIANGLE = "triangle";
var LINE_STYLE_DIFFICULTY = 0.5;
var SOLID2 = "solid";
var LIGHTER_END_SHARE = 0.5;
var NOISE_FEATURE_DIFFICULTY = 1;
var OVERLAY_LAYER_DIFFICULTY = { latin: 10, constant: 5 };
var OVERLAY_STROKE_DIFFICULTY = 3;
var SINGLE_FIGURE_STROKE_DIFFICULTY = 1;
function layerParts(puzzle) {
  const rated = puzzle.features.filter((feature) => feature.role === "layer" && feature.rule !== null).map((feature) => ({ feature, rule: findRule(feature.kind, feature.rule ?? "", feature.attribute) }));
  return {
    parts: withLighterEndShared(puzzle, rated.flatMap(({ feature, rule }) => rule === void 0 ? [] : [{ name: `layer:${feature.name}`, value: rule.difficulty }])),
    unsupported: rated.filter(({ rule }) => rule === void 0).map(({ feature }) => feature.name)
  };
}
function withLighterEndShared(puzzle, parts) {
  const ends = twoEndsOf(puzzle.features);
  if (ends === void 0) return parts;
  const names = [ends.inner, ends.outer].map((end) => `layer:${end.name}`);
  const [lighter] = parts.filter((part) => names.includes(part.name)).sort((a, b) => a.value - b.value);
  return parts.map((part) => part === lighter ? { ...part, value: part.value * LIGHTER_END_SHARE } : part);
}
function overlayDifficulty(puzzle) {
  if (!isStrokeOverlay(puzzle.features)) return 0;
  return puzzle.features.reduce((sum, { role, rule }) => sum + (role === "layer" ? OVERLAY_LAYER_DIFFICULTY[rule?.family ?? ""] ?? 0 : 0), 0);
}
function strokeDifficulty(puzzle) {
  const figures = puzzle.features.filter((feature) => feature.role === "layer" && isStrokeFeature(feature.kind));
  if (figures.length === 0) return 0;
  const shown2 = ALL_POSITIONS.map((position) => popcount(figures.reduce((strokes, layer) => strokes | valueAt(layer.values, position), 0)));
  const average = shown2.reduce((sum, count2) => sum + count2, 0) / shown2.length;
  const weight = isStrokeOverlay(puzzle.features) ? OVERLAY_STROKE_DIFFICULTY : SINGLE_FIGURE_STROKE_DIFFICULTY;
  return Math.round(2 * average * weight) / 2;
}
function needsCompleteLine(puzzle) {
  return puzzle.features.some(
    (feature) => feature.role === "layer" && feature.rule !== null && (findRule(feature.kind, feature.rule, feature.attribute)?.needsCompleteLine ?? false)
  );
}
function hiddenFieldDifficulty(puzzle) {
  if (puzzle.hidden.length === 0) return 0;
  return needsCompleteLine(puzzle) ? HIDDEN_FIELD_OPERATION_DIFFICULTY : HIDDEN_FIELD_DIFFICULTY;
}
function unevenDivisions(puzzle) {
  return puzzle.features.filter(({ sectorFill }) => sectorFill !== void 0 && !sectorFill.throughCorners && !EVEN_SECTOR_PIECES.includes(sectorFill.pieces)).length;
}
function turnsTriangle(puzzle) {
  return puzzle.features.some(({ shapes }) => shapes?.includes(TRIANGLE) === true);
}
function counterclockwiseCounts(puzzle) {
  return puzzle.features.filter(({ sectorFill }) => sectorFill !== void 0 && sectorFill.filled === void 0 && sectorFill.direction === "counterclockwise").length;
}
function bottomUpFills(puzzle) {
  return puzzle.features.filter((feature) => feature.placement !== void 0 && startsAtBottom(feature.placement)).length;
}
function puzzleDifficulty(puzzle) {
  const noise2 = puzzle.features.filter((feature) => feature.role === "noise").length;
  const layers = layerParts(puzzle);
  const parts = [
    ...layers.parts,
    { name: "fieldClass", value: FIELD_CLASS_DIFFICULTY[fieldClass(puzzle.question)] },
    { name: "hiddenField", value: hiddenFieldDifficulty(puzzle) },
    { name: "noise", value: noise2 * NOISE_FEATURE_DIFFICULTY },
    { name: "strokeOverlay", value: overlayDifficulty(puzzle) },
    { name: "strokes", value: strokeDifficulty(puzzle) },
    { name: "fillOrder", value: bottomUpFills(puzzle) * BOTTOM_UP_FILL_DIFFICULTY },
    { name: "sectorDivision", value: unevenDivisions(puzzle) * UNEVEN_DIVISION_DIFFICULTY },
    { name: "sectorDirection", value: counterclockwiseCounts(puzzle) * COUNTERCLOCKWISE_FILL_DIFFICULTY },
    { name: "triangleDirection", value: turnsTriangle(puzzle) ? TRIANGLE_DIRECTION_DIFFICULTY : 0 },
    { name: "lineStyle", value: (puzzle.lineStyle ?? SOLID2) === SOLID2 ? 0 : LINE_STYLE_DIFFICULTY }
  ];
  return { parts, total: parts.reduce((sum, part) => sum + part.value, 0), unsupported: layers.unsupported };
}

// src/definition.ts
var DEFINITION_FORMAT = 1;
var MATRIX_SIDE = 3;
var isObject2 = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var isIndex = (value) => Number.isInteger(value) && value >= 0 && value < MATRIX_SIDE;
function formatProblem(format) {
  if (format === void 0) return `missing format: the definition must carry "format": ${DEFINITION_FORMAT}`;
  return format === DEFINITION_FORMAT ? null : `unknown format ${String(format)}`;
}
function readDefinition(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return "The puzzle definition is not JSON";
  }
  if (!isObject2(parsed)) return "The puzzle definition is not a JSON object";
  const { format, scene, question } = parsed;
  const unreadable = formatProblem(format);
  if (unreadable !== null) return unreadable;
  const sceneProblem = problemOfScene(scene);
  if (sceneProblem !== null) return sceneProblem;
  if (!isObject2(question) || !isIndex(question["row"]) || !isIndex(question["column"])) return "The question needs a row and a column from 0 to 2";
  return { scene, question: { row: question["row"], column: question["column"] } };
}
function problemOfScene(scene) {
  if (!isObject2(scene)) return "The definition has no scene";
  const { fields, options: options2, separations } = scene;
  const isPicture = (picture) => Array.isArray(picture) && picture.every(isObject2);
  const isRow = (row) => Array.isArray(row) && row.length === MATRIX_SIDE && row.every((field) => field === null || isPicture(field));
  if (!Array.isArray(fields) || fields.length !== MATRIX_SIDE || !fields.every(isRow)) return "The scene needs 3 rows of 3 fields, each a list of elements or null";
  if (!Array.isArray(options2) || options2.length === 0 || !options2.every(isPicture)) return "The scene needs a list of options, each a list of elements";
  if (!Array.isArray(separations) || !separations.every(isObject2)) return "The scene needs a list of separations";
  return null;
}

// src/readPuzzle.ts
function readPuzzle2(io, file) {
  return readWith(io, file, (parsed) => loadPuzzle(parsed));
}
function readVersionedPuzzle(io, file) {
  return readWith(io, file, (parsed) => {
    const problem = formatProblem(typeof parsed === "object" && parsed !== null ? parsed.format : void 0);
    return problem ?? loadPuzzle(parsed);
  });
}
function readWith(io, file, load) {
  try {
    return load(JSON.parse(io.readFile(file)));
  } catch (error) {
    if (error instanceof PuzzleFormatError) return error.message;
    return `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`;
  }
}

// src/inspect/format.ts
function columns(rows) {
  const widths = rows.reduce((found, row) => row.map((cell, index) => Math.max(found[index] ?? 0, cell.length)), []);
  return rows.map((row) => row.map((cell, index) => cell.padEnd(widths[index] ?? 0)).join("  ").trimEnd()).join("\n");
}
function markdownTable(header, rows) {
  const line2 = (cells) => `| ${cells.join(" | ")} |`;
  return [line2(header), line2(header.map(() => "---")), ...rows.map(line2)].join("\n");
}
function leafJson(value, indent = "") {
  const isPrimitive = (item) => item === null || typeof item !== "object";
  const isLeaf = (item) => isPrimitive(item) || !Array.isArray(item) && Object.values(item).every((child) => isPrimitive(child) || Array.isArray(child) && child.every(isPrimitive));
  if (isLeaf(value)) return JSON.stringify(value);
  const inner = `${indent}  `;
  if (Array.isArray(value)) return `[
${value.map((item) => `${inner}${leafJson(item, inner)}`).join(",\n")}
${indent}]`;
  const entries = Object.entries(value).map(([key, child]) => `${inner}${JSON.stringify(key)}: ${leafJson(child, inner)}`);
  return `{
${entries.join(",\n")}
${indent}}`;
}

// src/inspect/difficultyCommand.ts
function difficultyCommand(argv, io) {
  const file = argv[0];
  if (file === void 0) {
    io.print("Usage: node gauntlet.mjs difficulty <puzzle.json>");
    return 1;
  }
  const puzzle = readPuzzle2(io, file);
  if (typeof puzzle === "string") {
    io.print(puzzle);
    return 1;
  }
  const { parts, total, unsupported } = puzzleDifficulty(puzzle);
  if (unsupported.length > 0) {
    io.print(`The rule of ${unsupported.join(", ")} is not supported; no difficulty computed`);
    return 2;
  }
  io.print(columns([...parts.map((part) => [part.name, String(part.value)]), ["Total", String(total)]]));
  return 0;
}

// src/inspect/explainCommand.ts
var REPRESENTATIVE_KINDS = [
  { type: "ordinal", min: 1, max: 5 },
  { type: "cyclic", size: 8 },
  { type: "placeset", layout: "corners4" },
  { type: "symbols", layout: "corners4" },
  { type: "sides", capacity: 2 }
];
var NOMINAL_WITH_EMPTY = { type: "nominal", values: ["a", "b", EMPTY_VALUE] };
function findAnywhere(id, carrier2) {
  if (carrier2 === EMPTY_VALUE) return findRule(NOMINAL_WITH_EMPTY, id);
  return REPRESENTATIVE_KINDS.map((kind) => findRule(kind, id, carrier2)).find((rule) => rule !== void 0);
}
function parseArguments(argv) {
  let id = null;
  let carrier2 = null;
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (argument === "--carrier") {
      carrier2 = argv[++index] ?? null;
      if (carrier2 === null || carrier2.startsWith("--")) return "--carrier needs a name";
    } else if (argument !== void 0 && !argument.startsWith("--") && id === null) id = argument;
    else return `Unknown argument ${String(argument)}`;
  }
  return id === null ? "Usage: node gauntlet.mjs explain <rule id> [--carrier name]" : { id, carrier: carrier2 };
}
function explainCommand(argv, io) {
  const parsed = parseArguments(argv);
  if (typeof parsed === "string") {
    io.print(parsed);
    return 1;
  }
  let rule;
  try {
    rule = findAnywhere(parsed.id, parsed.carrier);
  } catch (error) {
    io.print(error instanceof Error ? error.message : String(error));
    return 1;
  }
  if (rule === void 0) {
    io.print(`No rule ${parsed.id}${parsed.carrier === null ? "" : ` on carrier ${parsed.carrier}`}`);
    return 1;
  }
  const winner = winnerOf(rule.contributions);
  const rows = rule.contributions.map((entry) => [
    entry.source,
    `${entry.name} = ${entry.value}`,
    `level ${toRoman(entry.level)}`,
    `group ${entry.group}`,
    `difficulty ${entry.difficulty}`,
    entry.toolkit ? "" : "outside the toolkit"
  ]);
  io.print(
    [
      rule.key,
      columns(rows),
      `Winner: ${winner === void 0 ? "none" : `${winner.source} ${winner.name} = ${winner.value} (level ${toRoman(winner.level)})`}`,
      `Rule level: ${toRoman(rule.level)}`,
      `Rule type: ${rule.type}`,
      `Difficulty: ${rule.difficulty}`,
      `Description length: ${rule.descriptionLength}`
    ].join("\n")
  );
  return 0;
}

// src/generator/levels.ts
var FIELD_CLASSES = ["A", "B", "C", "D", "E"];
var FILL_ORDER_FROM_LEVEL = 4;
var TWO_END_FROM_LEVEL = 4;
var HARDER_TWO_END_FROM_LEVEL = 5;
var SOLID_ONLY = ["solid"];
var BASIC_LINE_STYLES = [...SOLID_ONLY, "longDash", "dotted"];
var MORE_LINE_STYLES = [...BASIC_LINE_STYLES, "shortDash", "dashDot"];
var ALL_LINE_STYLES = [...MORE_LINE_STYLES, "wavy", "zigzag"];
var CLASS_A_ONLY = { A: 1, B: 0, C: 0, D: 0, E: 0 };
var EVEN_WEIGHTS = { A: 2, B: 2, C: 2, D: 2, E: 2 };
var HARDER_WEIGHTS = { A: 1, B: 1, C: 2, D: 3, E: 3 };
var OPTIONAL_FEATURE_CHANCE = 0.4;
var LEVELS = {
  1: { layers: 1, fieldWeights: CLASS_A_ONLY, lineStyles: SOLID_ONLY, hidden: "never", hiddenPlacement: "sharesLine", noise: false, noiseExcludesHidden: false, ruleLevelsNamed: [1], sameDirection: false },
  2: { layers: 1, fieldWeights: CLASS_A_ONLY, lineStyles: SOLID_ONLY, hidden: "never", hiddenPlacement: "sharesLine", noise: false, noiseExcludesHidden: false, ruleLevelsNamed: [2], sameDirection: false },
  3: { layers: 2, fieldWeights: CLASS_A_ONLY, lineStyles: BASIC_LINE_STYLES, hidden: "never", hiddenPlacement: "sharesLine", noise: false, noiseExcludesHidden: false, ruleLevelsNamed: [1, 2, 3], sameDirection: true },
  4: { layers: 2, fieldWeights: { A: 4, B: 3, C: 2, D: 0, E: 0 }, lineStyles: BASIC_LINE_STYLES, hidden: "never", hiddenPlacement: "sharesLine", noise: false, noiseExcludesHidden: false, ruleLevelsNamed: [4], sameDirection: false },
  5: { layers: 2, fieldWeights: { A: 3, B: 3, C: 2, D: 1, E: 1 }, lineStyles: MORE_LINE_STYLES, hidden: "never", hiddenPlacement: "sharesLine", noise: false, noiseExcludesHidden: false, ruleLevelsNamed: [5], sameDirection: false },
  6: { layers: 2, fieldWeights: EVEN_WEIGHTS, lineStyles: MORE_LINE_STYLES, hidden: "maybe", hiddenPlacement: "sharesLine", noise: true, noiseExcludesHidden: true, ruleLevelsNamed: [6], sameDirection: false },
  7: { layers: 2, fieldWeights: EVEN_WEIGHTS, lineStyles: ALL_LINE_STYLES, hidden: "maybe", hiddenPlacement: "sharesLine", noise: true, noiseExcludesHidden: true, ruleLevelsNamed: [7], sameDirection: false },
  8: { layers: 2, fieldWeights: HARDER_WEIGHTS, lineStyles: ALL_LINE_STYLES, hidden: "maybe", hiddenPlacement: "anywhere", noise: true, noiseExcludesHidden: false, ruleLevelsNamed: [8], sameDirection: false },
  9: { layers: 2, fieldWeights: HARDER_WEIGHTS, lineStyles: ALL_LINE_STYLES, hidden: "maybe", hiddenPlacement: "anywhere", noise: true, noiseExcludesHidden: false, ruleLevelsNamed: [9], sameDirection: false },
  10: { layers: 3, fieldWeights: { A: 0, B: 0, C: 0, D: 1, E: 1 }, lineStyles: ALL_LINE_STYLES, hidden: "always", hiddenPlacement: "offLine", noise: true, noiseExcludesHidden: false, ruleLevelsNamed: [7, 8, 9, 10], sameDirection: false }
};
function lineStylesAt(level2) {
  return LEVELS[level2].lineStyles;
}
function ruleLevelsNamedAt(level2) {
  return LEVELS[level2].ruleLevelsNamed;
}
function fieldWeight(level2, fieldClass2) {
  return LEVELS[level2].fieldWeights[fieldClass2];
}
function levelDraw(level2) {
  const { layers, lineStyles, hidden, hiddenPlacement, noise: noise2, noiseExcludesHidden, sameDirection } = LEVELS[level2];
  return {
    layers,
    fieldClasses: FIELD_CLASSES.filter((fieldClass2) => fieldWeight(level2, fieldClass2) > 0),
    lineStyles,
    hidden,
    hiddenPlacement,
    noise: noise2,
    noiseExcludesHidden,
    sameDirection
  };
}

// src/generator/groups.ts
function groupLevels() {
  const found = /* @__PURE__ */ new Map();
  for (const { contribution } of allRows()) {
    const isPlainDirection = contribution.source === "scope" && contribution.level === MIN_LEVEL;
    if (!contribution.toolkit || isPlainDirection) continue;
    const known = found.get(contribution.group);
    if (known === void 0 || contribution.level < known) found.set(contribution.group, contribution.level);
  }
  return found;
}
function newGroups(level2) {
  const named = ruleLevelsNamedAt(level2);
  return [...groupLevels()].filter(([, first]) => named.includes(first)).map(([group]) => group);
}
function earlierGroups(level2) {
  return [...groupLevels()].filter(([, first]) => first < level2).map(([group]) => group);
}

// src/inspect/levelCommand.ts
function levelLabel(level2) {
  return `Level ${toRoman(level2)}`;
}
function parseLevel(text) {
  const value = Number(text);
  return isLevel(value) ? value : `Not a level: ${String(text)}; expected a number from 1 to 10`;
}
var HIDDEN_FIELD_TEXT = { never: "none", maybe: "at most 1", always: "always" };
function parameters(level2) {
  const draw = levelDraw(level2);
  return [
    ["Layers", String(draw.layers)],
    ["Field classes", draw.fieldClasses.join(", ")],
    ["Line styles", draw.lineStyles.join(", ")],
    ["Hidden field", HIDDEN_FIELD_TEXT[draw.hidden]],
    ["Noise", draw.noise ? "up to 1" : "none"]
  ];
}
function levelCommand(argv, io) {
  const level2 = parseLevel(argv[0]);
  if (typeof level2 === "string") {
    io.print(level2);
    return 1;
  }
  const lines = [
    levelLabel(level2),
    ...parameters(level2).map(([label, value]) => `${label}: ${value}`),
    `New: ${newGroups(level2).join(", ")}`,
    `Earlier: ${earlierGroups(level2).join(", ") || "\u2013"}`
  ];
  io.print(lines.join("\n"));
  return 0;
}
function diffCommand(argv, io) {
  const [from, to] = [parseLevel(argv[0]), parseLevel(argv[1])];
  if (typeof from === "string" || typeof to === "string") {
    io.print(typeof from === "string" ? from : String(to));
    return 1;
  }
  const changed = parameters(from).flatMap(([label, before], index) => {
    const after = parameters(to)[index]?.[1];
    return after === void 0 || after === before ? [] : [`${label}: ${before} \u2192 ${after}`];
  });
  const known = /* @__PURE__ */ new Set([...newGroups(from), ...earlierGroups(from)]);
  const gained = [...newGroups(to), ...earlierGroups(to)].filter((group) => !known.has(group));
  io.print([`${levelLabel(from)} \u2192 ${levelLabel(to)}`, ...changed, `New: ${gained.join(", ") || "\u2013"}`].join("\n"));
  return 0;
}

// src/inspect/matrixCommand.ts
var HEADER = ["source", "value", "level", "group", "difficulty", "toolkit"];
function specRows() {
  return allRows().map(({ contribution, appliesTo }) => [
    contribution.source,
    `${contribution.name} = ${contribution.value}${appliesTo === null ? "" : ` (${appliesTo})`}`,
    toRoman(contribution.level),
    contribution.group,
    String(contribution.difficulty),
    contribution.toolkit ? "yes" : "no"
  ]);
}
function puzzleRows() {
  const part = (name, value) => ["puzzle", name, "", "", String(value), ""];
  return [
    ...Object.entries(FIELD_CLASS_DIFFICULTY).map(([fieldClass2, value]) => part(`field class ${fieldClass2}`, value)),
    part("hidden field", HIDDEN_FIELD_DIFFICULTY),
    part("hidden field with an operation", HIDDEN_FIELD_OPERATION_DIFFICULTY),
    part("noise feature", NOISE_FEATURE_DIFFICULTY),
    part("triangle direction", TRIANGLE_DIRECTION_DIFFICULTY)
  ];
}
function matrixTable() {
  return markdownTable(HEADER, [...specRows(), ...puzzleRows()]);
}
function matrixCommand(_argv, io) {
  io.print(matrixTable());
  return 0;
}

// src/exportCommand.ts
import { join } from "node:path";

// src/features.ts
function domainOf(kind) {
  switch (kind.type) {
    case "nominal":
      return range2(0, kind.values.length - 1);
    case "ordinal":
      return range2(kind.min, kind.max);
    case "cyclic":
      return range2(0, kind.size - 1);
    case "placeset":
      return range2(0, 2 ** layoutOf(kind.layout).size - 1);
    case "symbols":
      return range2(0, symbolDomainSize(layoutOf(kind.layout).size) - 1);
    case "sides":
      return range2(-kind.capacity, kind.capacity);
  }
}
function isInDomain(kind, value) {
  const domain = domainOf(kind);
  const first = domain[0];
  const last = domain[domain.length - 1];
  return Number.isInteger(value) && first !== void 0 && last !== void 0 && value >= first && value <= last;
}
function distance(kind, a, b) {
  switch (kind.type) {
    case "nominal":
      return a === b ? 0 : 1;
    case "ordinal":
    case "sides":
      return Math.abs(a - b);
    case "cyclic":
      return cyclicDistance(kind.size, a, b);
    case "placeset":
      return popcount(a ^ b);
    case "symbols": {
      const size = layoutOf(kind.layout).size;
      const second = toDigits(b, size);
      return toDigits(a, size).filter((digit, place) => digit !== second[place]).length;
    }
  }
}
function cyclicDistance(size, a, b) {
  const forward = ((a - b) % size + size) % size;
  return Math.min(forward, size - forward);
}
var RANGES = /* @__PURE__ */ new Map();
function range2(first, last) {
  const key = `${first}:${last}`;
  const known = RANGES.get(key);
  if (known !== void 0) return known;
  const built = Object.freeze(Array.from({ length: Math.max(0, last - first + 1) }, (_unused, offset) => first + offset));
  RANGES.set(key, built);
  return built;
}
function formatValue(kind, value) {
  switch (kind.type) {
    case "nominal":
      return kind.values[value] ?? String(value);
    case "placeset":
      return `{${toPlaces(value).join(",")}}`;
    case "symbols":
      return `[${toDigits(value, layoutOf(kind.layout).size).join(",")}]`;
    case "sides":
      return value > 0 ? `+${value}` : String(value);
    case "ordinal":
    case "cyclic":
      return String(value);
  }
}
function describeDomain(kind) {
  switch (kind.type) {
    case "nominal":
      return kind.values.join(", ");
    case "placeset":
      return `places 0\u2013${layoutOf(kind.layout).size - 1}`;
    case "symbols":
      return `0, 1 or 2 on each of ${layoutOf(kind.layout).size} places`;
    case "sides":
      return `-${kind.capacity}\u2013+${kind.capacity}`;
    case "ordinal":
      return `${kind.min}\u2013${kind.max}`;
    case "cyclic":
      return `0\u2013${kind.size - 1}`;
  }
}

// src/odometer.ts
var Odometer = class {
  matrix;
  #rows;
  #spec;
  #indices;
  constructor(spec) {
    this.#spec = spec;
    this.#rows = spec.values.map((row) => [...row]);
    this.matrix = this.#rows;
    this.#indices = spec.unknown.map(() => 0);
    spec.unknown.forEach((_unused, slot) => this.#write(slot));
  }
  /** The pool index of each unknown field's value in the current assignment. */
  get indices() {
    return this.#indices;
  }
  /** Steps to the next assignment; false after the last one. */
  next() {
    for (let slot = this.#indices.length - 1; slot >= 0; slot--) {
      const index = (this.#indices[slot] ?? 0) + 1;
      const carries = index >= this.#limit(slot);
      this.#indices[slot] = carries ? 0 : index;
      this.#write(slot);
      if (!carries) return true;
    }
    return false;
  }
  /** How many values of the pool this field may take, given the fields before it. */
  #limit(slot) {
    const { pool, seen } = this.#spec;
    if (seen === null) return pool.length;
    let unseenSoFar = 0;
    for (let earlier = 0; earlier < slot; earlier++) unseenSoFar = Math.max(unseenSoFar, (this.#indices[earlier] ?? 0) - seen + 1);
    return Math.min(pool.length, seen + unseenSoFar + 1);
  }
  #write(slot) {
    const position = this.#spec.unknown[slot];
    const row = position === void 0 ? void 0 : this.#rows[position.row];
    if (position !== void 0 && row !== void 0) row[position.column] = this.#spec.pool[this.#indices[slot] ?? 0] ?? Number.NaN;
  }
};
function assignmentCount(spec) {
  const { unknown, pool, seen } = spec;
  if (seen === null) return pool.length ** unknown.length;
  let ways = [1];
  for (let field = 0; field < unknown.length; field++) {
    const next = new Array(ways.length + 1).fill(0);
    ways.forEach((count2, used) => {
      next[used] = (next[used] ?? 0) + count2 * Math.min(pool.length, seen + used);
      if (seen + used < pool.length) next[used + 1] = (next[used + 1] ?? 0) + count2;
    });
    ways = next;
  }
  return ways.reduce((sum, count2) => sum + count2, 0);
}
function firstRenaming(renaming, target) {
  const { indices, slot, seen } = renaming;
  const renamed = /* @__PURE__ */ new Map();
  const taken = /* @__PURE__ */ new Set([target]);
  const from = indices[slot];
  return indices.map((index) => {
    if (index < seen) return index;
    const known = renamed.get(index);
    if (known !== void 0) return known;
    let label = target;
    if (index !== from) for (label = seen; taken.has(label); label++) ;
    renamed.set(index, label);
    taken.add(label);
    return label;
  });
}
function compareAssignments(a, b) {
  for (let slot = 0; slot < a.length; slot++) {
    const difference = (a[slot] ?? 0) - (b[slot] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

// src/workMeter.ts
var WORK_WEIGHTS = { line: 1, matrix: 2 };
var WORK_BUDGET = 21e6;
var MAX_SEARCH_SHARE = 1 / 8;
var SEARCH_LIMIT = MAX_SEARCH_SHARE * WORK_BUDGET;
var WorkBudgetExceeded = class extends Error {
  constructor(budget) {
    super(`Work budget of ${budget} units used up`);
    this.name = "WorkBudgetExceeded";
  }
};
var CutoffReached = class extends Error {
  constructor() {
    super("Time limit reached");
    this.name = "CutoffReached";
  }
};
function meterFor({ budget, timeLimitMs, now = Date.now }) {
  const deadline = now() + timeLimitMs;
  const assignments = { line: 0, matrix: 0 };
  let used = 0;
  return {
    get used() {
      return used;
    },
    assignments,
    charge(kind, count2) {
      assignments[kind] += count2;
      used += count2 * WORK_WEIGHTS[kind];
      if (used > budget) throw new WorkBudgetExceeded(budget);
      if (now() >= deadline) throw new CutoffReached();
    }
  };
}
var UNLIMITED = {
  used: 0,
  assignments: { line: 0, matrix: 0 },
  charge() {
  }
};

// src/solve.ts
var MATRIX_CHARGE_CHUNK = 4096;
var SearchTooLargeError = class extends Error {
  constructor(view2, rule, assignments) {
    super(`Too many unknown fields to try ${rule} on ${view2}: ${assignments} assignments`);
    this.name = "SearchTooLargeError";
  }
};
function limitSearch(kind, cases, subject) {
  if (cases * WORK_WEIGHTS[kind] > SEARCH_LIMIT) throw new SearchTooLargeError(subject.view, subject.rule, cases);
}
function unknownPositions(puzzle, options2 = {}) {
  const extra = options2.unknown ?? [];
  return ALL_POSITIONS.filter(
    (position) => samePosition(position, puzzle.question) || puzzle.hidden.some((hidden) => samePosition(hidden, position)) || extra.some((other) => samePosition(other, position))
  );
}
function candidates(puzzle, view2, options2 = {}) {
  return rulesFor(view2.kind, view2.attribute).flatMap((rule) => {
    const solutions = solveRule(puzzle, view2, rule, options2);
    return solutions === null ? [] : [{ rule, view: view2, descriptionLength: rule.descriptionLength + view2.extraDescriptionLength, solutions }];
  });
}
function solveRule(puzzle, view2, rule, options2 = {}) {
  const search = searchOf({ puzzle, view: view2 }, options2);
  const solutions = rule.form === "line" ? solveLines(search, rule) : solveMatrix(search, rule);
  return solutions.size === 0 ? null : solutions;
}
function questionLineValues(question, options2 = {}) {
  const { puzzle, rule } = question;
  const line2 = linesOf(rule.scope).find((candidate) => candidate.some((position) => samePosition(position, puzzle.question)));
  if (line2 === void 0) return null;
  const unknown = ALL_POSITIONS.filter((position) => !line2.some((other) => samePosition(other, position)));
  const search = searchOf(question, { ...options2, unknown });
  const step = line2.findIndex((position) => samePosition(position, puzzle.question));
  const found = lineCompletions(search, rule, { line: line2, question: { step, all: !search.firstOnly } });
  return found.length === 0 ? null : new Set(found);
}
function searchOf(source, options2) {
  return {
    view: source.view,
    unknown: unknownPositions(source.puzzle, options2),
    question: source.puzzle.question,
    firstOnly: options2.firstOnly ?? false,
    meter: options2.meter ?? UNLIMITED
  };
}
function isUnknown(unknown, position) {
  return unknown.some((other) => samePosition(other, position));
}
function solveLines(search, rule) {
  const solutions = /* @__PURE__ */ new Set();
  for (const line2 of linesOf(rule.scope)) {
    const questionStep = line2.findIndex((position) => samePosition(position, search.question));
    const question = { step: questionStep, all: questionStep >= 0 && !search.firstOnly };
    const found = lineCompletions(search, rule, { line: line2, question });
    if (found.length === 0) return /* @__PURE__ */ new Set();
    if (questionStep >= 0) found.forEach((value) => solutions.add(value));
  }
  return solutions;
}
function lineCompletions(search, rule, searched) {
  return rule.placeWise === null ? completionsOf(search, rule, searched) : placeWiseCompletions(search, rule.placeWise, searched);
}
function completionsOf(search, rule, { line: line2, question }) {
  const { view: view2, unknown } = search;
  const known = line2.map((position) => isUnknown(unknown, position) ? null : valueAt(view2.values, position));
  const domain = domainOf(view2.kind);
  const inDomain = new Set(domain);
  const computeThird = rule.third !== null && known[2] === null;
  const searched = computeThird ? [0, 1] : [0, 1, 2];
  const free = searched.filter((step) => known[step] === null);
  const results = [];
  const cases = domain.length ** free.length;
  limitSearch("line", cases, { view: view2.name, rule: rule.key });
  if (free.length > 2) throw new RangeError('A line has at most two unknown fields: the "?" and one hidden field');
  const [firstFree, secondFree] = free;
  const choices = (step) => step === void 0 ? [null] : domain;
  let tried = 0;
  everyChoice: for (const a of choices(firstFree)) {
    for (const b of choices(secondFree)) {
      tried++;
      const values = [known[0] ?? Number.NaN, known[1] ?? Number.NaN, known[2] ?? Number.NaN];
      if (firstFree !== void 0 && a !== null) values[firstFree] = a;
      if (secondFree !== void 0 && b !== null) values[secondFree] = b;
      const [first, second] = values;
      const third = computeThird && rule.third !== null ? rule.third(first, second) : values[2];
      if (!inDomain.has(third) || !rule.holds(first, second, third)) continue;
      results.push([first, second, third][Math.max(question.step, 0)] ?? Number.NaN);
      if (!question.all) break everyChoice;
    }
  }
  search.meter.charge("line", tried);
  return results;
}
function placeWiseCompletions(search, form, { line: line2, question }) {
  const { view: view2, unknown } = search;
  const known = line2.map((position) => isUnknown(unknown, position) ? null : valueAt(view2.values, position));
  const open = [0, 1, 2].filter((step) => known[step] === null);
  const cases = form.base ** open.length;
  const digits = [0, 0, 0];
  const allowed = [];
  let tried = 0;
  for (const group of form.groups) {
    const fitting = [];
    for (let index = 0; index < cases; index++) {
      tried++;
      group.forEach((place, step) => digits[step] = digitAt(known[step] ?? 0, place, form.base));
      open.forEach((step, slot) => digits[step] = Math.floor(index / form.base ** (open.length - 1 - slot)) % form.base);
      if (form.holdsAt(...digits)) fitting.push(index);
    }
    if (fitting.length === 0) {
      search.meter.charge("line", tried);
      return [];
    }
    allowed.push(fitting);
  }
  search.meter.charge("line", tried);
  if (open.indexOf(question.step) < 0) return [0];
  return completionsByGroup({ form, open, question }, allowed).sort((a, b) => compareAssignments(a.fields, b.fields)).map((completion) => completion.question);
}
function completionsByGroup(line2, allowed) {
  const { form, open, question } = line2;
  const digitOf = (index, slot) => Math.floor(index / form.base ** (open.length - 1 - slot)) % form.base;
  const questionSlot = open.indexOf(question.step);
  let completions2 = [{ question: 0, fields: open.map(() => 0) }];
  allowed.forEach((fitting, group) => {
    const places = form.groups[group] ?? [0, 0, 0];
    const placeOf = (step) => places[step] ?? 0;
    const firstByDigit = /* @__PURE__ */ new Map();
    for (const index of question.all ? fitting : fitting.slice(0, 1)) {
      const digit = digitOf(index, questionSlot);
      if (!firstByDigit.has(digit)) firstByDigit.set(digit, index);
    }
    completions2 = completions2.flatMap(
      (completion) => [...firstByDigit].map(([digit, index]) => ({
        question: completion.question + digit * form.base ** placeOf(question.step),
        fields: completion.fields.map((value, slot) => value + digitOf(index, slot) * form.base ** placeOf(open[slot] ?? 0))
      }))
    );
  });
  return completions2;
}
function digitAt(value, place, base) {
  return Math.floor(value / base ** place) % base;
}
function valuePool(view2, rule, unknown) {
  const domain = domainOf(view2.kind);
  if (!rule.symbolic) return { values: domain, seen: null };
  const known = new Set(ALL_POSITIONS.filter((position) => !isUnknown(unknown, position)).map((position) => valueAt(view2.values, position)));
  const fresh = domain.filter((value) => !known.has(value)).slice(0, unknown.length);
  return { values: [...known, ...fresh], seen: known.size };
}
function solveMatrix(search, rule) {
  const { view: view2, unknown, meter } = search;
  const { values: pool, seen } = valuePool(view2, rule, unknown);
  limitSearch("matrix", assignmentCount({ unknown, pool, seen }), { view: view2.name, rule: rule.key });
  const odometer = new Odometer({ values: view2.values, unknown, pool, seen });
  const slot = unknown.findIndex((position) => samePosition(position, search.question));
  const found = new FoundValues({ seen, slot, poolSize: pool.length });
  let uncharged = 0;
  do {
    if (++uncharged === MATRIX_CHARGE_CHUNK) {
      meter.charge("matrix", uncharged);
      uncharged = 0;
    }
    if (!rule.holds(odometer.matrix)) continue;
    if (search.firstOnly) {
      meter.charge("matrix", uncharged);
      return /* @__PURE__ */ new Set([valueAt(odometer.matrix, search.question)]);
    }
    found.add(odometer.indices);
  } while (odometer.next());
  meter.charge("matrix", uncharged);
  return new Set(found.inSearchOrder().map((index) => pool[index] ?? Number.NaN));
}
var FoundValues = class {
  #spec;
  #firsts = /* @__PURE__ */ new Map();
  #unseenHits = [];
  constructor(spec) {
    this.#spec = spec;
  }
  add(indices) {
    const { slot, seen } = this.#spec;
    const index = indices[slot] ?? 0;
    if (seen !== null && index >= seen) this.#unseenHits.push([...indices]);
    else if (!this.#firsts.has(index)) this.#firsts.set(index, [...indices]);
  }
  inSearchOrder() {
    const { slot, seen, poolSize } = this.#spec;
    const found = [...this.#firsts];
    if (seen !== null && this.#unseenHits.length > 0) {
      for (let target = seen; target < poolSize; target++) {
        const renamed = this.#unseenHits.map((indices) => firstRenaming({ indices, slot, seen }, target));
        found.push([target, renamed.reduce((best, candidate) => compareAssignments(candidate, best) < 0 ? candidate : best)]);
      }
    }
    return found.sort(([, a], [, b]) => compareAssignments(a, b)).map(([index]) => index);
  }
};

// src/checks/context.ts
function createContext(puzzle, margin, meter = UNLIMITED) {
  return contextOver(puzzle, { margin, meter, views: viewsOf(puzzle), candidateCache: /* @__PURE__ */ new Map(), memo: /* @__PURE__ */ new Map() }, null);
}
function contextOver(puzzle, draft, scene) {
  const { margin, meter, views, candidateCache, memo } = draft;
  const solutionOption = puzzle.options[puzzle.answer];
  if (solutionOption === void 0) throw new RangeError("The answer index lies outside the options");
  return {
    puzzle,
    margin,
    layers: puzzle.features.filter((feature) => feature.role === "layer"),
    ruled: puzzle.features.filter((feature) => feature.role !== "noise"),
    solutionOption,
    scene,
    meter,
    viewsOfFeature: (feature) => views.filter((view2) => view2.sources.length === 1 && view2.sources[0] === feature.name),
    endViews: () => views.filter((view2) => view2.attribute === "spiral" && view2.sources.length > 1),
    unionViews: () => views.filter((view2) => view2.name === UNION_VIEW || view2.name.startsWith(`${UNION_VIEW}.`)),
    baseView: featureView,
    candidatesOf(view2) {
      const cached = candidateCache.get(view2.name);
      if (cached !== void 0) return cached;
      const list = candidates(puzzle, view2, { meter });
      candidateCache.set(view2.name, list);
      return list;
    },
    intendedRule: (feature) => feature.rule === null ? void 0 : findRule(feature.kind, feature.rule, feature.attribute),
    truthOf: (view2) => valueAt(view2.values, puzzle.question),
    solutionValue: (feature) => optionValue(solutionOption, feature.name),
    withOptions: (options2, answer) => contextOver({ ...puzzle, options: options2, answer }, draft, null),
    withScene: (drawn) => contextOver(puzzle, draft, drawn),
    shared(key, compute) {
      if (!memo.has(key)) memo.set(key, compute());
      return memo.get(key);
    }
  };
}

// src/checks/types.ts
var CHECK_NAMES = [
  "bounds",
  "legibility",
  "intendedRule",
  "uniqueSolution",
  "options",
  "decomposition",
  "everyRuleNeeded",
  "noMajority",
  "noCenter",
  "questionPosition",
  "hiddenFields",
  "realWork",
  "noise",
  "history",
  "distractors",
  "shortcut",
  "everyCase",
  "tableCounterRule",
  "strokeReadings"
];
function finding(check, severity, subject, message) {
  return { check, severity, subject, message: subject === null ? message : `${subject}: ${message}` };
}
function optionLetter(index) {
  return String.fromCharCode("A".charCodeAt(0) + index);
}

// src/checks/bounds.ts
function fieldsOutside(feature) {
  return ALL_POSITIONS.flatMap((position) => {
    const value = valueAt(feature.values, position);
    if (isInDomain(feature.kind, value)) return [];
    const where = `field ${position.row + 1},${position.column + 1}`;
    return [finding("bounds", "error", feature.name, `${where} has ${formatValue(feature.kind, value)}, outside ${describeDomain(feature.kind)}`)];
  });
}
function optionsOutside(context, feature) {
  return context.puzzle.options.flatMap((option, index) => {
    const value = optionValue(option, feature.name);
    if (isInDomain(feature.kind, value)) return [];
    const message = `option ${optionLetter(index)} has ${formatValue(feature.kind, value)}, outside ${describeDomain(feature.kind)}`;
    return [finding("bounds", "error", feature.name, message)];
  });
}
function solutionMismatch(context) {
  const differing = context.ruled.filter((feature) => context.solutionValue(feature) !== valueAt(feature.values, context.puzzle.question));
  if (differing.length === 0) return [];
  const names = differing.map((feature) => feature.name).join(", ");
  return [finding("bounds", "error", null, `option ${optionLetter(context.puzzle.answer)} differs from the "?" field in ${names}`)];
}
var bounds = {
  name: "bounds",
  dependsOn: "options",
  run: (context) => [
    ...context.puzzle.features.flatMap((feature) => [...fieldsOutside(feature), ...optionsOutside(context, feature)]),
    ...solutionMismatch(context)
  ]
};

// src/checks/pictures.ts
function pictures(context) {
  const scene = context.scene;
  if (scene === null) return [];
  const fields = scene.fields.flatMap(
    (row, rowIndex) => row.flatMap((picture, column) => picture === null ? [] : [{ kind: "field", where: `field ${rowIndex + 1},${column + 1}`, picture }])
  );
  return [...fields, ...scene.options.map((picture, index) => ({ kind: "option", where: `option ${optionLetter(index)}`, picture }))];
}

// src/checks/decomposition.ts
function look(element2) {
  return JSON.stringify(Object.entries(element2).sort(([a], [b]) => a.localeCompare(b)));
}
function view(picture) {
  return JSON.stringify([...new Set(picture.map(look))].sort());
}
function coincidences({ kind, where, picture }) {
  const looks = picture.map(look);
  const repeated = picture.filter((_element, index) => looks.indexOf(looks[index] ?? "") < index);
  return repeated.map(
    (element2) => finding("decomposition", "error", where, `two layers draw the same ${element2.type} on ${element2.place ?? "the middle"}, so the ${kind} splits into its layers in several ways`)
  );
}
function sameLooking(options2) {
  return options2.flatMap((option, index) => {
    const twin = options2.slice(0, index).find((earlier) => view(earlier.picture) === view(option.picture));
    return twin === void 0 ? [] : [finding("decomposition", "error", option.where, `${twin.where} and ${option.where} look the same`)];
  });
}
var decomposition = {
  name: "decomposition",
  dependsOn: "scene",
  run: (context) => {
    const located = pictures(context);
    return [...located.flatMap(coincidences), ...sameLooking(located.filter(({ kind }) => kind === "option"))];
  }
};

// src/checks/distractors.ts
var MISTAKE_DESCRIPTION_LENGTH_SLACK = 2;
var FITTED_FAMILIES = ["constantSum"];
function suggestedByVisibleLine(context, layer, rule) {
  if (!FITTED_FAMILIES.includes(rule.id.family)) return true;
  const { hidden, question } = context.puzzle;
  return linesOf(rule.scope).some(
    (line2) => !isOnLine(line2, question) && !hidden.some((position) => isOnLine(line2, position)) && rule.holds(...lineValues(layer.values, line2))
  );
}
function explanations(context, layer, budget) {
  return context.shared(`explanations:${layer.name}:${budget}`, () => explainValues(context, layer, budget));
}
function explainValues(context, layer, budget) {
  const view2 = context.baseView(layer);
  const lineRules = rulesFor(layer.kind, layer.attribute).filter((rule) => rule.form === "line" && rule.descriptionLength <= budget).sort((a, b) => a.descriptionLength - b.descriptionLength);
  const found = /* @__PURE__ */ new Map();
  for (const rule of lineRules) {
    if (!suggestedByVisibleLine(context, layer, rule)) continue;
    const values = questionLineValues({ puzzle: context.puzzle, view: view2, rule }, { meter: context.meter }) ?? [];
    for (const value of values) if (!found.has(value)) found.set(value, rule);
  }
  return found;
}
function mistakeBudget(context, intended) {
  return intended.descriptionLength + context.margin + MISTAKE_DESCRIPTION_LENGTH_SLACK;
}
function showsValuesAsWholes(context, layer) {
  return layer.kind.type === "nominal" || isStrokeOverlay(context.puzzle.features);
}
function plausibleWrongValues(context, layer, intended) {
  const solution = context.solutionValue(layer);
  const explained = [...explanations(context, layer, mistakeBudget(context, intended)).keys()];
  const domain = domainOf(layer.kind);
  const step = domain.filter((value) => distance(layer.kind, value, solution) === 1);
  const others = [...showsValuesAsWholes(context, layer) ? layer.values.flat() : [], ...layer.kind.type === "nominal" ? [] : step];
  return [.../* @__PURE__ */ new Set([...explained, ...others])].filter((value) => value !== solution && domain.includes(value));
}
function otherOperationValues(context, layer, intended) {
  const found = [...explanations(context, layer, mistakeBudget(context, intended))];
  return found.flatMap(([value, rule]) => rule.id.family === "setOperation" && value !== context.solutionValue(layer) ? [value] : []);
}
function explain(context, layer, value, found) {
  const shown2 = formatValue(layer.kind, value);
  const rule = found.get(value);
  if (rule !== void 0) return finding("distractors", "info", layer.name, `${shown2} comes from ${rule.key}`);
  if (showsValuesAsWholes(context, layer) && layer.values.flat().includes(value)) {
    return finding("distractors", "info", layer.name, `${shown2} is another value of the matrix`);
  }
  if (layer.kind.type !== "nominal" && distance(layer.kind, value, context.solutionValue(layer)) === 1) {
    return finding("distractors", "info", layer.name, `${shown2} is one step off the solution`);
  }
  return finding("distractors", "warning", layer.name, `${shown2} is no typical mistake`);
}
function checkLayer(context, layer) {
  const intended = context.intendedRule(layer);
  if (intended === void 0) return [];
  const found = explanations(context, layer, mistakeBudget(context, intended));
  const solution = valueAt(layer.values, context.puzzle.question);
  const wrong = [...new Set(context.puzzle.options.map((option) => optionValue(option, layer.name)))].filter((value) => value !== solution);
  const toggled = wrong.reduce((strokes, value) => strokes | value ^ solution, 0);
  if (isStrokeFeature(layer.kind) && popcount(toggled) <= TOGGLED_STROKES) {
    return wrong.map((value) => finding("distractors", "info", layer.name, `${formatValue(layer.kind, value)} gets some of ${TOGGLED_STROKES} strokes wrong`));
  }
  return wrong.map((value) => explain(context, layer, value, found));
}
var distractors = {
  name: "distractors",
  dependsOn: "options",
  run: (context) => context.layers.flatMap((layer) => checkLayer(context, layer))
};

// src/checks/everyRuleNeeded.ts
var everyRuleNeeded = {
  name: "everyRuleNeeded",
  dependsOn: "options",
  run: (context) => context.layers.flatMap((layer) => {
    const missesOnlyLayer = context.puzzle.options.some(
      (option) => context.layers.every((other) => optionValue(option, other.name) === context.solutionValue(other) !== (other === layer))
    );
    return missesOnlyLayer ? [] : [finding("everyRuleNeeded", "error", null, `no option misses only ${layer.name}`)];
  })
};

// src/checks/hiddenFields.ts
function countProblems(context) {
  const { hidden } = context.puzzle;
  return hidden.length > 1 ? [finding("hiddenFields", "error", null, `a puzzle has at most one hidden field, found ${hidden.length}`)] : [];
}
function hasHidden(context, line2) {
  return context.puzzle.hidden.some((position) => isOnLine(line2, position));
}
function lineProblems(context, layer) {
  const rule = context.intendedRule(layer);
  const scope = rule?.id.scope;
  if (rule === void 0 || scope === void 0 || scope === "matrix" || context.puzzle.hidden.length === 0) return [];
  const lines = linesOf(scope);
  const question = context.puzzle.question;
  const word = scopeWord(scope);
  const problems = [];
  if (rule.needsCompleteLine && !lines.some((line2) => !hasHidden(context, line2) && !isOnLine(line2, question))) {
    problems.push(`${rule.key} needs a fully visible ${word}`);
  }
  if (needsVisibleSolutionLine(rule) && lines.some((line2) => isOnLine(line2, question) && hasHidden(context, line2))) {
    problems.push(`the ${word} with the "?" has another hidden field`);
  }
  return problems.map((problem) => finding("hiddenFields", "error", layer.name, problem));
}
var hiddenFields = {
  name: "hiddenFields",
  dependsOn: "matrix",
  run: (context) => [
    ...countProblems(context),
    ...context.layers.flatMap((layer) => lineProblems(context, layer))
  ]
};

// src/checks/history.ts
function normalized(rule) {
  try {
    return formatRuleId(parseRuleId(rule));
  } catch {
    return rule;
  }
}
function sameRules(context, previous) {
  const current = context.ruled.flatMap((feature) => feature.rule === null ? [] : [formatRuleId(feature.rule)]).sort();
  const before = previous.map(normalized).sort();
  return current.length === before.length && current.every((rule, index) => rule === before[index]);
}
var history = {
  name: "history",
  dependsOn: "matrix",
  run: (context) => {
    const previous = context.puzzle.history;
    if (previous === null) return [];
    const findings = [];
    if (sameRules(context, previous.rules)) findings.push(finding("history", "error", null, "same rule combination as the previous puzzle"));
    return findings;
  }
};

// src/checks/intendedRule.ts
var STEP_PARAMS = ["step", "across", "down"];
var GRADES_PER_STEP = 2;
var MAX_SIZE_STEP = 1;
var ARITHMETIC_FAMILIES = ["linear", "absoluteDifference", "constantSum"];
var NO_ARITHMETIC = ["size", "corners"];
function stepsOf(rule) {
  return STEP_PARAMS.map((key) => rule.id.params[key]).filter((value) => typeof value === "number");
}
function parameterProblems(feature, rule) {
  const kind = feature.kind;
  const attribute = feature.attribute;
  const arithmetic = attribute !== null && NO_ARITHMETIC.includes(attribute) && ARITHMETIC_FAMILIES.includes(rule.id.family) ? [`${attribute} carries no arithmetic`] : [];
  return [...arithmetic, ...stepProblems(feature, rule, kind)];
}
function stepProblems(feature, rule, kind) {
  return stepsOf(rule).flatMap((step) => {
    const size = Math.abs(step);
    if (kind.type === "cyclic" && size * 2 === kind.size) return ["a step of half a cycle cannot tell forward from backward"];
    if (kind.type !== "ordinal") return [];
    const needed = GRADES_PER_STEP * size + 1;
    const problems = [];
    if (kind.max - kind.min + 1 < needed) problems.push(`a step of \xB1${size} needs at least ${needed} grades`);
    if (feature.attribute === "size" && size > MAX_SIZE_STEP) problems.push(`size has 4 grades and carries no \xB1${size}`);
    if (feature.attribute === "spiral" && size > MAX_SPIRAL_STEP) problems.push(`a spiral steps at most \xB1${MAX_SPIRAL_STEP} per end`);
    return problems;
  });
}
function constantProblems(feature) {
  if (feature.role !== "constant") return [];
  return new Set(feature.values.flat()).size === 1 ? [] : ["a constant feature has the same value in all nine fields"];
}
function checkFeature(context, feature) {
  if (feature.rule === null) return [];
  const rule = context.intendedRule(feature);
  const key = formatRuleId(feature.rule);
  if (rule === void 0) return [finding("intendedRule", "unsupported", feature.name, `${key} is not supported; check it by hand`)];
  const problems = [...constantProblems(feature), ...parameterProblems(feature, rule)];
  if (!ruleHolds(rule, feature.values)) problems.push(`${key} does not hold in the full matrix`);
  else {
    const solutions = solveRule(context.puzzle, context.baseView(feature), rule, { meter: context.meter });
    const count2 = solutions?.size ?? 0;
    if (count2 > 1) problems.push(`${key} leaves ${count2} values for the "?"`);
  }
  return problems.map((problem) => finding("intendedRule", "error", feature.name, problem));
}
var intendedRule = {
  name: "intendedRule",
  dependsOn: "matrix",
  run: (context) => context.ruled.flatMap((feature) => checkFeature(context, feature))
};

// src/render/colors.ts
var LINE_COLOR = "var(--text-primary, #1f1e1d)";
var WHITE = "var(--surface-1, #fff)";
var GUIDE_COLOR = "var(--border-strong, #888)";
var SOLUTION_COLOR = "var(--solution, #1a7f37)";
var GRAY = "#888780";
var FILL_COLORS = { black: LINE_COLOR, white: WHITE, gray: GRAY, none: "none" };

// src/render/svg.ts
var DECIMALS = 1;
var ROUNDING = 10 ** DECIMALS;
var ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
function element(tag, attributes = {}, children = []) {
  return { tag, attributes, children };
}
function formatNumber(value) {
  if (!Number.isFinite(value)) throw new Error(`Cannot write ${value} into an SVG`);
  const rounded = Math.round(value * ROUNDING) / ROUNDING;
  return String(rounded === 0 ? 0 : rounded);
}
function escape(text) {
  return text.replace(/[&<>"]/g, (character) => ESCAPES[character] ?? character);
}
function formatValue2(value) {
  return typeof value === "number" ? formatNumber(value) : value;
}
function attributesOf(node) {
  return Object.keys(node.attributes).sort().map((name) => ` ${name}="${escape(formatValue2(node.attributes[name]))}"`).join("");
}
function serialize(node) {
  const open = `<${node.tag}${attributesOf(node)}`;
  if (node.children.length === 0) return `${open}/>`;
  return `${open}>${node.children.map(serialize).join("")}</${node.tag}>`;
}
var SVG_NAMESPACE = "http://www.w3.org/2000/svg";
function svgRoot(width, height, children) {
  return element("svg", { xmlns: SVG_NAMESPACE, width, height, viewBox: `0 0 ${width} ${height}` }, children);
}
var INHERITED = ["fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-linecap"];
function groupOf(children) {
  const shared = INHERITED.filter((name) => {
    const value = children[0]?.attributes[name];
    return value !== void 0 && children.every((child) => child.attributes[name] === value);
  });
  const attributes = Object.fromEntries(shared.map((name) => [name, children[0]?.attributes[name]]));
  const trimmed = children.map((child) => ({
    ...child,
    attributes: Object.fromEntries(Object.entries(child.attributes).filter(([name]) => !shared.includes(name)))
  }));
  return element("g", attributes, trimmed);
}

// src/render/shapes.ts
var line = (at2) => ({ at: at2, arcRadius: null });
var arc = (radius, at2) => ({ at: at2, arcRadius: radius });
function cornersOf(type) {
  return CORNER_SHAPES.indexOf(type);
}
var STROKE_WIDTH = { thin: 1, medium: 2.5, thick: 4.5 };
var DOT2 = 0.01;
var DASH_SETTINGS = {
  longDash: { pattern: [10, 4], scalesWithStroke: false },
  shortDash: { pattern: [3, 9], scalesWithStroke: false },
  dashDot: { pattern: [9, 4, DOT2, 4], scalesWithStroke: true },
  dotted: { pattern: [DOT2, 4.5], scalesWithStroke: true }
};
var STYLES_WITH_ROUND_CAPS = ["dashDot", "dotted"];
var DOT_EXTRA_WIDTH = 0.5;
var SINE = (phase) => Math.sin(2 * Math.PI * phase);
var ZIGZAG_OFFSETS = [0, 1, 0, -1];
var ZIGZAG = (phase) => ZIGZAG_OFFSETS[Math.round(phase * ZIGZAG_OFFSETS.length) % ZIGZAG_OFFSETS.length];
var WAVE_SETTINGS = {
  wavy: { wavelength: 16, samplesPerWave: 24, profile: SINE },
  zigzag: { wavelength: 8, samplesPerWave: 4, profile: ZIGZAG }
};
var WAVE_AMPLITUDE = 2;
var SAMPLES_PER_SEGMENT = 200;
var TEARDROP_BODY_OFFSET = 0.25;
var TEARDROP_BODY_RADIUS = 0.7;
var LENS_HALF_HEIGHT = 0.5;
var ARROW_HEAD_BASE = -0.1;
var ARROW_HEAD_HALF_WIDTH = 0.6;
var ARROW_SHAFT_HALF_WIDTH = 0.3;
var ARROW_TAIL = 0.95;
var DART_BACK_HALF_WIDTH = 0.63;
var DART_BACK = 0.77;
var DART_NOTCH = 0.3;
var TOP = -Math.PI / 2;
var SQUARE_CORNERS = 4;
var TRIANGLE_CORNERS = 3;
var TRIANGLE_TIP = 50 * Math.PI / 180;
function at(items, index) {
  const item = items[index];
  if (item === void 0) throw new Error(`No item at index ${index}`);
  return item;
}
function pointOnCircle(center, radius, angle) {
  return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
}
function straightLine(from, to) {
  return (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
}
function circleSegments(radius) {
  return [arc(radius, (t) => pointOnCircle([0, 0], radius, TOP + 2 * Math.PI * t))];
}
function teardropSegments(radius) {
  const tip = [0, -radius];
  const bodyCenter = [0, radius * TEARDROP_BODY_OFFSET];
  const bodyRadius = radius * TEARDROP_BODY_RADIUS;
  const tipToCenter = bodyCenter[1] - tip[1];
  const tangentAngle = Math.acos(bodyRadius / tipToCenter);
  const arcStart = TOP + tangentAngle;
  const arcEnd = TOP + 2 * Math.PI - tangentAngle;
  const onBody = (angle) => pointOnCircle(bodyCenter, bodyRadius, angle);
  return [
    line(straightLine(tip, onBody(arcStart))),
    arc(bodyRadius, (t) => onBody(arcStart + (arcEnd - arcStart) * t)),
    line(straightLine(onBody(arcEnd), tip))
  ];
}
function lensSegments(radius) {
  const halfHeight = radius * LENS_HALF_HEIGHT;
  const arcRadius = (radius ** 2 + halfHeight ** 2) / (2 * halfHeight);
  const centerOffset = arcRadius - halfHeight;
  const cornerAngle = Math.asin(centerOffset / arcRadius);
  const span = Math.PI - 2 * cornerAngle;
  const upperArc = (angle) => pointOnCircle([0, centerOffset], arcRadius, -angle);
  const mirror = ([x, y]) => [x, -y];
  return [
    arc(arcRadius, (t) => upperArc(Math.PI - cornerAngle - span * t)),
    arc(arcRadius, (t) => mirror(upperArc(cornerAngle + span * t)))
  ];
}
function closedLines(corners) {
  return corners.map((corner, k) => line(straightLine(corner, at(corners, (k + 1) % corners.length))));
}
function polygonSegments(corners, radius) {
  return closedLines(polygonVertices(corners, radius));
}
function polygonVertices(corners, radius) {
  return cornerTurns(corners).map((turn) => pointOnCircle([0, 0], radius, TOP + turn));
}
function cornerTurns(corners) {
  if (corners === TRIANGLE_CORNERS) return [0, Math.PI - TRIANGLE_TIP, Math.PI + TRIANGLE_TIP];
  const first = corners === SQUARE_CORNERS ? Math.PI / 4 : 0;
  return Array.from({ length: corners }, (_, k) => first + 2 * Math.PI * k / corners);
}
function arrowSegments(radius) {
  const [head, headWidth, shaftWidth, tail] = [ARROW_HEAD_BASE, ARROW_HEAD_HALF_WIDTH, ARROW_SHAFT_HALF_WIDTH, ARROW_TAIL].map((share) => share * radius);
  return closedLines([[0, -radius], [headWidth, head], [shaftWidth, head], [shaftWidth, tail], [-shaftWidth, tail], [-shaftWidth, head], [-headWidth, head]]);
}
function dartSegments(radius) {
  const [backWidth, back, notch] = [DART_BACK_HALF_WIDTH, DART_BACK, DART_NOTCH].map((share) => share * radius);
  return closedLines([[0, -radius], [backWidth, back], [0, notch], [-backWidth, back]]);
}
function segmentsFor(type, radius) {
  switch (type) {
    case "circle":
      return circleSegments(radius);
    case "teardrop":
      return teardropSegments(radius);
    case "lens":
      return lensSegments(radius);
    case "arrow":
      return arrowSegments(radius);
    case "dart":
      return dartSegments(radius);
    default:
      return polygonSegments(cornersOf(type), radius);
  }
}
function sample({ at: segment, arcRadius }) {
  const points = [];
  const distances = [];
  for (let i = 0; i <= SAMPLES_PER_SEGMENT; i++) {
    const point = segment(i / SAMPLES_PER_SEGMENT);
    const previous = points[i - 1];
    distances.push(previous ? at(distances, i - 1) + Math.hypot(point[0] - previous[0], point[1] - previous[1]) : 0);
    points.push(point);
  }
  return { points, arcRadius, distances, length: at(distances, SAMPLES_PER_SEGMENT) };
}
function pointAtDistance(segment, distance2) {
  const { points, distances } = segment;
  let i = 1;
  while (i < SAMPLES_PER_SEGMENT && at(distances, i) < distance2) i++;
  const [from, to] = [at(points, i - 1), at(points, i)];
  const [fromDistance, toDistance] = [at(distances, i - 1), at(distances, i)];
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const stepLength = Math.hypot(dx, dy) || 1;
  const progress = (distance2 - fromDistance) / (toDistance - fromDistance || 1);
  return {
    point: [from[0] + dx * progress, from[1] + dy * progress],
    normal: [-dy / stepLength, dx / stepLength]
  };
}
function wavyPoints(segment, settings) {
  const waveCount = Math.max(1, Math.round(segment.length / settings.wavelength));
  const stepCount = waveCount * settings.samplesPerWave;
  const points = [];
  for (let step = 0; step < stepCount; step++) {
    const { point, normal } = pointAtDistance(segment, step / stepCount * segment.length);
    const phase = step % settings.samplesPerWave / settings.samplesPerWave;
    const offset = WAVE_AMPLITUDE * settings.profile(phase);
    points.push([point[0] + normal[0] * offset, point[1] + normal[1] * offset]);
  }
  return points;
}
function isWavy(style) {
  return style in WAVE_SETTINGS;
}
function isDashed(style) {
  return style in DASH_SETTINGS;
}
function isKnownStyle(style) {
  return style === "solid" || style in DASH_SETTINGS || style in WAVE_SETTINGS;
}
function toPathData(points) {
  return "M" + points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L") + "Z";
}
function plainPathData(segments) {
  const point = ([x, y]) => `${formatNumber(x)},${formatNumber(y)}`;
  const quarter = SAMPLES_PER_SEGMENT / 4;
  const commands = segments.map(({ points, arcRadius }, index) => {
    const end = at(points, SAMPLES_PER_SEGMENT);
    if (arcRadius === null) return index === segments.length - 1 ? "" : `L${point(end)}`;
    const radius = formatNumber(arcRadius);
    const half = (from) => {
      const [a, b, c] = [at(points, from), at(points, from + quarter), at(points, from + 2 * quarter)];
      const clockwise = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0 ? 1 : 0;
      return `A${radius},${radius} 0 0 ${clockwise} ${point(c)}`;
    };
    return half(0) + half(2 * quarter);
  });
  return `M${point(at(at(segments, 0).points, 0))}${commands.join("")}Z`;
}
var geometryCache = /* @__PURE__ */ new Map();
var outlineCache = /* @__PURE__ */ new Map();
function geometry(type, radius) {
  const key = `${type}|${radius}`;
  let entry = geometryCache.get(key);
  if (!entry) {
    const segments = segmentsFor(type, radius).map(sample);
    const length = segments.reduce((sum, segment) => sum + segment.length, 0);
    entry = { segments, length };
    geometryCache.set(key, entry);
  }
  return entry;
}
function outline(type, radius, style) {
  const wave = isWavy(style) ? style : "plain";
  const key = `${type}|${radius}|${wave}`;
  let entry = outlineCache.get(key);
  if (!entry) {
    const { segments, length } = geometry(type, radius);
    const d = wave === "plain" ? plainPathData(segments) : toPathData(segments.flatMap((segment) => wavyPoints(segment, WAVE_SETTINGS[wave])));
    entry = { d, length };
    outlineCache.set(key, entry);
  }
  return entry;
}
function strokePx(strokeWidth) {
  if (!Object.prototype.hasOwnProperty.call(STROKE_WIDTH, strokeWidth)) {
    throw new Error(`Unknown stroke width: ${String(strokeWidth)} (use thin, medium or thick)`);
  }
  return STROKE_WIDTH[strokeWidth];
}
function patternScale(px2) {
  return 1 + (px2 - STROKE_WIDTH.thin) / (STROKE_WIDTH.thick - STROKE_WIDTH.thin);
}
function fitToLength(pattern, contourLength) {
  const repeatLength = pattern.reduce((sum, value) => sum + value, 0);
  const repeats = Math.max(1, Math.round(contourLength / repeatLength));
  const stretch = contourLength / repeats / repeatLength;
  return pattern.map((value) => value * stretch);
}
function dashArray(style, px2, contourLength) {
  const { pattern, scalesWithStroke } = DASH_SETTINGS[style];
  const scale = scalesWithStroke ? patternScale(px2) : 1;
  const scaled = pattern.map((value) => value === DOT2 ? DOT2 : value * scale);
  return fitToLength(scaled, contourLength).map((value) => value.toFixed(2)).join(" ");
}
function placement([x, y], rotation) {
  return rotation === 0 ? `translate(${x} ${y})` : `translate(${x} ${y}) rotate(${rotation})`;
}
function outlineOf(shape) {
  const {
    type,
    center,
    radius,
    lineStyle = "solid",
    strokeWidth = "thin",
    fill = WHITE,
    rotation = 0
  } = shape;
  const px2 = strokePx(strokeWidth);
  const { d, length } = outline(type, radius, lineStyle);
  const attributes = {
    d,
    fill,
    stroke: LINE_COLOR,
    "stroke-width": String(lineStyle === "dotted" ? px2 + DOT_EXTRA_WIDTH : px2),
    transform: placement(center, rotation)
  };
  if (isDashed(lineStyle)) {
    attributes["stroke-dasharray"] = dashArray(lineStyle, px2, length);
  }
  if (STYLES_WITH_ROUND_CAPS.includes(lineStyle)) {
    attributes["stroke-linecap"] = "round";
  }
  return element("path", attributes);
}
function spiralGapOf(elements) {
  return spiralGap([...elements].filter((element2) => element2.strokes !== void 0).map((element2) => element2.lineStyle));
}
function checkSpiral(spiral) {
  const { corners, radius, strokes, outerStroke = 1, gap, lineStyle = "solid", strokeWidth = "thin" } = spiral;
  const type = CORNER_SHAPES[corners];
  if (type === void 0 || SPIRAL_STROKE_CAPS[type] === void 0) throw new Error(`Unknown spiral: ${String(corners)} corners (use 3, 4, 5 or 6)`);
  if (!SPIRAL_GAPS.includes(gap)) throw new Error(`The gap between the turns of a spiral is ${SPIRAL_GAPS.join(" or ")} px, not ${String(gap)}`);
  if (!(isKnownStyle(lineStyle) && spiralLineStyleAllowed(type, lineStyle))) throw new Error(`A ${type} spiral cannot be ${String(lineStyle)}`);
  if (gap < spiralGap([lineStyle])) throw new Error(`A ${lineStyle} spiral needs a gap of ${spiralGap([lineStyle])} px between the turns`);
  if (!spiralStrokeWidthAllowed(lineStyle, strokeWidth)) throw new Error(`A ${lineStyle} spiral cannot be ${String(strokeWidth)}`);
  const maxStrokes = spiralMaxStrokes(type, radius, gap);
  if (!(Number.isInteger(outerStroke) && outerStroke >= 1)) throw new Error(`The outer stroke of a spiral is 1 or more, not ${String(outerStroke)}`);
  const innermost = outerStroke - 1 + strokes;
  if (!(Number.isInteger(strokes) && strokes >= 1 && innermost <= maxStrokes)) {
    throw new Error(`${String(strokes)} strokes from stroke ${outerStroke}: a ${type} spiral of radius ${radius} has 1 to ${maxStrokes} strokes`);
  }
  return type;
}
function sideLine([x1, y1], [x2, y2], inward) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const normal = [(y1 - y2) / length, (x2 - x1) / length];
  return { normal, offset: normal[0] * x1 + normal[1] * y1 + inward };
}
function crossingOf(a, b) {
  const determinant = a.normal[0] * b.normal[1] - a.normal[1] * b.normal[0];
  return [
    (a.offset * b.normal[1] - a.normal[1] * b.offset) / determinant,
    (a.normal[0] * b.offset - a.offset * b.normal[0]) / determinant
  ];
}
function spiralPointsAlong(corners, strokes, gap) {
  const count2 = corners.length;
  const turn = 2 * Math.PI / count2;
  const inwardOf = (stroke) => gap / count2 * (stroke - Math.sin(stroke * turn) / Math.sin(turn));
  const lineOf = (stroke) => {
    const side2 = (stroke + count2) % count2;
    return sideLine(at(corners, side2), at(corners, (side2 + 1) % count2), inwardOf(stroke));
  };
  return Array.from({ length: strokes + 1 }, (_unused, index) => crossingOf(lineOf(index - 1), lineOf(index)));
}
function spiralPoints(spiral) {
  const { corners, radius, strokes, outerStroke = 1, gap } = spiral;
  const type = checkSpiral(spiral);
  const outer = polygonVertices(corners, radius);
  const xs = outer.map(([x]) => x);
  const ys = outer.map(([, y]) => y);
  if (Math.max(...xs) - Math.min(...xs) > SPIRAL_MAX_EXTENT || Math.max(...ys) - Math.min(...ys) > SPIRAL_MAX_EXTENT) {
    throw new Error(`A ${type} spiral of radius ${radius} is wider than ${SPIRAL_MAX_EXTENT} px`);
  }
  return spiralPointsAlong(outer, outerStroke - 1 + strokes, gap).slice(outerStroke - 1);
}
function strokeDashArray(style, px2, strokeLength) {
  const { pattern, scalesWithStroke } = DASH_SETTINGS[style];
  const scale = scalesWithStroke ? patternScale(px2) : 1;
  const scaled = pattern.map((value) => value === DOT2 ? DOT2 : value * scale);
  const firstDash = at(scaled, 0);
  const repeatLength = scaled.reduce((sum, value) => sum + value, 0);
  const repeats = Math.max(1, Math.round((strokeLength - firstDash) / repeatLength));
  const stretch = strokeLength / (repeats * repeatLength + firstDash);
  const array = [];
  for (let r = 0; r < repeats; r++) array.push(...scaled.map((value) => value * stretch));
  array.push(firstDash * stretch, strokeLength);
  return array.map((value) => value.toFixed(2)).join(" ");
}
function spiralOf(spiral) {
  const { center, lineStyle = "solid", strokeWidth = "thin", rotation = 0 } = spiral;
  const px2 = strokePx(strokeWidth);
  const strokes = strokesOf(spiralPoints(spiral));
  const common = { fill: "none", stroke: LINE_COLOR };
  const node = (tag, attributes) => element(tag, { ...common, ...attributes });
  const group = (children) => element("g", { transform: placement(center, rotation) }, children);
  if (lineStyle === "solid" || isWavy(lineStyle)) {
    const points = strokes.flatMap(
      ([start, end]) => lineStyle === "solid" ? [start] : wavyPoints(sample(line(straightLine(start, end))), WAVE_SETTINGS[lineStyle])
    );
    points.push(at(strokes, strokes.length - 1)[1]);
    return group([
      node("polyline", { points: points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" "), "stroke-width": String(px2) })
    ]);
  }
  if (!isDashed(lineStyle)) throw new Error(`Unknown line style ${String(lineStyle)}`);
  const width = String(lineStyle === "dotted" ? px2 + DOT_EXTRA_WIDTH : px2);
  return group(strokes.map(([[x1, y1], [x2, y2]]) => node("line", {
    x1: x1.toFixed(1),
    y1: y1.toFixed(1),
    x2: x2.toFixed(1),
    y2: y2.toFixed(1),
    "stroke-width": width,
    "stroke-dasharray": strokeDashArray(lineStyle, px2, Math.hypot(x2 - x1, y2 - y1)),
    "stroke-linecap": STYLES_WITH_ROUND_CAPS.includes(lineStyle) ? "round" : "butt"
  })));
}
function strokesOf(points) {
  return points.slice(1).map((end, k) => [at(points, k), end]);
}

// src/checks/legibility.ts
var SECTOR_COLOR = "black";
function describe(element2) {
  return `${element2.lineStyle} ${element2.strokeWidth} ${element2.type}`;
}
function isSpiral(element2) {
  return element2.strokes !== void 0;
}
function spiralProblem(element2, gap) {
  if (!spiralLineStyleAllowed(element2.type, element2.lineStyle)) return `${element2.lineStyle} hides the strokes of a ${element2.type} spiral`;
  if (!spiralStrokeWidthAllowed(element2.lineStyle, element2.strokeWidth)) return `${element2.strokeWidth} ${element2.lineStyle} turns of a spiral touch`;
  const most = spiralMaxStrokes(element2.type, element2.radius, gap);
  const innermost = (element2.outerStroke ?? 1) - 1 + (element2.strokes ?? 0);
  if (innermost > most) return `${innermost} strokes on a ${element2.type} spiral of radius ${element2.radius} leave no hole: at most ${most}`;
  return null;
}
function elementProblem(element2, gap) {
  if (isSpiral(element2)) return spiralProblem(element2, gap);
  const most = maxSectorPieces(element2.type);
  if (element2.sectorPieces !== void 0 && element2.sectorPieces > most) return `a ${element2.type} divided into ${element2.sectorPieces} pieces: at most ${most}, or its pieces are slivers`;
  if (isLegibleSize(element2)) return null;
  return `${describe(element2)} at ${element2.radius} px is below its minimum of ${minimumRadius(element2)} px`;
}
function strokeProblems(picture) {
  const strokes = picture.flatMap(({ ends }) => ends === void 0 ? [] : [ends]);
  const crowded = strokes.some((first, index) => strokes.slice(index + 1).some((second) => !strokesTellApart(first, second)));
  return crowded ? ["strokes too close to tell apart"] : [];
}
function nestingProblem(picture) {
  if (!picture.some((element2) => element2.region === "inner")) return null;
  const outer = picture.filter((element2) => element2.region === "outer");
  if (outer.length > 1) return `${outer.length} outer figures: the inner figure sits in only one`;
  const [shape] = outer;
  if (shape === void 0) return null;
  if (isSpiral(shape)) return spiralHoldsInnerFigure(shape.type) ? null : `the hole of a ${shape.type} spiral has no room for an inner figure`;
  if (!outerShapeAllowed(shape.type)) return `a ${shape.type} leaves no room for an inner figure`;
  if (shape.fill !== OUTER_FILL) return `a ${shape.fill} outer figure hides the inner figure`;
  return null;
}
function filledColor(element2) {
  if (isSpiral(element2)) return null;
  if ((element2.sectors ?? 0) > 0) return SECTOR_COLOR;
  return element2.fill === OUTER_FILL || element2.fill === NO_FILL ? null : element2.fill;
}
function strokeReach(element2) {
  if (element2.type === DOT) return 0;
  return (STROKE_WIDTH[element2.strokeWidth] ?? 0) / 2;
}
function sameFigure(a, b) {
  return a.place !== null && b.place !== null && a.region === b.region && a.type === b.type && a.size === b.size;
}
function meet2(lower, upper) {
  const distance2 = Math.hypot(lower.center[0] - upper.center[0], lower.center[1] - upper.center[1]);
  return distance2 < lower.radius + strokeReach(lower) + upper.radius + strokeReach(upper) + HALO_WIDTH;
}
function haloProblems(picture) {
  return picture.map((upper, index) => {
    if (upper.halo === true) return null;
    const lower = picture.slice(0, index).find((below) => filledColor(below) === upper.fill && !sameFigure(below, upper) && meet2(below, upper));
    return lower === void 0 ? null : `a ${upper.fill} ${upper.type} on the ${upper.fill} ${lower.type} below it has no halo and merges into it`;
  });
}
function problemsIn({ where, picture }, gap) {
  const problems = [...picture.map((element2) => elementProblem(element2, gap)), nestingProblem(picture), ...haloProblems(picture), ...strokeProblems(picture)];
  return problems.flatMap((problem) => problem === null ? [] : [finding("legibility", "error", where, problem)]);
}
function typeDifferences(a, b) {
  if (a.length !== b.length) return null;
  const pairs = a.map((element2, index) => [element2, b[index]]);
  const differs = (x, y) => y === void 0 || JSON.stringify({ ...x, type: "" }) !== JSON.stringify({ ...y, type: "" });
  if (pairs.some(([x, y]) => differs(x, y))) return null;
  return pairs.flatMap(([x, y]) => y === void 0 || x.type === y.type ? [] : [[x, y]]);
}
function confusions(context) {
  const options2 = context.scene?.options ?? [];
  const solution = options2[context.puzzle.answer];
  if (solution === void 0) return [];
  return options2.flatMap((picture, index) => {
    if (index === context.puzzle.answer) return [];
    const pair = typeDifferences(solution, picture)?.find(([x, y]) => isConfusable(x.type, y.type, x));
    return pair === void 0 ? [] : [finding("legibility", "error", `option ${optionLetter(index)}`, `its ${pair[1].type} is hard to tell from the solution's ${pair[0].type}`)];
  });
}
function shortEnds(context) {
  const ends = twoEndsOf(context.puzzle.features);
  if (ends === void 0) return [];
  const { inner, outer } = ends;
  const short = (where, valueOf) => tooFewStrokes(valueOf(inner), valueOf(outer)) ? [finding("legibility", "error", where, `its spiral has fewer than ${SPIRAL_MIN_STROKES_BETWEEN_ENDS} strokes`)] : [];
  return [
    ...ALL_POSITIONS.flatMap((position) => short(`field ${position.row},${position.column}`, (feature) => valueAt(feature.values, position))),
    ...context.puzzle.options.flatMap((option, index) => short(`option ${optionLetter(index)}`, (feature) => optionValue(option, feature.name)))
  ];
}
var legibility = {
  name: "legibility",
  dependsOn: "scene",
  run: (context) => {
    const located = pictures(context);
    const gap = spiralGapOf(located.flatMap(({ picture }) => picture));
    return [...shortEnds(context), ...located.flatMap((entry) => problemsIn(entry, gap)), ...confusions(context)];
  }
};

// src/checks/noCenter.ts
var MIN_VALUES_FOR_CENTER = 3;
function isOnlyMinimum(sums, index) {
  const own = sums[index];
  return own !== void 0 && sums.every((sum, other) => other === index || sum > own);
}
function optionDistance(layers, a, b) {
  return layers.reduce((sum, layer) => sum + distance(layer.kind, optionValue(a, layer.name), optionValue(b, layer.name)), 0);
}
function overall(context) {
  const { options: options2, answer } = context.puzzle;
  const sums = options2.map((option) => options2.reduce((sum, other) => sum + optionDistance(context.layers, option, other), 0));
  return isOnlyMinimum(sums, answer) ? [finding("noCenter", "error", null, "the solution is the only option closest to all others")] : [];
}
function withinLayer(context, layer) {
  const values = [...new Set(context.puzzle.options.map((option) => optionValue(option, layer.name)))];
  if (values.length < MIN_VALUES_FOR_CENTER) return [];
  const sums = values.map((value) => values.reduce((sum, other) => sum + distance(layer.kind, value, other), 0));
  const index = values.indexOf(context.solutionValue(layer));
  return isOnlyMinimum(sums, index) ? [finding("noCenter", "error", layer.name, "the solution value is the only one closest to the other values")] : [];
}
var noCenter = {
  name: "noCenter",
  dependsOn: "options",
  run: (context) => [...overall(context), ...context.layers.flatMap((layer) => withinLayer(context, layer))]
};

// src/checks/noMajority.ts
var noMajority = {
  name: "noMajority",
  dependsOn: "options",
  run: (context) => context.layers.flatMap((layer) => {
    const counts = /* @__PURE__ */ new Map();
    for (const option of context.puzzle.options) {
      const value = optionValue(option, layer.name);
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    const solution = context.solutionValue(layer);
    const solutionCount = counts.get(solution) ?? 0;
    const wrongCounts2 = [...counts].filter(([value]) => value !== solution).map(([, count2]) => count2);
    const mostWrong = Math.max(0, ...wrongCounts2);
    if (solutionCount <= mostWrong) return [];
    const message = `the solution value appears ${solutionCount} times, the most frequent wrong value ${mostWrong} times`;
    return [finding("noMajority", "error", layer.name, message)];
  })
};

// src/checks/noise.ts
var MATRIX_PATTERNS = ["latin", "distributeThree"];
var TURNING_FAMILIES = ["symmetryStep"];
function linePattern(feature, values) {
  const [a, b, c] = values;
  if (a === b && b === c) return "constant";
  if (feature.kind.type !== "ordinal" && feature.kind.type !== "cyclic") return null;
  const wrap = wrapFor(feature.kind);
  for (let step = -MAX_STEP; step <= MAX_STEP; step++) {
    if (step !== 0 && wrap(a + step) === b && wrap(b + step) === c) return "a progression";
  }
  return null;
}
function linePatterns(feature) {
  return LINE_SCOPES.flatMap(
    (scope) => linesOf(scope).flatMap((line2, index) => {
      const pattern = linePattern(feature, lineValues(feature.values, line2));
      return pattern === null ? [] : [finding("noise", "error", feature.name, `noise forms ${pattern} in ${scopeWord(scope)} ${index + 1}`)];
    })
  );
}
function matrixPatterns(feature) {
  return rulesFor(feature.kind, feature.attribute).filter((rule) => MATRIX_PATTERNS.includes(rule.id.family) && ruleHolds(rule, feature.values)).map((rule) => finding("noise", "error", feature.name, `noise forms ${rule.key}`));
}
function singlesOutSolution(kind, values, answer) {
  const solution = values[answer];
  if (solution === void 0) return null;
  const others = values.filter((_value, index) => index !== answer);
  if (kind.type === "ordinal" || kind.type === "cyclic") {
    if (others.every((value) => value < solution)) return "the solution has the only largest value";
    if (others.every((value) => value > solution)) return "the solution has the only smallest value";
    return null;
  }
  return others.includes(solution) ? null : `the solution alone has ${formatValue(kind, solution)}`;
}
function extremeSolution(context, feature) {
  const values = context.puzzle.options.map((option) => optionValue(option, feature.name));
  const message = singlesOutSolution(feature.kind, values, context.puzzle.answer);
  return message === null ? [] : [finding("noise", "error", feature.name, message)];
}
function hidesTurning(context, feature) {
  if (feature.attribute !== "rotation") return [];
  const turning = context.layers.some((layer) => {
    const rule = layer.rule;
    if (rule === null) return false;
    if (layer.attribute === "rotation") return true;
    const post = rule.params["post"];
    return TURNING_FAMILIES.includes(rule.family) || typeof post === "string" && post !== "complement";
  });
  return turning ? [finding("noise", "error", feature.name, "rotation noise next to a turning or mirroring rule")] : [];
}
var noise = {
  name: "noise",
  dependsOn: "options",
  run: (context) => context.puzzle.features.filter((feature) => feature.role === "noise").flatMap((feature) => [
    ...linePatterns(feature),
    ...matrixPatterns(feature),
    ...extremeSolution(context, feature),
    ...hidesTurning(context, feature)
  ])
};

// src/checks/options.ts
var OPTIONS_FOR_ONE_LAYER = 4;
var OPTIONS_FOR_MORE_LAYERS = 8;
var WIDE_LAYER_VALUES = 4;
function signature(option, features) {
  return features.map((feature) => optionValue(option, feature.name)).join("|");
}
function countProblems2(context) {
  const layers = context.layers.length;
  const forOne = context.layers.some((layer) => isStrokeFeature(layer.kind)) ? STROKE_FIGURE_OPTIONS : OPTIONS_FOR_ONE_LAYER;
  const expected = layers <= 1 ? forOne : OPTIONS_FOR_MORE_LAYERS;
  const found = context.puzzle.options.length;
  if (found === expected) return [];
  const needs = layers === 1 ? "1 layer needs" : `${layers} layers need`;
  return [finding("options", "error", null, `${needs} ${expected} options, found ${found}`)];
}
function duplicates(context) {
  const seen = /* @__PURE__ */ new Map();
  return context.puzzle.options.flatMap((option, index) => {
    const key = signature(option, context.ruled);
    const first = seen.get(key);
    if (first === void 0) {
      seen.set(key, index);
      return [];
    }
    return [finding("options", "error", null, `options ${optionLetter(first)} and ${optionLetter(index)} are equal`)];
  });
}
function matchesOfQuestion(context) {
  const matching = context.puzzle.options.filter(
    (option) => context.layers.every((layer) => optionValue(option, layer.name) === valueAt(layer.values, context.puzzle.question))
  );
  return matching.length === 1 ? [] : [finding("options", "error", null, `${matching.length} options match the "?" field, expected exactly 1`)];
}
function valuesOf(context, feature) {
  return new Set(context.puzzle.options.map((option) => optionValue(option, feature.name)));
}
function completeness(context) {
  const combinations = context.layers.reduce((product, layer) => product * valuesOf(context, layer).size, 1);
  const distinct2 = new Set(context.puzzle.options.map((option) => signature(option, context.layers))).size;
  if (combinations === distinct2 && distinct2 === context.puzzle.options.length) return [];
  return [finding("options", "error", null, "not every combination of the layer values appears exactly once")];
}
function wideLayer(context) {
  const [first, second] = context.layers;
  if (context.layers.length !== 2 || first === void 0 || second === void 0) return [];
  const [wide, narrow] = valuesOf(context, first).size >= valuesOf(context, second).size ? [first, second] : [second, first];
  const wideDifficulty = context.intendedRule(wide)?.difficulty;
  const narrowDifficulty = context.intendedRule(narrow)?.difficulty;
  if (wideDifficulty === void 0 || narrowDifficulty === void 0 || narrowDifficulty <= wideDifficulty) return [];
  if ((narrow.variants ?? domainOf(narrow.kind).length) < WIDE_LAYER_VALUES) return [];
  return [finding("options", "error", null, `${narrow.name} has the higher rule difficulty and should get the ${WIDE_LAYER_VALUES} values`)];
}
function constants(context) {
  return context.puzzle.features.filter((feature) => feature.role === "constant").filter((feature) => valuesOf(context, feature).size > 1).map((feature) => finding("options", "error", feature.name, "a constant feature has the same value in every option"));
}
var options = {
  name: "options",
  dependsOn: "options",
  run: (context) => [
    ...countProblems2(context),
    ...duplicates(context),
    ...matchesOfQuestion(context),
    ...completeness(context),
    ...wideLayer(context),
    ...constants(context)
  ]
};

// src/checks/questionPosition.ts
var LAST_FIELD = 2;
function operationProblem(context, layer) {
  const rule = context.intendedRule(layer);
  if (rule === void 0 || rule.form !== "line" || rule.operation === "none") return [];
  if (positionInLine(rule.scope, context.puzzle.question) === LAST_FIELD) return [];
  if (rule.operation === "forwardOnly") {
    return [finding("questionPosition", "error", layer.name, `${rule.key} cannot be computed backward, so the "?" must be on field 3`)];
  }
  return [];
}
var questionPosition = {
  name: "questionPosition",
  dependsOn: "matrix",
  run: (context) => context.layers.flatMap((layer) => operationProblem(context, layer))
};

// src/checks/realWork.ts
var VISIBLE_LINE_SCOPES = ["row", "column"];
function fullyVisibleLines(context, scope) {
  const { hidden, question } = context.puzzle;
  return linesOf(scope).filter((line2) => !isOnLine(line2, question) && !hidden.some((position) => isOnLine(line2, position)));
}
function judgesSingleLines(rule) {
  const scope = rule.id.scope;
  return VISIBLE_LINE_SCOPES.some((candidate) => candidate === scope) && (rule.form === "line" || rule.symbolic);
}
function excludedByPartlyHiddenLine(context, layer) {
  const intended = context.intendedRule(layer);
  if (intended === void 0) return true;
  const view2 = context.baseView(layer);
  const budget = intended.descriptionLength + context.margin;
  const consistent = new Set(context.candidatesOf(view2).map((candidate) => candidate.rule.key));
  return rulesFor(layer.kind, layer.attribute).some((rule) => {
    if (rule.key === intended.key || rule.descriptionLength > budget || consistent.has(rule.key) || !judgesSingleLines(rule)) return false;
    const scope = VISIBLE_LINE_SCOPES.find((candidate) => candidate === rule.id.scope) ?? "row";
    return fullyVisibleLines(context, scope).some((line2) => {
      const unknown = ALL_POSITIONS.filter((position) => !isOnLine(line2, position));
      return solveRule(context.puzzle, view2, rule, { unknown, firstOnly: true, meter: context.meter }) !== null;
    });
  });
}
var realWork = {
  name: "realWork",
  dependsOn: "matrix",
  run: (context) => {
    if (context.puzzle.hidden.length === 0) return [];
    if (context.layers.some((layer) => excludedByPartlyHiddenLine(context, layer))) return [];
    const message = "no obvious alternative rule fits a fully visible line and fails only on a partly hidden one";
    return [finding("realWork", "error", null, message)];
  }
};

// src/eliminate.ts
function eliminate(puzzle, constraints) {
  return puzzle.options.flatMap(
    (option, index) => constraints.every((constraint) => constraint.allowed.has(constraint.view.valueOfOption(option))) ? [index] : []
  );
}

// src/rules/equivalence.ts
var MAX_COMPARED_DOMAIN = 512;
function sameFunction(kind, first, second) {
  if (first.form !== "line" || second.form !== "line" || first.scope !== second.scope) return false;
  const computeFirst = first.third;
  const computeSecond = second.third;
  if (computeFirst === null || computeSecond === null) return false;
  const domain = domainOf(kind);
  if (domain.length > MAX_COMPARED_DOMAIN) return false;
  return domain.every((a) => domain.every((b) => computeFirst(a, b) === computeSecond(a, b)));
}

// src/checks/shortcut.ts
function keptOptions(context, layer, view2, candidate) {
  const others = context.layers.filter((other) => other !== layer).map((other) => ({ view: context.baseView(other), allowed: /* @__PURE__ */ new Set([context.solutionValue(other)]) }));
  return eliminate(context.puzzle, [{ view: view2, allowed: candidate.solutions }, ...others]);
}
function isBetter(candidate, known) {
  if (known === void 0) return true;
  const current = known.candidate;
  return candidate.rule.difficulty < current.rule.difficulty || candidate.rule.difficulty === current.rule.difficulty && candidate.descriptionLength < current.descriptionLength;
}
function easierCandidates(context, layer) {
  const intended = context.intendedRule(layer);
  if (intended === void 0) return [];
  return context.viewsOfFeature(layer).flatMap(
    (view2) => context.candidatesOf(view2).filter((candidate) => candidate.rule.toolkit && candidate.rule.difficulty < intended.difficulty).filter((candidate) => !(view2.extraDescriptionLength === 0 && sameFunction(layer.kind, candidate.rule, intended))).map((candidate) => ({ view: view2, candidate }))
  );
}
function shortcutsFor(context, layer) {
  const found = /* @__PURE__ */ new Map();
  for (const { view: view2, candidate } of easierCandidates(context, layer)) {
    const kept = keptOptions(context, layer, view2, candidate);
    const key = `${view2.name}:${kept.join()}`;
    if (kept.includes(context.puzzle.answer) && isBetter(candidate, found.get(key))) found.set(key, { view: view2, candidate, kept });
  }
  return [...found.values()];
}
function hardestLayers(context) {
  const difficulties = context.layers.map((layer) => ({ layer, difficulty: context.intendedRule(layer)?.difficulty }));
  const hardest = Math.max(...difficulties.map(({ difficulty }) => difficulty ?? -Infinity));
  return difficulties.filter(({ difficulty }) => difficulty === hardest).map(({ layer }) => layer);
}
function unionShortcuts(context) {
  const found = /* @__PURE__ */ new Map();
  for (const view2 of context.unionViews()) {
    for (const candidate of context.candidatesOf(view2).filter(({ rule }) => rule.toolkit)) {
      const kept = eliminate(context.puzzle, [{ view: view2, allowed: candidate.solutions }]);
      const key = `${view2.name}:${kept.join()}`;
      if (kept.includes(context.puzzle.answer) && isBetter(candidate, found.get(key))) found.set(key, { view: view2, candidate, kept });
    }
  }
  return [...found.values()];
}
function report(context, shortcut2, stillNeeded) {
  const { view: view2, candidate, kept } = shortcut2;
  const rule = `${candidate.rule.key} (difficulty ${candidate.rule.difficulty})`;
  if (kept.length === 1) {
    const leads = `${rule} alone leads to option ${optionLetter(context.puzzle.answer)}`;
    if (stillNeeded.length === 0) return finding("shortcut", "error", view2.name, leads);
    const names = stillNeeded.map((layer) => layer.name).join(" and ");
    return finding("shortcut", "warning", view2.name, `${leads}; ${names} still needs the hardest rule`);
  }
  const blockers = kept.filter((index) => index !== context.puzzle.answer).map(optionLetter);
  const verb = blockers.length === 1 ? "blocks" : "block";
  return finding("shortcut", "info", view2.name, `${rule} leaves options ${kept.map(optionLetter).join(", ")}; ${blockers.join(", ")} ${verb} the shortcut`);
}
function run(context) {
  if (context.unionViews().length > 0) return unionShortcuts(context).map((shortcut2) => report(context, shortcut2, []));
  const found = context.layers.map((layer) => ({ layer, shortcuts: shortcutsFor(context, layer) }));
  const solvedBelow = new Set(found.filter(({ shortcuts }) => shortcuts.some(({ kept }) => kept.length === 1)).map(({ layer }) => layer));
  const stillNeeded = hardestLayers(context).filter((layer) => !solvedBelow.has(layer));
  return found.flatMap(({ shortcuts }) => shortcuts.map((shortcut2) => report(context, shortcut2, stillNeeded)));
}
var shortcut = {
  name: "shortcut",
  dependsOn: "options",
  run
};

// src/checks/strokeReadings.ts
var [byRow, byColumn, rising, falling] = ["constant/row", "constant/column", "latin(orientation=rising)/matrix", "latin(orientation=falling)/matrix"].map((id) => figureIndexOf(parseRuleId(id)));
var LAYER_PAIRS = [
  [rising, falling],
  [byRow, byColumn],
  ...[rising, falling].flatMap((latin) => [byRow, byColumn].map((constant) => [latin, constant]))
];
var FIGURES = [0, 1, 2];
var within2 = (figure, strokes) => (figure & ~strokes) === 0;
function canDiffer([first, second, third]) {
  return (first ?? []).some((a) => (second ?? []).some((b) => b !== a && (third ?? []).some((c) => c !== a && c !== b)));
}
function secondFigures({ reading, pair: [first, second], figures }, chosen) {
  const lower = [0, 0, 0];
  const upper = [-1, -1, -1];
  for (const { position, union } of reading.given) {
    const own = second(position);
    lower[own] |= union & ~chosen[first(position)];
    upper[own] &= union;
  }
  const found = FIGURES.map((index) => figures.filter((figure) => within2(lower[index], figure) && within2(figure, upper[index])));
  return found.every((list) => list.length > 0) ? found : null;
}
function addSums(search, sums, meter) {
  const { reading, pair: [first, second], figures } = search;
  const [one = [], two = [], three = []] = FIGURES.map((index) => {
    const shared = reading.given.filter(({ position }) => first(position) === index).reduce((strokes, { union }) => strokes & union, -1);
    return figures.filter((figure) => within2(figure, shared));
  });
  for (const a of one) {
    for (const b of two) {
      if (b === a) continue;
      meter.charge("matrix", three.length);
      for (const c of three) {
        if (c === a || c === b) continue;
        const chosen = [a, b, c];
        const others = secondFigures(search, chosen);
        if (others === null) continue;
        const asked = second(reading.question);
        for (const figure of others[asked]) {
          const sum = chosen[first(reading.question)] | figure;
          if (sums.has(sum) || !canDiffer(others.map((list, index) => index === asked ? [figure] : list))) continue;
          sums.add(sum);
          if (sums.size > 1) return;
        }
      }
    }
  }
}
function readingSums(reading, meter) {
  const sums = /* @__PURE__ */ new Set();
  const figures = figureCatalog(reading.layout).flat();
  for (const pair of LAYER_PAIRS) {
    addSums({ reading, pair, figures }, sums, meter);
    if (sums.size > 1) break;
  }
  return [...sums];
}
function readingOf({ puzzle, layers }) {
  const [layer] = layers;
  if (!isStrokeOverlay(puzzle.features) || layer?.kind.type !== "placeset" || !isStrokeLayout(layer.kind.layout)) return null;
  const given = ALL_POSITIONS.filter((position) => !samePosition(position, puzzle.question)).map((position) => ({
    position,
    union: layers.reduce((strokes, feature) => strokes | valueAt(feature.values, position), 0)
  }));
  return { layout: layer.kind.layout, given, question: puzzle.question };
}
var strokeReadings = {
  name: "strokeReadings",
  dependsOn: "matrix",
  run: (context) => {
    const reading = readingOf(context);
    if (reading === null || readingSums(reading, context.meter).length === 1) return [];
    return [finding("strokeReadings", "error", null, "the fields can be taken apart in ways that give different answers")];
  }
};

// src/checks/tables.ts
var SYMBOL_FAMILIES = ["symbolSum", "symbolDifference"];
var DIRECTIONS = ["row", "column"];
var NO_ENTRY = -1;
var CASES = SYMBOL_BASE * SYMBOL_BASE;
function emptyTable() {
  return new Int8Array(CASES).fill(NO_ENTRY);
}
function fits(table, digits, arrangement) {
  const [first, second, third] = digits;
  if (first === void 0 || second === void 0 || third === void 0) return false;
  for (let place = 0; place < first.length; place++) {
    const target = arrangement.symmetry === null ? place : arrangement.symmetry.permutation[place] ?? place;
    const pair = (first[place] ?? 0) * SYMBOL_BASE + (second[place] ?? 0);
    const known = table[pair] ?? NO_ENTRY;
    if (known === NO_ENTRY) table[pair] = third[target] ?? 0;
    else if (known !== third[target]) return false;
  }
  return true;
}
function isFull(line2, unknown) {
  return !line2.some((position) => unknown.some((other) => samePosition(other, position)));
}
function intendedSymbolRule(context, feature) {
  const intended = context.intendedRule(feature);
  if (feature.kind.type !== "symbols" || intended === void 0 || intended.form !== "line") return void 0;
  return SYMBOL_FAMILIES.includes(intended.id.family) ? intended : void 0;
}
function placesOf2(feature) {
  return feature.kind.type === "symbols" ? layoutOf(feature.kind.layout).size : 0;
}
function arrangementsOf(feature, intendedScope) {
  if (feature.kind.type !== "symbols") return [];
  const symmetries = layoutOf(feature.kind.layout).symmetries;
  const scopes = DIRECTIONS.includes(intendedScope) ? DIRECTIONS : [...DIRECTIONS, intendedScope];
  return scopes.flatMap((scope) => [{ scope, symmetry: null }, ...symmetries.map((symmetry) => ({ scope, symmetry }))]);
}
function symmetryOfPost(post) {
  return post === void 0 || post === "swap" ? void 0 : String(post);
}
function isIntendedArrangement(rule, arrangement) {
  return arrangement.scope === rule.scope && arrangement.symmetry?.name === symmetryOfPost(rule.id.params["post"]);
}
function describeArrangement(arrangement) {
  return `${arrangement.scope}s${arrangement.symmetry === null ? "" : `, then ${arrangement.symmetry.name}`}`;
}
function questionValues(context, feature, arrangement) {
  const key = `everyCase:questionValues:${feature.name}:${describeArrangement(arrangement)}`;
  return context.shared(key, () => searchQuestionValues(context, feature, arrangement));
}
function searchQuestionValues(context, feature, arrangement) {
  const { puzzle } = context;
  const size = placesOf2(feature);
  const digitsOf = (values) => values.map((value) => toDigits(value, size));
  const unknown = unknownPositions(puzzle);
  const lines = linesOf(arrangement.scope);
  const table = emptyTable();
  for (const line2 of lines.filter((candidate) => isFull(candidate, unknown))) {
    if (!fits(table, digitsOf(lineValues(feature.values, line2)), arrangement)) return null;
  }
  const questionLine = lines.find((line2) => line2.some((position) => samePosition(position, puzzle.question)));
  if (questionLine === void 0) return null;
  return completions(context, { feature, arrangement, line: questionLine, table });
}
function completions(context, { feature, arrangement, line: line2, table }) {
  const unknown = unknownPositions(context.puzzle);
  const size = placesOf2(feature);
  const open = line2.flatMap((position, step) => unknown.some((other) => samePosition(other, position)) ? [step] : []);
  const domain = SYMBOL_BASE ** size;
  const total = domain ** open.length;
  limitSearch("line", total, { view: feature.name, rule: "everyCase" });
  const questionStep = line2.findIndex((position) => samePosition(position, context.puzzle.question));
  const digitsOf = Array.from({ length: domain }, (_unused, value) => toDigits(value, size));
  const values = [...lineValues(feature.values, line2)];
  const digits = values.map((value) => toDigits(value, size));
  const scratch = emptyTable();
  const found = /* @__PURE__ */ new Set();
  for (let index = 0; index < total; index++) {
    open.forEach((step, slot) => {
      values[step] = Math.floor(index / domain ** slot) % domain;
      digits[step] = digitsOf[values[step] ?? 0] ?? [];
    });
    scratch.set(table);
    if (fits(scratch, digits, arrangement)) found.add(values[questionStep] ?? 0);
  }
  context.meter.charge("line", total);
  return found;
}

// src/checks/everyCase.ts
var SIDE_FAMILIES = ["sideSum", "sideDifference"];
var REQUIRED_CASES = [["11"], ["12", "21"], ["22"]];
function missingCases(context, feature, scope) {
  const size = placesOf2(feature);
  const unknown = unknownPositions(context.puzzle);
  const pairs = /* @__PURE__ */ new Set();
  for (const line2 of linesOf(scope).filter((candidate) => isFull(candidate, unknown))) {
    const [first, second] = lineValues(feature.values, line2).map((value) => toDigits(value, size));
    first?.forEach((digit, place) => pairs.add(`${digit}${second?.[place] ?? 0}`));
  }
  return REQUIRED_CASES.filter((alternatives) => !alternatives.some((pair) => pairs.has(pair))).map((alternatives) => {
    const [a, b] = [...alternatives[0] ?? ""];
    return finding("everyCase", "error", feature.name, `the full ${scope}s never show ${a} + ${b}`);
  });
}
function sideCases(context, feature) {
  const intended = context.intendedRule(feature);
  if (feature.kind.type !== "sides" || intended === void 0 || intended.form !== "line") return [];
  if (!SIDE_FAMILIES.includes(intended.id.family)) return [];
  const unknown = unknownPositions(context.puzzle);
  const cancels = linesOf(intended.scope).filter((line2) => isFull(line2, unknown)).some((line2) => {
    const [first = 0, second = 0, third = 0] = lineValues(feature.values, line2);
    return Math.abs(third) < Math.abs(first) + Math.abs(second);
  });
  return cancels ? [] : [finding("everyCase", "error", feature.name, `the full ${intended.scope}s never show elements canceling`)];
}
function openCases(context, feature) {
  const intended = intendedSymbolRule(context, feature);
  if (intended === void 0) return [];
  const truth = context.solutionValue(feature);
  const arrangement = arrangementsOf(feature, intended.scope).find((candidate) => isIntendedArrangement(intended, candidate));
  const values = arrangement === void 0 ? null : questionValues(context, feature, arrangement);
  if (arrangement === void 0 || values === null) return [];
  return [...values].filter((value) => value !== truth).map((value) => finding("everyCase", "error", feature.name, `the full ${describeArrangement(arrangement)} leave a case open: the "?" could also be ${formatValue(feature.kind, value)}`));
}
function checkFeature2(context, feature) {
  if (feature.kind.type === "sides") return sideCases(context, feature);
  const intended = intendedSymbolRule(context, feature);
  if (intended === void 0) return [];
  return [...missingCases(context, feature, intended.scope), ...openCases(context, feature)];
}
var everyCase = {
  name: "everyCase",
  dependsOn: "matrix",
  run: (context) => context.layers.flatMap((feature) => checkFeature2(context, feature))
};

// src/checks/tableCounterRule.ts
function optionsShowing(context, feature, value) {
  const others = context.layers.filter((layer) => layer.name !== feature.name);
  return context.puzzle.options.flatMap(
    (option, index) => index !== context.puzzle.answer && optionValue(option, feature.name) === value && others.every((layer) => optionValue(option, layer.name) === context.solutionValue(layer)) ? [index] : []
  );
}
function checkFeature3(context, feature) {
  const intended = intendedSymbolRule(context, feature);
  if (intended === void 0) return [];
  const truth = context.solutionValue(feature);
  const findings = [];
  for (const arrangement of arrangementsOf(feature, intended.scope)) {
    if (isIntendedArrangement(intended, arrangement)) continue;
    for (const value of questionValues(context, feature, arrangement) ?? []) {
      const reached = value === truth ? [] : optionsShowing(context, feature, value);
      if (reached.length === 0) continue;
      const letters = reached.map(optionLetter).join(", ");
      findings.push(finding("tableCounterRule", "error", feature.name, `a table per place fitting the full ${describeArrangement(arrangement)} leads to ${formatValue(feature.kind, value)} (option ${letters})`));
    }
  }
  return findings;
}
var tableCounterRule = {
  name: "tableCounterRule",
  dependsOn: "options",
  run: (context) => context.layers.flatMap((feature) => checkFeature3(context, feature))
};

// src/checks/uniqueSolution.ts
function alternativesFor(context, feature, intendedKey, budget) {
  return alternativesOn(context, context.viewsOfFeature(feature), { intendedKey, budget });
}
function alternativesOn(context, views, { intendedKey, budget }) {
  const found = /* @__PURE__ */ new Map();
  for (const view2 of views) {
    const truth = context.truthOf(view2);
    for (const candidate of context.candidatesOf(view2)) {
      const isIntended = view2.extraDescriptionLength === 0 && candidate.rule.key === intendedKey;
      if (isIntended || candidate.descriptionLength > budget) continue;
      for (const value of candidate.solutions) {
        const key = `${view2.name}=${value}`;
        const known = found.get(key);
        if (value !== truth && (known === void 0 || candidate.descriptionLength < known.candidate.descriptionLength)) found.set(key, { view: view2, value, candidate });
      }
    }
  }
  return [...found.values()];
}
function optionsReached(context, alternative) {
  const others = context.layers.filter((layer) => !alternative.view.sources.includes(layer.name));
  return context.puzzle.options.flatMap((option, index) => {
    if (index === context.puzzle.answer || alternative.view.valueOfOption(option) !== alternative.value) return [];
    return others.every((layer) => optionValue(option, layer.name) === context.solutionValue(layer)) ? [index] : [];
  });
}
function report2(context, alternative, budget) {
  const { view: view2, value, candidate } = alternative;
  const reached = optionsReached(context, alternative);
  const gives = `${candidate.rule.key} gives ${formatValue(view2.kind, value)} instead of ${formatValue(view2.kind, context.truthOf(view2))}`;
  const length = `description length ${candidate.descriptionLength}, budget ${budget}`;
  if (reached.length === 0) return finding("uniqueSolution", "warning", view2.name, `${gives} (${length}); no option shows it`);
  return finding("uniqueSolution", "error", view2.name, `${gives} (${length}) and leads to option ${reached.map(optionLetter).join(", ")}`);
}
function checkFeature4(context, feature) {
  const intended = context.intendedRule(feature);
  if (intended === void 0) return [];
  const budget = intended.descriptionLength + context.margin;
  return alternativesFor(context, feature, intended.key, budget).map((alternative) => report2(context, alternative, budget));
}
function checkShared(context, views) {
  return views.flatMap((view2) => {
    const lengths = context.layers.filter((layer) => view2.sources.includes(layer.name)).map((layer) => context.intendedRule(layer)?.descriptionLength ?? 0);
    const budget = Math.max(...lengths) + context.margin;
    return alternativesOn(context, [view2], { intendedKey: null, budget }).map((alternative) => report2(context, alternative, budget)).filter((found) => found.severity === "error");
  });
}
function run2(context) {
  const union = context.unionViews();
  if (union.length > 0) return checkShared(context, union);
  return [...context.ruled.flatMap((feature) => checkFeature4(context, feature)), ...checkShared(context, context.endViews())];
}
var uniqueSolution = {
  name: "uniqueSolution",
  dependsOn: "options",
  run: run2
};

// src/checks/index.ts
var CHECKS = [
  bounds,
  legibility,
  intendedRule,
  uniqueSolution,
  options,
  decomposition,
  everyRuleNeeded,
  noMajority,
  noCenter,
  questionPosition,
  hiddenFields,
  realWork,
  noise,
  history,
  distractors,
  shortcut,
  everyCase,
  tableCounterRule,
  strokeReadings
];
var GENERATOR_ORDER = [
  "history",
  "hiddenFields",
  "questionPosition",
  "everyCase",
  "intendedRule",
  "realWork",
  "strokeReadings",
  "shortcut",
  "bounds",
  "options",
  "noMajority",
  "noise",
  "everyRuleNeeded",
  "noCenter",
  "tableCounterRule",
  "uniqueSolution",
  "distractors",
  "legibility",
  "decomposition"
];
var IN_GENERATOR_ORDER = GENERATOR_ORDER.flatMap((name) => CHECKS.filter((check) => check.name === name));
var MATRIX_CHECKS = IN_GENERATOR_ORDER.filter((check) => check.dependsOn === "matrix");
function isBlocking(found) {
  return found.severity === "error" || found.severity === "unsupported";
}
function firstBlockingFindings(context) {
  const found = untilBlocking(IN_GENERATOR_ORDER, context);
  const last = found.at(-1);
  return last !== void 0 && last.some(isBlocking) ? last : [];
}
function runMatrixChecks(context) {
  return untilBlocking(MATRIX_CHECKS, context).flat();
}
function untilBlocking(checks, context) {
  const found = [];
  for (const check of checks) {
    const findings = findingsOf(check, context);
    found.push(findings);
    if (findings.some(isBlocking)) break;
  }
  return found;
}
function runChecks(puzzle, margin) {
  return runChecksIn(createContext(puzzle, margin));
}
function runChecksIn(context) {
  return CHECKS.flatMap((check) => findingsOf(check, context));
}
function findingsOf(check, context) {
  if (check.dependsOn !== "matrix") return run3(check, context);
  return context.shared(`check:${check.name}`, () => run3(check, context));
}
function run3(check, context) {
  try {
    return check.run(context);
  } catch (error) {
    if (error instanceof SearchTooLargeError) return [finding(check.name, "error", null, error.message)];
    throw error;
  }
}

// src/generator/constraints.ts
var INVERSE_PROBLEMS_FROM_LEVEL = 7;
var LAST_STEP = 2;
function allowsQuestionAt(rule, position, level2) {
  if (rule.form === "matrix" || rule.operation === "none") return true;
  if (positionInLine(rule.scope, position) === LAST_STEP) return true;
  return rule.operation === "invertible" && level2 >= INVERSE_PROBLEMS_FROM_LEVEL;
}
function questionPositions(rules, level2) {
  return ALL_POSITIONS.filter((position) => rules.every((rule) => allowsQuestionAt(rule, position, level2)));
}
function solutionLines(rules, question) {
  return rules.flatMap((rule) => {
    if (!needsVisibleSolutionLine(rule) || rule.id.scope === "matrix") return [];
    return [lineAt(rule.id.scope, positionOnLine(rule.id.scope, question))];
  });
}
function positionOnLine(scope, question) {
  if (scope === "row") return question.row;
  if (scope === "column") return question.column;
  return 0;
}
function hiddenPositions(rules, question, placement2) {
  const blocked = solutionLines(rules, question);
  return ALL_POSITIONS.filter((position) => {
    if (samePosition(position, question)) return false;
    if (blocked.some((line2) => isOnLine(line2, position))) return false;
    const sharesLine2 = position.row === question.row || position.column === question.column;
    if (placement2 === "sharesLine") return sharesLine2;
    if (placement2 === "offLine") return !sharesLine2;
    return true;
  });
}
function needsVisiblePlaces(id) {
  if (id.family === "inversion") return true;
  if (id.family !== "setOperation") return false;
  const { op, post } = id.params;
  return typeof op === "string" && fillsEmptyPlaces(op) || post === "complement";
}

// src/generator/carriers.ts
var UNORDERED = ["constant", "latin", "distributeThree", "allDifferent"];
var PROGRESSION2 = ["progression", "variableStep", "stepByLine", "sequence"];
var ARITHMETIC2 = ["linear", "absoluteDifference", "constantSum"];
var PLACE_FAMILIES = ["constant", "setOperation", "inversion", "symmetryStep"];
var NO_STYLE_LIMIT = 0;
var SHAPE = "shape";
var ROTATION = "rotation";
var SECTOR_FILL = "sectorFill";
var PLACEMENT = "placement";
var RAY_START = "rayStart";
var MIN_STYLES_FOR_RULE = 3;
var COUNT_LAYOUT = "grid3x3";
var INNER_COUNT_LAYOUT = "grid2x2";
var RAY_LAYOUT = "rays";
var COUNT_LAYOUTS = [COUNT_LAYOUT, INNER_COUNT_LAYOUT];
var SIDE_CAPACITY = 4;
function carrier(fields) {
  return { minLineStyles: NO_STYLE_LIMIT, counted: false, countsThroughLineStyles: false, shapeFeature: true, canBeEmpty: false, writes: fields.name, ...fields };
}
var ordinal = (min, max) => () => ({ type: "ordinal", min, max });
var nominal = (values) => ({ withEmpty }) => ({
  type: "nominal",
  values: withEmpty ? [...values.slice(0, 2), EMPTY_VALUE] : values
});
var CARRIERS = [
  carrier({ name: "type", writes: SHAPE, kindOf: nominal(BASE_SHAPES), attribute: null, families: UNORDERED, maxStep: 0, canBeEmpty: true }),
  carrier({ name: "fill", kindOf: nominal(FILLS), attribute: null, families: UNORDERED, maxStep: 0, canBeEmpty: true }),
  carrier({
    name: "lineStyle",
    kindOf: ({ lineStyles }) => ({ type: "nominal", values: lineStyles }),
    attribute: null,
    families: UNORDERED,
    maxStep: 0,
    minLineStyles: MIN_STYLES_FOR_RULE
  }),
  carrier({ name: "strokeWidth", kindOf: ordinal(1, STROKE_WIDTHS.length), attribute: null, families: ["constant", "latin", "distributeThree", "progression"], maxStep: 1 }),
  carrier({ name: "size", kindOf: ordinal(1, SIZE_GRADES), attribute: null, families: [...UNORDERED, ...PROGRESSION2], maxStep: 1 }),
  carrier({ name: "count", writes: PLACEMENT, kindOf: ({ layout }) => ({ type: "ordinal", min: layout === RAY_LAYOUT ? 0 : 1, max: layoutOf(layout ?? COUNT_LAYOUT).size }), attribute: null, families: [...UNORDERED, ...PROGRESSION2, ...ARITHMETIC2], maxStep: 3 }),
  carrier({ name: "sectors", writes: SECTOR_FILL, kindOf: ordinal(0, 8), attribute: null, families: [...UNORDERED, ...PROGRESSION2, ...ARITHMETIC2], maxStep: 3 }),
  // The first filled piece on a cycle of k pieces; a turning fill is a rotation. Both kinds narrow to the layer's k (draft.ts, kindOfLayer).
  carrier({ name: "sectorStart", writes: SECTOR_FILL, kindOf: () => ({ type: "cyclic", size: 8 }), attribute: "sectorStart", families: [...UNORDERED, "progression"], maxStep: 3 }),
  carrier({ name: RAY_START, kindOf: () => ({ type: "cyclic", size: 8 }), attribute: RAY_START, families: [...UNORDERED, "progression"], maxStep: 3 }),
  carrier({ name: "corners", writes: SHAPE, kindOf: ordinal(0, 8), attribute: "corners", families: ["constant", ...PROGRESSION2], maxStep: 3, counted: true }),
  carrier({ name: ROTATION, kindOf: () => ({ type: "cyclic", size: 8 }), attribute: "rotation", families: ["constant", "progression"], maxStep: 3 }),
  carrier({ name: "position", writes: PLACEMENT, kindOf: () => ({ type: "cyclic", size: 8 }), attribute: null, families: [...UNORDERED, ...PROGRESSION2], maxStep: 3 }),
  carrier({ name: "spiral", writes: SHAPE, kindOf: ordinal(1, 12), attribute: "spiral", families: ["progression"], maxStep: 2, counted: true, countsThroughLineStyles: true }),
  carrier({
    name: "places",
    kindOf: ({ layout }) => ({ type: "placeset", layout: layout ?? LAYOUT_NAMES[0] }),
    attribute: null,
    families: PLACE_FAMILIES,
    maxStep: 0,
    shapeFeature: false
  }),
  carrier({
    name: "symbols",
    kindOf: ({ layout }) => ({ type: "symbols", layout: layout ?? LAYOUT_NAMES[0] }),
    attribute: null,
    families: ["symbolSum", "symbolDifference"],
    maxStep: 0,
    shapeFeature: false
  }),
  carrier({ name: "sides", kindOf: () => ({ type: "sides", capacity: SIDE_CAPACITY }), attribute: null, families: ["sideSum", "sideDifference"], maxStep: 0, shapeFeature: false })
];
var LAYOUT_CARRIERS = ["places", "symbols"];
function layoutsOf(carrier2) {
  if (carrier2.name === "places") return [...LAYOUTS2, ...STROKE_LAYOUT_NAMES];
  if (LAYOUT_CARRIERS.includes(carrier2.name)) return LAYOUTS2;
  if (carrier2.name === RAY_START) return [RAY_LAYOUT];
  return carrier2.name === "count" ? COUNT_LAYOUTS : [null];
}
function pinnableLayoutsOf(carrier2) {
  return carrier2.name === "count" ? [...layoutsOf(carrier2), RAY_LAYOUT] : layoutsOf(carrier2);
}
function isRayLayer({ carrier: carrier2, layout }) {
  return carrier2 !== "places" && layout === RAY_LAYOUT;
}
function carrierNamed(name) {
  return CARRIERS.find((candidate) => candidate.name === name);
}

// src/generator/candidates.ts
var MAX_DRAWN_RULE_LEVEL = 9;
var EMPTY_FAMILIES = ["latin", "distributeThree"];
var DRAWN_COEFFICIENTS = [[1, 1], [1, -1], [-1, 1]];
function isDrawnForm(rule) {
  if (rule.id.family !== "linear") return true;
  return DRAWN_COEFFICIENTS.some(([a, b]) => rule.id.params["a"] === a && rule.id.params["b"] === b);
}
function stepSize(rule) {
  const { family, params } = rule.id;
  const sizes = (keys) => keys.map((key) => params[key]).filter((value) => typeof value === "number").map(Math.abs);
  if (family === "progression" || family === "sequence") return Math.max(0, ...sizes(["step", "across", "down"]));
  const { first, change } = params;
  if (typeof first !== "number" || typeof change !== "number") return 0;
  if (family === "variableStep") return Math.max(Math.abs(first), Math.abs(first + change));
  if (family === "stepByLine") return Math.max(Math.abs(first), Math.abs(first + change), Math.abs(first + 2 * change));
  return 0;
}
function stepCeiling(group) {
  const ceilings = numericValues(PROGRESSION_STEP).filter((size) => PROGRESSION_STEP.values[String(size)]?.group === group);
  return ceilings[0];
}
function inGroup(rule, group) {
  if (rule.type === group) return true;
  const ceiling = stepCeiling(group);
  return ceiling !== void 0 && rule.id.family === "progression" && stepSize(rule) <= ceiling;
}
function variantsOf(carrier2) {
  const layouts = layoutsOf(carrier2);
  const empties = carrier2.canBeEmpty ? [false, true] : [false];
  return layouts.flatMap((layout) => empties.map((withEmpty) => ({ layout, withEmpty })));
}
function fitsScale(rule, kind) {
  return kind.type !== "ordinal" || 2 * stepSize(rule) + 1 <= kind.max - kind.min + 1;
}
var cache = /* @__PURE__ */ new Map();
var groupCache = /* @__PURE__ */ new Map();
function candidatesInGroup(level2, lineStyles, group) {
  const key = `${level2}:${lineStyles.length}:${group}`;
  const known = groupCache.get(key);
  if (known !== void 0) return known;
  const found = candidatesAt(level2, lineStyles).filter((candidate) => inGroup(candidate.rule, group));
  groupCache.set(key, found);
  return found;
}
function candidatesAt(level2, lineStyles) {
  const key = `${level2}:${lineStyles.length}`;
  const known = cache.get(key);
  if (known !== void 0) return known;
  const found = CARRIERS.filter((carrier2) => lineStyles.length >= carrier2.minLineStyles).flatMap(
    (carrier2) => variantsOf(carrier2).flatMap(({ layout, withEmpty }) => {
      const kind = carrier2.kindOf({ lineStyles, layout, withEmpty });
      return rulesFor(kind, carrier2.attribute).filter((rule) => rule.toolkit && rule.level <= Math.min(level2, MAX_DRAWN_RULE_LEVEL)).filter(isDrawnForm).filter((rule) => carrier2.families.includes(rule.id.family) && stepSize(rule) <= carrier2.maxStep && fitsScale(rule, kind)).filter((rule) => !withEmpty || EMPTY_FAMILIES.includes(rule.id.family)).filter((rule) => carrier2.name !== "places" || layoutTakes(layout, rule)).map((rule) => ({ carrier: carrier2, layout, withEmpty, rule }));
    })
  );
  cache.set(key, found);
  return found;
}

// src/generator/variants.ts
var POST_PROCESSED_CHANCE = 0.25;
var ZERO_OFFSET_CHANCE = 0.5;
var POST_PROCESSED = { chance: POST_PROCESSED_CHANCE, holds: ({ rule }) => rule.id.params["post"] !== void 0 };
var ZERO_OFFSET = { chance: ZERO_OFFSET_CHANCE, holds: ({ rule }) => rule.id.params["offset"] === 0 };
var KINDS = [POST_PROCESSED, ZERO_OFFSET];
function ofDrawnKind(random, variants, kind) {
  const of = variants.filter((variant) => kind.holds(variant));
  const others = variants.filter((variant) => !kind.holds(variant));
  if (of.length === 0 || others.length === 0) return variants;
  return random.chance(kind.chance) ? of : others;
}
function pickVariant(random, variants) {
  return random.pick(KINDS.reduce((left, kind) => ofDrawnKind(random, left, kind), variants));
}

// src/generator/clashes.ts
function clashesWithRotation(a, b) {
  const clashes = (carrier2) => carrier2.writes === SHAPE || carrier2.writes === SECTOR_FILL;
  return a.name === ROTATION && clashes(b) || b.name === ROTATION && clashes(a);
}
var HIDDEN_FILLINGS = {
  spiral: ["fill", "sectors", "sectorStart"],
  sectors: ["fill"],
  sectorStart: ["fill"]
};
function lineStyleSpoilsCount(figure) {
  if (!figure.some((carrier2) => carrier2.name === "lineStyle")) return false;
  if (figure.some((carrier2) => carrier2.counted && !carrier2.countsThroughLineStyles)) return true;
  return figure.some((carrier2) => carrier2.countsThroughLineStyles) && figure.some((carrier2) => carrier2.writes === PLACEMENT);
}
function hidesFilling(a, b) {
  const hides = (over, filling) => HIDDEN_FILLINGS[over.name]?.includes(filling.name) ?? false;
  return hides(a, b) || hides(b, a);
}

// src/generator/drawError.ts
var DrawError = class extends Error {
};

// src/generator/structures.ts
var STROKE_OVERLAY_LEVEL = 9;
var STRUCTURES = [
  { name: "secondLayer", level: 3 },
  { name: "differentDirections", level: 4 },
  { name: "featureBundle", level: 4 },
  { name: "nesting", level: 6 },
  { name: "overlay", level: 7 },
  { name: "strokeOverlay", level: STROKE_OVERLAY_LEVEL }
];
var ARRANGEMENT_LEVELS = { separate: 3, bundle: 4, nesting: 6, overlay: 7 };
var FORCED_ARRANGEMENT = {
  secondLayer: "separate",
  featureBundle: "bundle",
  nesting: "nesting",
  overlay: "overlay",
  strokeOverlay: "strokeOverlay"
};
var MAX_LAYERS = 3;
var THREE_FEATURE_BUNDLE_FROM_LEVEL = 6;

// src/generator/values.ts
var MAX_TRIES = 60;
function drawValue(random, kind) {
  return pickValue(random, kind, domainOf(kind).filter((value) => isDrawable(kind, value)));
}
function pickValue(random, kind, values) {
  if (!isStrokeFeature(kind)) return random.pick(values);
  const size = random.pick([...new Set(values.map(popcount))]);
  return random.pick(values.filter((value) => popcount(value) === size));
}
function isDrawable(kind, value) {
  if (kind.type !== "placeset") return true;
  const count2 = popcount(value);
  if (isStrokeLayout(kind.layout)) return count2 <= MOST_STROKES_OF_A_FIELD[kind.layout];
  return count2 > 0 && count2 < layoutOf(kind.layout).size;
}
function distinct(random, kind, count2) {
  const pool = [...domainOf(kind)];
  if (pool.length < count2) return void 0;
  const picked = [];
  while (picked.length < count2) {
    const value = random.pick(pool);
    pool.splice(pool.indexOf(value), 1);
    picked.push(value);
  }
  return picked;
}
function shuffled(random, items) {
  const rest2 = [...items];
  const out = [];
  while (rest2.length > 0) out.push(...rest2.splice(random.int(rest2.length), 1));
  return out;
}
function drawLineRule(random, kind, rule) {
  const domain = new Set(domainOf(kind));
  const values = /* @__PURE__ */ new Map();
  const key = (position) => `${position.row},${position.column}`;
  for (const line2 of linesOf(rule.scope)) {
    let done = false;
    for (let attempt = 0; attempt < MAX_TRIES && !done; attempt++) {
      const first = drawValue(random, kind);
      const fits2 = domainOf(kind).filter((second2) => {
        const third2 = rule.third?.(first, second2);
        return isDrawable(kind, second2) && third2 !== void 0 && domain.has(third2) && isDrawable(kind, third2) && rule.holds(first, second2, third2);
      });
      if (fits2.length === 0) continue;
      const second = pickValue(random, kind, fits2);
      const third = rule.third?.(first, second) ?? Number.NaN;
      [first, second, third].forEach((value, index) => values.set(key(line2[index] ?? line2[0]), value));
      done = true;
    }
    if (!done) return void 0;
  }
  const matrix = matrixFrom((position) => values.get(key(position)) ?? drawValue(random, kind));
  return ruleHolds(rule, matrix) ? matrix : void 0;
}
function matrixOfRows(rows) {
  return matrixFrom((position) => rows[position.row]?.[position.column] ?? 0);
}
function drawLatin(random, kind, rule) {
  const top = distinct(random, kind, 3);
  if (top === void 0) return void 0;
  const base = shuffled(random, top);
  for (const shift of [1, 2]) {
    const matrix = matrixOfRows(INDICES.map((row) => INDICES.map((column) => base[(column + shift * row) % 3] ?? 0)));
    if (rule.holds(matrix)) return matrix;
  }
  return void 0;
}
function drawDistributeThree(random, kind, rule) {
  const three = distinct(random, kind, 3);
  if (three === void 0) return void 0;
  const lines = INDICES.map(() => shuffled(random, three));
  const byRow2 = rule.id.scope === "row";
  const matrix = matrixFrom((position) => lines[byRow2 ? position.row : position.column]?.[byRow2 ? position.column : position.row] ?? 0);
  return rule.holds(matrix) ? matrix : void 0;
}
function drawWalk(random, kind, rule, valueOf) {
  const domain = new Set(domainOf(kind));
  const wrap = wrapFor(kind);
  const starts = domainOf(kind).filter((start2) => ALL_POSITIONS.every((position) => domain.has(wrap(valueOf(start2, position)))));
  if (starts.length === 0) return void 0;
  const start = random.pick(starts);
  const matrix = matrixFrom((position) => wrap(valueOf(start, position)));
  return rule.holds(matrix) ? matrix : void 0;
}
function drawStepByLine(random, kind, rule) {
  const { first, change } = rule.id.params;
  if (typeof first !== "number" || typeof change !== "number") return void 0;
  const domain = new Set(domainOf(kind));
  const wrap = wrapFor(kind);
  const lines = linesOf(rule.id.scope === "column" ? "column" : "row");
  const values = /* @__PURE__ */ new Map();
  for (const [index, line2] of lines.entries()) {
    const step = first + index * change;
    const starts = domainOf(kind).filter((start2) => [0, 1, 2].every((offset) => domain.has(wrap(start2 + offset * step))));
    if (starts.length === 0) return void 0;
    const start = random.pick(starts);
    line2.forEach((position, offset) => values.set(`${position.row},${position.column}`, wrap(start + offset * step)));
  }
  const matrix = matrixFrom((position) => values.get(`${position.row},${position.column}`) ?? 0);
  return rule.holds(matrix) ? matrix : void 0;
}
function drawMatrixRule(random, kind, rule) {
  const { family, params } = rule.id;
  switch (family) {
    case "latin":
      return drawLatin(random, kind, rule);
    case "distributeThree":
      return drawDistributeThree(random, kind, rule);
    case "allDifferent": {
      const nine = distinct(random, kind, 9);
      return nine === void 0 ? void 0 : matrixFrom((position) => nine[position.row * 3 + position.column] ?? 0);
    }
    case "progression": {
      const [across, down] = [params["across"], params["down"]];
      if (typeof across !== "number" || typeof down !== "number") return void 0;
      return drawWalk(random, kind, rule, (start, position) => start + position.column * across + position.row * down);
    }
    case "sequence": {
      const [step, order] = [params["step"], params["order"]];
      if (typeof step !== "number" || order !== "reading" && order !== "snake") return void 0;
      const path = orderOf(order);
      return drawWalk(random, kind, rule, (start, position) => start + path.findIndex((other) => other.row === position.row && other.column === position.column) * step);
    }
    case "stepByLine":
      return drawStepByLine(random, kind, rule);
    default:
      return void 0;
  }
}
function drawStrokeRule(random, kind, rule) {
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const matrix = drawLineRule(random, kind, rule);
    if (matrix !== void 0 && matrix.flat().filter((value) => value === 0).length <= MOST_EMPTY_FIELDS) return matrix;
  }
  return void 0;
}
function drawLayerValues(random, kind, rule) {
  if (rule.form !== "line") return drawMatrixRule(random, kind, rule);
  return isStrokeFeature(kind) ? drawStrokeRule(random, kind, rule) : drawLineRule(random, kind, rule);
}

// src/generator/spiralEnds.ts
var MAX_END_DRAWS = 100;
var MAX_PAIR_DRAWS = 100;
var TWO_END_SCOPES = ["row", "column", "matrix"];
var SHARING_ARRANGEMENTS = ["single", "bundle", "strokeOverlay"];
function isSecondEnd(layers, index) {
  return layers[index]?.end === "outer" && layers[index - 1]?.end === "inner";
}
function figureSlots(arrangement, layers) {
  if (SHARING_ARRANGEMENTS.includes(arrangement)) return layers.map(() => 0);
  let slot = -1;
  return layers.map((_layer, index) => isSecondEnd(layers, index) ? slot : ++slot);
}
function figureCount(arrangement, layers) {
  return Math.max(...figureSlots(arrangement, layers)) + 1;
}
var endsTooClose = (inner, outer) => ALL_POSITIONS.some((position) => tooFewStrokes(valueAt(inner, position), valueAt(outer, position)));
function drawEndValues(random, inner, outer) {
  for (let draw = 0; draw < MAX_END_DRAWS; draw++) {
    const innerValues = drawLayerValues(random, inner.kind, inner.rule);
    const outerValues = drawLayerValues(random, outer.kind, outer.rule);
    if (innerValues === void 0 || outerValues === void 0) return void 0;
    if (!endsTooClose(innerValues, outerValues)) return [innerValues, outerValues];
  }
  return void 0;
}
function endKindsAt(level2) {
  return level2 >= TWO_END_FROM_LEVEL ? ["inner", "outer", "both"] : ["inner", "outer"];
}
function isHarderPair(first, second) {
  const scopes = [first, second].map((candidate) => candidate.rule.id.scope);
  return [first, second].some((candidate) => stepSize(candidate.rule) > 1) || scopes.includes("row") && scopes.includes("column");
}
function drawPair(random, { level: level2, pool, noveltyPool }) {
  const usable = (candidates2) => candidates2.filter((candidate) => TWO_END_SCOPES.includes(candidate.rule.id.scope));
  const every = usable(pool);
  const novel = noveltyPool === null ? null : usable(noveltyPool);
  if (every.length === 0 || novel?.length === 0) return void 0;
  for (let draw = 0; draw < MAX_PAIR_DRAWS; draw++) {
    const novelEnd = novel === null ? null : random.int(2);
    const pick = (end) => random.pick(novel !== null && end === novelEnd ? novel : every);
    const pair = [pick(0), pick(1)];
    if (level2 >= HARDER_TWO_END_FROM_LEVEL || !isHarderPair(...pair)) return pair;
  }
  return void 0;
}
function makeRoom(random, { drawn }, spiral) {
  if (drawn.length < MAX_LAYERS) return drawn;
  const spare = drawn.flatMap((_candidate, index) => index !== spiral && index !== 0 ? [index] : []);
  const dropped = random.pick(spare);
  return drawn.filter((_candidate, index) => index !== dropped);
}
function drawEnds(random, request, kind) {
  const spiralOf2 = (candidates3) => candidates3.findIndex((candidate) => candidate.carrier.name === request.pool[0]?.carrier.name);
  let rules;
  if (kind === "both") rules = drawPair(random, request) ?? [];
  else {
    const pool = request.noveltyPool ?? request.pool;
    rules = pool.length === 0 ? [] : [random.pick(pool)];
  }
  if (rules.length === 0) return void 0;
  const kept = kind === "both" ? makeRoom(random, request, spiralOf2(request.drawn)) : request.drawn;
  const spiral = spiralOf2(kept);
  const candidates2 = kept.flatMap((candidate, index) => index === spiral ? rules : [candidate]);
  const ends = kind === "both" ? ["inner", "outer"] : [kind];
  return { candidates: candidates2, ends: kept.flatMap((_candidate, index) => index === spiral ? ends : [void 0]) };
}

// src/generator/fieldGeometry.ts
var MARGIN = 5;
var USABLE = 90;
var SMALLEST_GRADE_SHARE = 0.4;
var LARGEST_GRADE_SHARE = 0.9;
var DEFAULT_DIRECTION = "topToBottom";
var WHOLE = { x: MARGIN, y: MARGIN, width: USABLE, height: USABLE };
function boxOf(region, regions, direction) {
  if (!isBand(region)) return WHOLE;
  const index = { start: 0, middle: 1, end: regions - 1 }[region];
  const depth = USABLE / regions;
  const offset = MARGIN + index * depth;
  return direction === "topToBottom" ? { x: MARGIN, y: offset, width: USABLE, height: depth } : { x: offset, y: MARGIN, width: depth, height: USABLE };
}
function px(value) {
  return Math.round(value * 10) / 10;
}
function radiusOf(grade, place) {
  const share = SMALLEST_GRADE_SHARE * (LARGEST_GRADE_SHARE / SMALLEST_GRADE_SHARE) ** ((grade - 1) / (SIZE_GRADES - 1));
  return px(share * place / 2);
}
var MIDDLE = { points: [[0, 0]], spread: "cells", divider: null };
function boxPoint(box, [x, y]) {
  return [box.x + (1 + x) * box.width / 2, box.y + (1 + y) * box.height / 2];
}
function pointIn(box, set, [x, y]) {
  if (set.spread === "box") return boxPoint(box, [x, y]);
  const cells = (axis2) => new Set(set.points.map((point) => point[axis2])).size;
  const share = (axis2) => 1 - 1 / cells(axis2);
  return boxPoint(box, [x * share(0), y * share(1)]);
}
function distanceToLine([x, y], [[x1, y1], [x2, y2]]) {
  return Math.abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / Math.hypot(x2 - x1, y2 - y1);
}
function placesIn(box, set) {
  const exact = set.points.map((point) => pointIn(box, set, point));
  const divider = set.divider === null ? null : [boxPoint(box, set.divider[0]), boxPoint(box, set.divider[1])];
  const rooms = exact.map((center, index) => {
    const toNeighbor = exact.filter((_other, other) => other !== index).map((other) => Math.hypot(other[0] - center[0], other[1] - center[1]) / 2);
    const toEdge = [center[0] - box.x, box.x + box.width - center[0], center[1] - box.y, box.y + box.height - center[1]];
    const toLine = divider === null ? [] : [distanceToLine(center, divider)];
    return Math.min(...toNeighbor, ...toEdge, ...toLine);
  });
  return { centers: exact.map(([x, y]) => [px(x), px(y)]), size: px(2 * Math.min(...rooms)) };
}
var BASE_GRADE = 3;
var SMALLEST_GRADE = 1;
function regionsOf(arrangement, count2) {
  if (arrangement === "nesting") return ["outer", "inner"];
  if (arrangement !== "separate") return Array.from({ length: count2 }, () => "whole");
  return count2 === 2 ? ["start", "end"] : ["start", "middle", "end"];
}
function innerBox(outer, innermostStroke, gap) {
  const shape = outer[0];
  if (shape === void 0) return WHOLE;
  const hole = shape.strokes === void 0 ? null : spiralHoleRadius(shape.type, shape.radius, innermostStroke, gap);
  return boxAround(shape.center, hole === null ? 2 * shape.radius * INNER_SHARE : 2 * spiralInnerRoom(hole));
}
function boxAround(center, side2) {
  return { x: center[0] - side2 / 2, y: center[1] - side2 / 2, width: side2, height: side2 };
}
function gradesFrom(grade) {
  return Array.from({ length: SIZE_GRADES - grade + 1 }, (_unused, index) => grade + index);
}
function isBand(region) {
  return region === "start" || region === "middle" || region === "end";
}

// src/generator/strokeElements.ts
function strokeEnds(box, layout) {
  const inBox = (point) => {
    const [x, y] = boxPoint(box, point);
    return [px(x), px(y)];
  };
  return (layout.segments ?? []).map(([from, to]) => [inBox(from), inBox(to)]);
}
var UNTURNED = { lineStyle: "solid", rotation: 0 };
function strokeElement(region, place, ends) {
  const [[x1, y1], [x2, y2]] = ends;
  return {
    ...UNTURNED,
    region,
    place,
    center: [px((x1 + x2) / 2), px((y1 + y2) / 2)],
    radius: px(Math.hypot(x2 - x1, y2 - y1) / 2),
    type: STROKE,
    size: BASE_GRADE,
    fill: NO_FILL,
    strokeWidth: STROKE_FIGURE_WIDTH,
    ends
  };
}
function centerDot(region, center) {
  return { ...UNTURNED, region, place: null, center, radius: CENTER_DOT_RADIUS, type: DOT, size: DOT_GRADE, fill: DOT_FILL, strokeWidth: STROKE_FIGURE_WIDTH };
}
function strokeSide(box, name) {
  return STROKE_BOX_SIDE[name] * Math.min(box.width, box.height) / USABLE;
}
function strokeElements({ region, box }, layout, indexes) {
  const name = layout.name;
  const middle = [px(box.x + box.width / 2), px(box.y + box.height / 2)];
  const ends = strokeEnds(boxAround(middle, strokeSide(box, name)), layout);
  const strokes = indexes.flatMap((index) => {
    const stroke = ends[index];
    return stroke === void 0 ? [] : [strokeElement(region, `${name}:${index}`, stroke)];
  });
  return name === "rays" ? [...strokes, centerDot(region, middle)] : strokes;
}

// src/generator/room.ts
var SPIRAL_TYPES = Object.keys(SPIRAL_STROKE_CAPS);
var SPIRAL_CARRIER = "spiral";
var NO_DIVISION = "horizontal";
var RING_PLACES = "ring8";
var SIZE_GRADES_FROM_BASE = gradesFrom(BASE_GRADE);
function figureMates(room, layer) {
  const slots = figureSlots(room.arrangement, room.layers);
  return room.layers.filter((_other, other) => slots[other] === slots[layer]);
}
function spiralStylesOfRule(pool, room) {
  const spiral = room.layers.findIndex((layer) => layer.carrier === SPIRAL_CARRIER);
  const carriers = spiral < 0 ? [] : figureMates(room, spiral).map((mate) => mate.carrier);
  return carriers.includes("lineStyle") ? spiralRuleStyles(pool, carriers.includes("strokeWidth")) : null;
}
function regionOfLayer(room, layer) {
  return figureRegions(room)[figureSlots(room.arrangement, room.layers)[layer] ?? 0] ?? "whole";
}
function figureRegions(room) {
  return regionsOf(room.arrangement, figureCount(room.arrangement, room.layers));
}
function smallestGrade(room, layer) {
  if (regionOfLayer(room, layer) === "outer") return OUTER_GRADE;
  return sizeVaries(room, layer) ? SMALLEST_GRADE : room.layers[layer]?.baseGrade ?? BASE_GRADE;
}
function sizeVaries(room, layer) {
  return figureMates(room, layer).some(({ carrier: carrier2 }) => carrier2 === "size") || room.noise === "size";
}
function legibleBaseGrade(room, layer, minimum = MIN_RADIUS) {
  const place = placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size;
  const fits2 = (grade) => radiusOf(grade, place) >= minimum;
  if (regionOfLayer(room, layer) === "outer") return BASE_GRADE;
  if (sizeVaries(room, layer)) return fits2(SMALLEST_GRADE) ? BASE_GRADE : null;
  return SIZE_GRADES_FROM_BASE.find(fits2) ?? null;
}
function placesOfFigure(room, layer) {
  for (const { carrier: carrier2, layout } of figureMates(room, layer)) {
    if (carrier2 === "count") return layoutOf(layout ?? COUNT_LAYOUT);
    if (carrier2 === "position") return layoutOf(RING_PLACES);
    if (carrier2 === "sides") return layoutOf(SIDE_LAYOUTS[room.division ?? NO_DIVISION]);
    if (layout !== null && !isStrokeLayout(layout)) return layoutOf(layout);
  }
  return MIDDLE;
}
function smallestBoxOf(room, layer) {
  const region = regionOfLayer(room, layer);
  if (region !== "inner") return boxOf(region, figureRegions(room).filter(isBand).length, room.regions ?? DEFAULT_DIRECTION);
  const center = [MARGIN + USABLE / 2, MARGIN + USABLE / 2];
  if (room.layers[0]?.carrier === SPIRAL_CARRIER) return boxAround(center, 2 * spiralInnerRoom(smallestSpiralHole(USABLE / 2, room.spiralGap)));
  return innerBox([{ center, radius: radiusOf(OUTER_GRADE, USABLE), type: "" }], 0, room.spiralGap);
}
function smallestSpiralHole(outerRadius, gap) {
  const holes = SPIRAL_TYPES.filter(spiralHoldsInnerFigure).map((type) => spiralHoleRadius(type, outerRadius, spiralMaxStrokes(type, outerRadius, gap), gap));
  return Math.min(...holes);
}
function spiralRadius(room, layer) {
  return px(placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size / 2);
}
function spiralStrokesAt(room, layer) {
  const radius = spiralRadius(room, layer);
  return Math.max(...SPIRAL_TYPES.map((type) => spiralMaxStrokes(type, radius, room.spiralGap)));
}
function raysFit(room, layer) {
  return strokeSide(smallestBoxOf(room, layer), "rays") / 2 >= MIN_RAY_LENGTH;
}
function smallestRadius(room, layer) {
  return radiusOf(smallestGrade(room, layer), placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size);
}
function roomKey(room) {
  const layers = room.layers.map(({ carrier: carrier2, layout, dots, baseGrade, end }) => [carrier2, layout, dots ?? false, baseGrade ?? null, end ?? null]);
  return JSON.stringify([room.arrangement, room.regions, room.division, room.noise, room.spiralGap, layers]);
}
var GeometryMemo = class {
  baseGrades = /* @__PURE__ */ new Map();
  smallestRadii = /* @__PURE__ */ new Map();
  baseGrade(room, layer, compute) {
    return remembered(this.baseGrades, `${roomKey(room)}:${layer}`, compute);
  }
  smallestRadius(room, layer, compute) {
    return remembered(this.smallestRadii, `${roomKey(room)}:${layer}`, compute);
  }
};
function remembered(values, key, compute) {
  if (values.has(key)) return values.get(key);
  const value = compute();
  values.set(key, value);
  return value;
}

// src/generator/pins.ts
var ALL_LINE_STYLES2 = lineStylesAt(MAX_LEVEL);
function fail(message) {
  throw new DrawError(message);
}
function parsePosition(text, pin) {
  const [row, column] = text.split(",").map(Number);
  const found = ALL_POSITIONS.find((position) => position.row === row && position.column === column);
  return found ?? fail(`${pin}: expected "row,column" with both from 0 to 2, got "${text}"`);
}
function resolveLayer(text) {
  const pin = `--layer "${text}"`;
  const at2 = text.lastIndexOf("@");
  if (at2 < 0) fail(`${pin}: expected "<rule id>@<carrier>"`);
  const id = text.slice(0, at2);
  const [carrierName = "", suffix] = text.slice(at2 + 1).split(":");
  const carrier2 = carrierNamed(carrierName) ?? fail(`${pin}: unknown carrier "${carrierName}"; carriers: ${CARRIERS.map((entry) => entry.name).join(", ")}`);
  const end = carrierName === SPIRAL_CARRIER && isSpiralEnd(suffix) ? suffix : void 0;
  const option = end === void 0 ? suffix : void 0;
  const withEmpty = option === EMPTY_VALUE;
  if (withEmpty && !carrier2.canBeEmpty) fail(`${pin}: carrier ${carrier2.name} has no empty value`);
  const allowed = pinnableLayoutsOf(carrier2);
  if (option !== void 0 && !withEmpty && !(isLayoutName(option) && allowed.includes(option))) fail(`${pin}: unknown option "${option}" for carrier ${carrier2.name}`);
  const layouts = isLayoutName(option) ? [option] : layoutsOf(carrier2);
  for (const layout of layouts) {
    const kind = carrier2.kindOf({ lineStyles: ALL_LINE_STYLES2, layout, withEmpty });
    let rule;
    try {
      rule = findRule(kind, id, carrier2.attribute);
    } catch (error) {
      fail(`${pin}: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (rule === void 0) continue;
    const overlaid = isStrokeFigure(carrier2.name, layout) && isOverlayRule(rule.id);
    if (!overlaid && !carrier2.families.includes(rule.id.family)) fail(`${pin}: carrier ${carrier2.name} cannot carry ${rule.id.family}`);
    if (carrier2.name === "places" && !layoutTakes(layout, rule) && !isOverlayRule(rule.id)) fail(`${pin}: a stroke figure takes OR, AND, XOR or erasure without post-processing, or one layer of an overlay`);
    return { candidate: { carrier: carrier2, layout, withEmpty, rule }, ...definedOnly({ end }) };
  }
  return fail(`${pin}: no rule ${id} on carrier ${carrier2.name}`);
}
function parsePins(raw) {
  if (raw.layers.length > MAX_LAYERS) fail(`At most ${MAX_LAYERS} --layer pins, got ${raw.layers.length}`);
  const question = raw.question === void 0 ? void 0 : parsePosition(raw.question, `--question "${raw.question}"`);
  const hidden = raw.hidden === void 0 ? void 0 : raw.hidden === "none" ? null : parsePosition(raw.hidden, `--hidden "${raw.hidden}"`);
  const fillOrder = raw.fillOrder === void 0 ? void 0 : parseFillOrder(raw.fillOrder);
  if (raw.lineStyle !== void 0 && !ALL_LINE_STYLES2.includes(raw.lineStyle)) fail(`--line-style "${raw.lineStyle}": unknown; use ${ALL_LINE_STYLES2.join(", ")}`);
  const pins = {
    layers: innerEndFirst(raw.layers.map(resolveLayer)),
    ...definedOnly({
      question,
      hidden,
      fillOrder,
      lineStyle: raw.lineStyle,
      regions: mapDefined(raw.regions, parseRegions),
      separation: mapDefined(raw.separation, parseSeparation),
      division: mapDefined(raw.division, parseDivision),
      sectorPieces: mapDefined(raw.sectorPieces, parseSectorPieces),
      sectorDirection: mapDefined(raw.sectorDirection, parseSectorDirection)
    })
  };
  checkStrokePins(pins);
  return pins;
}
function parseSectorDirection(text) {
  return isSectorDirection(text) ? text : fail(`--sector-direction "${text}": use ${SECTOR_DIRECTIONS.join(" or ")}`);
}
function parseSectorPieces(text) {
  const pieces = Number(text);
  const fits2 = Number.isInteger(pieces) && pieces >= SECTOR_PIECES.min && pieces <= SECTOR_PIECES.max;
  return fits2 ? pieces : fail(`--sector-pieces "${text}": use ${SECTOR_PIECES.min} to ${SECTOR_PIECES.max}`);
}
function parseDivision(text) {
  return DIVISIONS.find((division) => division === text) ?? fail(`--division "${text}": unknown; use ${DIVISIONS.join(", ")}`);
}
function parseSeparation(text) {
  return PLACE_DISPLAYS.find((display) => display === text) ?? fail(`--separation "${text}": unknown; use ${PLACE_DISPLAYS.join(", ")}`);
}
function parseRegions(text) {
  return REGION_DIRECTIONS.find((direction) => direction === text) ?? fail(`--regions "${text}": unknown; use ${REGION_DIRECTIONS.join(", ")}`);
}
function parseFillOrder(text) {
  return isCountPlacement(text) || isRayFillOrder(text) ? text : fail(`--fill-order "${text}": unknown; use ${[...COUNT_PLACEMENTS, ...RAY_FILL_ORDERS].join(", ")}`);
}
var isSpiralPin = (layer) => layer.candidate.carrier.name === SPIRAL_CARRIER;
var endOf = (layer) => layer.end ?? "inner";
function innerEndFirst(layers) {
  const outer = layers.find((layer) => isSpiralPin(layer) && endOf(layer) === "outer");
  if (outer === void 0 || !layers.some((layer) => isSpiralPin(layer) && endOf(layer) === "inner")) return layers;
  return layers.filter((layer) => layer !== outer).flatMap((layer) => isSpiralPin(layer) && endOf(layer) === "inner" ? [layer, outer] : [layer]);
}
var isStrokePin = ({ candidate }) => isStrokeFigure(candidate.carrier.name, candidate.layout);
function isPinnedOverlay({ layers }) {
  const [first, second] = layers;
  if (layers.length !== 2 || first === void 0 || second === void 0 || !layers.every(isStrokePin)) return false;
  return first.candidate.layout === second.candidate.layout && combines(first.candidate.rule.id, second.candidate.rule.id);
}
function checkStrokePins(pins) {
  const figure = pins.layers.find(isStrokePin);
  if (figure === void 0) return;
  const { rule, layout } = figure.candidate;
  const pin = `--layer "${rule.key}@places:${layout}"`;
  if (pins.layers.length === 1) {
    if (!layoutTakes(layout, rule)) fail(`${pin}: Latin and constant are rules of a stroke figure only as one of two overlaid layers`);
    return;
  }
  if (!isPinnedOverlay(pins)) fail(`${pin}: a stroke figure takes the whole field; two layers share it only on one layout, as two Latin squares of opposite diagonals, constant rows and columns, or one of each`);
  const { hidden } = pins;
  if (hidden !== void 0 && hidden !== null) fail(`--hidden ${hidden.row},${hidden.column}: ${pin} is a stroke overlay, which has no hidden field`);
}
function levelOfPins(pins) {
  if (isPinnedOverlay(pins)) return STROKE_OVERLAY_LEVEL;
  const levels = pins.layers.map((layer) => layer.candidate.rule.level);
  const highest = Math.max(...levels);
  return isLevel(highest) ? highest : void 0;
}
function checkPins(pins, level2) {
  const rules = pins.layers.map((layer) => layer.candidate.rule);
  const features = pins.layers.filter((layer) => layer.candidate.carrier.shapeFeature);
  const keys = features.map((layer) => isSpiralPin(layer) ? `${SPIRAL_CARRIER}:${endOf(layer)}` : layer.candidate.carrier.name);
  const repeated = features[keys.findIndex((key, index) => keys.indexOf(key) !== index)]?.candidate.carrier.name;
  if (repeated !== void 0) fail(`--layer: carrier ${repeated} is pinned twice; a feature carries one rule`);
  const { question, hidden } = pins;
  if (question !== void 0) {
    const blocking = rules.find((rule) => !allowsQuestionAt(rule, question, level2));
    if (blocking !== void 0) fail(`--question ${question.row},${question.column}: ${blocking.key} cannot be solved for that field on level ${level2}`);
  }
  if (question !== void 0 && hidden !== void 0 && hidden !== null && samePosition(question, hidden)) fail("--hidden is the same field as --question");
}

// src/generator/scene.ts
var DEGREES_PER_STEP = 45;
var SYMBOL_FILLS = ["black", "white"];
var PLACE_CARRIERS = ["places", "symbols"];
function figureIn(region, base, grade) {
  if (region === "outer") return { ...base, region, type: base.outerType, fill: OUTER_FILL, size: OUTER_GRADE, rotation: 0 };
  return { ...base, region, size: grade };
}
function applyValue(figure, layer, kind, value) {
  switch (layer.carrier) {
    case "type":
      figure.type = formatValue(kind, value);
      break;
    case "fill":
      figure.fill = formatValue(kind, value);
      break;
    case "lineStyle":
      figure.lineStyle = formatValue(kind, value);
      break;
    case "strokeWidth":
      figure.strokeWidth = STROKE_WIDTHS[value - 1] ?? STROKE_WIDTHS[0];
      break;
    case "size":
      figure.size = value;
      break;
    case "count": {
      const layout = layer.layout ?? COUNT_LAYOUT;
      if (isRayLayer(layer)) figure.rays = { ...figure.rays, order: layer.placement, count: value };
      else figure.places = { layout, indexes: placesOf(layer.placement ?? DICE_PLACEMENT, value, gridSide(layout)) };
      figure.counted = true;
      break;
    }
    case "rayStart":
      figure.rays = { ...figure.rays, order: layer.placement, start: value, ...layer.rays === null ? {} : { count: layer.rays } };
      break;
    case "sectors":
      figure.divided = true;
      figure.sectors = value;
      figure.sectorPieces = layer.sectorFill?.pieces ?? figure.sectorPieces;
      figure.sectorDirection = layer.sectorFill?.direction ?? figure.sectorDirection;
      break;
    case "sectorStart":
      figure.divided = true;
      figure.sectors = layer.sectorFill?.filled ?? figure.sectors;
      figure.sectorPieces = layer.sectorFill?.pieces ?? figure.sectorPieces;
      figure.sectorDirection = layer.sectorFill?.direction ?? figure.sectorDirection;
      figure.sectorStart = value;
      break;
    case "corners":
      figure.type = CORNER_SHAPES[value] ?? CORNER_SHAPES[0];
      break;
    case "rotation":
      figure.rotation = value * DEGREES_PER_STEP;
      break;
    case "position":
      figure.places = { layout: RING_PLACES, indexes: [value] };
      break;
    case "spiral":
      applyEnd(figure, layer, kind, value);
      figure.type = figure.spiralType;
      break;
    case "places":
      figure.places = kind.type === "placeset" ? { layout: kind.layout, indexes: toPlaces(value) } : null;
      break;
    case "symbols":
      if (kind.type === "symbols") {
        const digits = toDigits(value, layoutOf(kind.layout).size);
        figure.places = { layout: kind.layout, indexes: digits.flatMap((digit, place) => digit === 0 ? [] : [place]) };
        figure.symbols = digits;
      }
      break;
    case "sides":
      figure.places = { layout: figure.sidesLayout, indexes: Array.from({ length: Math.abs(value) }, (_unused, index) => value > 0 ? index : placesPerSide(figure.sidesLayout) + index) };
      break;
  }
  if (kind.type === "nominal" && formatValue(kind, value) === EMPTY_VALUE) figure.empty = true;
}
var isSpiral2 = (figure) => figure.innerIndex > 0;
function applyEnd(figure, layer, kind, value) {
  if (layer.end !== "outer") figure.innerIndex = value;
  else {
    figure.outerIndex = value;
    figure.innerIndex ||= fullStrokes(kind);
  }
}
var fullStrokes = (kind) => kind.type === "ordinal" ? kind.max : 0;
function strokesShown(figure) {
  if (!isSpiral2(figure)) return {};
  const outerStroke = figure.outerIndex - figure.shift;
  return { strokes: figure.innerIndex - figure.outerIndex + 1, ...outerStroke > 1 ? { outerStroke } : {} };
}
function placeRays(figures) {
  for (const figure of figures) if (figure?.rays != null) figure.places = { layout: RAY_LAYOUT, indexes: raysShown(figure.rays.order, figure.rays.count ?? 0, figure.rays.start) };
}
function scattered(layout, scatter, count2) {
  return layout === RAY_LAYOUT ? scatteredRays(scatter, count2) : scatteredPlaces(scatter, count2, gridSide(layout));
}
function applyNoise(figures, noise2, kind, value) {
  if (noise2 === null || kind === void 0) return;
  for (const figure of figures) {
    if (noise2 === COUNT_PLACES_NOISE && figure.counted && figure.places !== null) figure.places = { ...figure.places, indexes: scattered(figure.places.layout, value, figure.places.indexes.length) };
    if (figure.dots) continue;
    if (noise2 === "rotationPerShape" || noise2 === "rotationPerField") {
      if (figure.region !== "outer") figure.rotation = value * DEGREES_PER_STEP;
    } else if (noise2 === "size" && figure.region !== "outer") figure.size = value;
    else if (noise2 === "type" && figure.region !== "outer") figure.type = formatValue(kind, value);
    else if (noise2 === LINE_STYLE_NOISE) figure.lineStyle = formatValue(kind, value);
    else if (noise2 === SECTOR_POSITION_NOISE) figure.sectorStart = value;
  }
}
function symbolFill(figure, index) {
  const digit = figure.symbols?.[index];
  return digit === void 0 ? {} : { fill: SYMBOL_FILLS[digit - 1] ?? figure.fill };
}
function asDot(figure) {
  return { ...figure, type: DOT, size: DOT_GRADE, fill: DOT_FILL, lineStyle: "solid", strokeWidth: STROKE_WIDTHS[0], rotation: 0, divided: false, sectors: 0 };
}
function elementsOf(drawn, box) {
  if (drawn.empty) return [];
  const figure = drawn.dots ? asDot(drawn) : drawn;
  const base = {
    region: figure.region,
    type: figure.type,
    size: figure.size,
    fill: figure.fill,
    lineStyle: figure.lineStyle,
    strokeWidth: figure.strokeWidth,
    rotation: figure.rotation,
    ...figure.divided ? { sectors: figure.sectors, sectorStart: figure.sectorStart, sectorPieces: figure.sectorPieces, sectorDirection: figure.sectorDirection } : {},
    ...strokesShown(figure),
    ...figure.halo ? { halo: true } : {}
  };
  if (figure.places !== null) {
    const { layout, indexes } = figure.places;
    if (isStrokeLayout(layout)) return strokeElements({ region: figure.region, box }, layoutOf(layout), indexes);
    const { centers: centers2, size: size2 } = placesIn(box, layoutOf(layout));
    return indexes.map((index) => ({ ...base, ...symbolFill(figure, index), place: `${layout}:${index}`, center: centers2[index] ?? [0, 0], radius: radiusIn(figure, size2) }));
  }
  const { centers, size } = placesIn(box, MIDDLE);
  return centers.map((center) => ({ ...base, place: null, center, radius: radiusIn(figure, size) }));
}
function radiusIn(figure, place) {
  return isSpiral2(figure) ? px(place / 2) : radiusOf(figure.size, place);
}
function overlayLooks(random, blueprint) {
  if (blueprint.arrangement !== "overlay") return [];
  const types = rotates(blueprint) ? DIRECTIONAL_SHAPES : BASE_SHAPES;
  const looks = [];
  for (const layer of blueprint.layers) {
    const free = types.flatMap((type) => gradesFrom(layer.baseGrade).map((size) => ({ type, size }))).filter((look2) => !looks.some((taken) => taken.type === look2.type && taken.size === look2.size));
    looks.push(random.pick(free));
  }
  return looks;
}
function pictureOf(puzzle, blueprint, base, looks, black, valueOf) {
  const layers = blueprint.layers.map((_layer, index) => puzzle.features[index]).filter((feature) => feature !== void 0);
  const regions = figureRegions2(blueprint);
  const slots = figureSlots(blueprint.arrangement, blueprint.layers);
  const figures = [];
  for (const [index, feature] of layers.entries()) {
    const slot = slots[index] ?? 0;
    const layer = blueprint.layers[index];
    const region = regions[slot] ?? "whole";
    figures[slot] ??= { ...figureIn(region, base, layer?.baseGrade ?? BASE_GRADE), ...looks[slot], ...black.has(region) ? { fill: SMALL_SHAPE_FILL } : {} };
    const figure = figures[slot];
    if (figure === void 0 || layer === void 0) continue;
    const beneath = blueprint.arrangement === "strokeOverlay" && index > 0 ? figure.places : null;
    applyValue(figure, layer, feature.kind, valueOf(feature.name));
    if (beneath !== null) figure.places = sumOf(beneath, figure.places);
    if (layer.dots) figure.dots = true;
  }
  placeRays(figures);
  const noise2 = puzzle.features.find((feature) => feature.role === "noise");
  applyNoise(figures, blueprint.noise, noise2?.kind, noise2 === void 0 ? 0 : valueOf(noise2.name));
  haloed(figures, blueprint);
  const count2 = regions.filter(isBand).length;
  const drawn = [];
  for (const figure of figures) {
    const box = figure.region === "inner" ? innerBox(drawn.filter((element2) => element2.region === "outer"), figure.innermostStroke, blueprint.spiralGap) : boxOf(figure.region, count2, blueprint.regions ?? DEFAULT_DIRECTION);
    drawn.push(...elementsOf(figure, box));
  }
  return drawn;
}
function sumOf(beneath, above) {
  return { layout: beneath.layout, indexes: [.../* @__PURE__ */ new Set([...beneath.indexes, ...above?.indexes ?? []])].sort((a, b) => a - b) };
}
function figureRegions2({ arrangement, layers }) {
  return regionsOf(arrangement, figureCount(arrangement, layers));
}
var UNFILLED = ["white", NO_FILL];
function liesOn(upper, lower) {
  return upper === "whole" || upper === lower || upper === "inner" && lower === "outer";
}
function hasFilledArea(figure, carriers) {
  if (isSpiral2(figure)) return false;
  return figure.divided || figure.dots || !UNFILLED.includes(figure.fill) || carriers.includes("fill");
}
function haloed(figures, blueprint) {
  const slots = figureSlots(blueprint.arrangement, blueprint.layers);
  const carriersOf = (slot) => blueprint.layers.flatMap((layer, index) => slots[index] === slot ? [layer.carrier] : []);
  for (const [slot, figure] of figures.entries()) {
    if (figure === void 0) continue;
    figure.halo = figures.slice(0, slot).some((lower, index) => lower !== void 0 && liesOn(figure.region, lower.region) && hasFilledArea(lower, carriersOf(index)));
  }
}
function placesPerSide(layout) {
  return layoutOf(layout).size / 2;
}
function gridSide(layout) {
  return Math.sqrt(layoutOf(layout).size);
}
function rotates(blueprint) {
  return blueprint.layers.some((layer) => layer.carrier === ROTATION) || NOISE_KINDS.some((kind) => kind.rotation && kind.name === blueprint.noise);
}
function baseShapesOf(blueprint) {
  return rotates(blueprint) ? DIRECTIONAL_SHAPES : BASE_SHAPES;
}
function drawBaseFigure(random, blueprint) {
  return {
    region: "whole",
    type: blueprint.shape ?? random.pick(baseShapesOf(blueprint)),
    size: BASE_GRADE,
    fill: blueprint.arrangement === "overlay" ? NO_FILL : random.pick(FILLS),
    lineStyle: blueprint.lineStyle,
    strokeWidth: BASE_STROKE_WIDTH,
    rotation: 0,
    divided: false,
    halo: false,
    sectors: 0,
    sectorStart: 0,
    // Only a sectors layer divides the figure, and it sets its own division.
    sectorPieces: SECTOR_PIECES.max,
    sectorDirection: "clockwise",
    outerIndex: 1,
    innerIndex: 0,
    shift: 0,
    spiralType: "",
    innermostStroke: 0,
    sidesLayout: SIDE_LAYOUTS[blueprint.division ?? NO_DIVISION],
    outerType: "",
    empty: false,
    counted: false,
    dots: false,
    rays: null,
    places: null,
    symbols: null
  };
}
function spiralTypeFor(type, innermostStroke, radius, gap) {
  const fitting = SPIRAL_TYPES.filter((spiral) => spiralMaxStrokes(spiral, radius, gap) >= innermostStroke);
  return [type, "square"].find((spiral) => fitting.includes(spiral)) ?? fitting[0] ?? type;
}
function spiralSpan(blueprint, puzzle) {
  const spirals = puzzle.features.flatMap((feature, index) => {
    const layer = blueprint.layers[index];
    return layer?.carrier === SPIRAL_CARRIER ? [{ layer, feature }] : [];
  });
  if (spirals.length === 0) return { shift: 0, innermostStroke: 0 };
  const valuesAt = (end) => spirals.filter(({ layer }) => layer.end === end).flatMap(({ feature }) => [...feature.values.flat(), ...puzzle.options.map((option) => option.get(feature.name) ?? 0)]);
  const outers = valuesAt("outer");
  const inners = valuesAt("inner");
  const shift = outers.length > 0 ? Math.min(...outers) - 1 : 0;
  const innermost = inners.length > 0 ? Math.max(...inners) : Math.max(...spirals.map(({ feature }) => fullStrokes(feature.kind)));
  return { shift, innermostStroke: innermost - shift };
}
function figuresOf(blueprint, base, looks) {
  const regions = figureRegions2(blueprint);
  const slots = figureSlots(blueprint.arrangement, blueprint.layers);
  return blueprint.layers.map((_layer, index) => {
    const slot = slots[index] ?? 0;
    const region = regions[slot] ?? "whole";
    const sharing = blueprint.layers.filter((_other, other) => slots[other] === slot);
    if (sharing.some((layer) => isStrokeLayout(layer.layout))) return { region, shape: STROKE, size: null, dots: false };
    if (sharing.some((layer) => layer.dots)) return { region, shape: DOT, size: DOT_GRADE, dots: true };
    const start = { ...figureIn(region, base, sharing[0]?.baseGrade ?? BASE_GRADE), ...looks[slot] };
    const isNoisy = (feature) => region !== "outer" && blueprint.noise === feature;
    const shapeVaries = isNoisy("type") || sharing.some((layer) => carrierNamed(layer.carrier)?.writes === SHAPE);
    const sizeVaries2 = isNoisy("size") || sharing.some((layer) => layer.carrier === "size");
    return { region, shape: shapeVaries ? null : start.type, size: sizeVaries2 ? null : start.size, dots: false };
  });
}
function drawSolvedScene(random, blueprint, puzzle) {
  const drawn = drawBaseFigure(random, blueprint);
  const outerType = blueprint.arrangement === "nesting" ? blueprint.outerShape ?? random.pick(OUTER_SHAPES) : "";
  const span = spiralSpan(blueprint, puzzle);
  const spiralLayer = blueprint.layers.findIndex((layer) => layer.carrier === SPIRAL_CARRIER);
  const radius = spiralLayer < 0 ? SPIRAL_FULL_RADIUS : spiralRadius(blueprint, spiralLayer);
  const base = { ...drawn, outerType, spiralType: spiralTypeFor(drawn.type, span.innermostStroke, radius, blueprint.spiralGap), ...span };
  const looks = overlayLooks(random, blueprint);
  const featureByName = new Map(puzzle.features.map((feature) => [feature.name, feature]));
  const solvedIn = (black2) => matrixFrom((position) => pictureOf(puzzle, blueprint, base, looks, black2, (name) => {
    const feature = featureByName.get(name);
    return feature === void 0 ? 0 : valueAt(feature.values, position);
  }));
  const sceneIn = (black2) => {
    const solved = solvedIn(black2);
    const isShown = (position) => !samePosition(position, puzzle.question) && !puzzle.hidden.some((hidden) => samePosition(hidden, position));
    const fieldPicture = (position) => isShown(position) ? valueAt(solved, position) : null;
    const optionPicture = (option) => pictureOf(puzzle, blueprint, base, looks, black2, (name) => option.get(name) ?? 0);
    const rows = [0, 1, 2].map((row) => ALL_POSITIONS.filter((position) => position.row === row).map(fieldPicture));
    return { fields: rows, options: puzzle.options.map(optionPicture), separations: separationsOf(blueprint) };
  };
  const drawnScene = sceneIn(/* @__PURE__ */ new Set());
  const black = regionsInBlack(blueprint, [...drawnScene.fields.flat(), ...drawnScene.options]);
  return { scene: black.size === 0 ? drawnScene : sceneIn(black), solvedFields: solvedIn(black), figures: figuresOf(blueprint, base, looks) };
}
var FILL_CARRIERS = ["fill", "symbols"];
function regionsInBlack(blueprint, pictures2) {
  if (blueprint.arrangement === "overlay") return /* @__PURE__ */ new Set();
  const regions = figureRegions2(blueprint);
  const slots = figureSlots(blueprint.arrangement, blueprint.layers);
  const fillTold = new Set(blueprint.layers.flatMap((layer, index) => FILL_CARRIERS.includes(layer.carrier) ? [regions[slots[index] ?? 0]] : []));
  const rescued = pictures2.flatMap((picture) => picture ?? []).filter((element2) => !isLegibleSize(element2) && isLegibleSize({ ...element2, fill: SMALL_SHAPE_FILL }));
  return new Set(rescued.map((element2) => element2.region).filter((region) => !fillTold.has(region)));
}
function dividingLine(box, division) {
  const { divider, name } = layoutOf(SIDE_LAYOUTS[division]);
  if (divider === null) throw new RangeError(`Side layout ${name} has no dividing line`);
  const [from, to] = [boxPoint(box, divider[0]), boxPoint(box, divider[1])];
  return [[px(from[0]), px(from[1])], [px(to[0]), px(to[1])]];
}
function guideLinesThrough(centers) {
  const along = (axis2) => [...new Set(centers.map((center) => center[axis2]))].flatMap((value) => {
    const on = centers.filter((center) => center[axis2] === value).map((center) => center[1 - axis2] ?? 0);
    if (on.length < 2) return [];
    const [low, high] = [Math.min(...on), Math.max(...on)];
    return [axis2 === 0 ? [[value, low], [value, high]] : [[low, value], [high, value]]];
  });
  return [...along(1), ...along(0)];
}
function layerBox(blueprint, layer) {
  const regions = figureRegions2(blueprint);
  const region = regions[figureSlots(blueprint.arrangement, blueprint.layers)[layer] ?? 0] ?? "whole";
  return { region, box: boxOf(region, regions.filter(isBand).length, blueprint.regions ?? DEFAULT_DIRECTION) };
}
function separationsOf(blueprint) {
  const separations = [];
  for (const [index, layer] of blueprint.layers.entries()) {
    const { region, box } = layerBox(blueprint, index);
    if (layer.carrier === "sides") {
      const [from, to] = dividingLine(box, blueprint.division ?? NO_DIVISION);
      separations.push({ kind: "line", region, from, to });
    } else if (layer.layout !== null && !isStrokeLayout(layer.layout) && blueprint.placesShownBy !== null && PLACE_CARRIERS.includes(layer.carrier) && needsVisiblePlaces(parseRuleId(layer.rule))) {
      const { layout } = layer;
      const shown2 = separations.some((other) => other.kind !== "line" && other.region === region && other.layout === layout);
      const { centers } = placesIn(box, layoutOf(layout));
      if (shown2) continue;
      separations.push(blueprint.placesShownBy === "faintDots" ? { kind: "faintDots", region, layout, centers } : { kind: "guideLines", region, layout, lines: guideLinesThrough(centers) });
    }
  }
  return separations;
}

// src/generator/sectorDivision.ts
var ANY_DIVISION_FROM_LEVEL = 4;
var EITHER_DIRECTION_FROM_LEVEL = 4;
var COUNTERCLOCKWISE_CHANCE = 0.5;
var FIRST_POLYGON = 3;
var ALL_SECTOR_PIECES = Array.from({ length: SECTOR_PIECES.max - SECTOR_PIECES.min + 1 }, (_unused, index) => SECTOR_PIECES.min + index);
function polygonCorners(shape) {
  const corners = CORNER_SHAPES.findIndex((type) => type === shape);
  return corners >= FIRST_POLYGON ? corners : null;
}
function divisionsFor(level2, shape) {
  if (level2 >= ANY_DIVISION_FROM_LEVEL) return ALL_SECTOR_PIECES;
  const corners = shape === null ? null : polygonCorners(shape);
  return corners === null ? EVEN_SECTOR_PIECES : [corners];
}
function runsThroughCorners(pieces, shape) {
  return shape !== null && polygonCorners(shape) === pieces;
}
function divisionPossible(level2, pieces, shapes) {
  return shapes.some((shape) => divisionsFor(level2, shape).includes(pieces)) || divisionsFor(level2, null).includes(pieces);
}

// src/generator/strokeOverlay.ts
var LATIN = ["latin(orientation=rising)/matrix", "latin(orientation=falling)/matrix"];
var CONSTANT = ["constant/row", "constant/column"];
var COMBINATIONS = [
  [[LATIN[0], LATIN[1]], [LATIN[1], LATIN[0]]],
  LATIN.flatMap((latin) => CONSTANT.map((constant) => [latin, constant])),
  [[CONSTANT[0], CONSTANT[1]], [CONSTANT[1], CONSTANT[0]]]
];
var PLACES_CARRIER = "places";
function candidateOf(layout, id) {
  const carrier2 = carrierNamed(PLACES_CARRIER);
  const rule = findRule(carrier2.kindOf({ lineStyles: [], layout, withEmpty: false }), id, carrier2.attribute);
  return { carrier: carrier2, layout, withEmpty: false, rule };
}
function drawOverlayLayers(random, avoided) {
  const layout = random.pick(STROKE_LAYOUT_NAMES);
  const open = COMBINATIONS.map((directions) => directions.map((rules) => rules.map((id) => candidateOf(layout, id))).filter((pair) => pair.every(({ rule }) => !avoided?.has(rule.type)))).filter((directions) => directions.length > 0);
  return open.length === 0 ? void 0 : random.pick(random.pick(open));
}
function drawOverlayValues(random, layers) {
  return layers.map(({ rule, layout }) => {
    if (!isStrokeLayout(layout)) throw new RangeError(`No stroke layout: ${layout}`);
    const figures = drawFigures(random, layout);
    const indexOf = figureIndexOf(parseRuleId(rule));
    return matrixFrom((position) => figures[indexOf(position)]);
  });
}
function wrongFigures(layer, solution) {
  if (layer.kind.type !== "placeset" || !isStrokeLayout(layer.kind.layout)) return [];
  const near = figureCatalog(layer.kind.layout).flat().filter((figure) => popcount(figure ^ solution) === 1);
  return [.../* @__PURE__ */ new Set([...layer.values.flat(), ...near])].filter((figure) => figure !== solution);
}
var SUM_TRIES = 50;
function distinctSums([first, second]) {
  const sums = first.flatMap((a) => second.map((b) => a | b));
  return new Set(sums).size === sums.length;
}
function sample2(random, items, count2) {
  const rest2 = [...items];
  return Array.from({ length: Math.min(count2, rest2.length) }, () => rest2.splice(random.int(rest2.length), 1)[0]);
}
function overlayValueSets(random, context, counts) {
  const pools = context.layers.map((layer) => {
    const solution = valueAt(layer.values, context.puzzle.question);
    return { solution, wrong: wrongFigures(layer, solution) };
  });
  for (let attempt = 0; attempt < SUM_TRIES; attempt++) {
    const sets = pools.map(({ solution, wrong }, index) => [solution, ...sample2(random, wrong, counts[index])]);
    if (distinctSums(sets)) return sets;
  }
  return void 0;
}

// src/generator/strokeOptions.ts
function subsets(items, size) {
  if (size === 0) return [[]];
  return items.flatMap((item, index) => subsets(items.slice(index + 1), size - 1).map((rest2) => [item, ...rest2]));
}
function preferredStrokes(random, size, mistaken) {
  const rest2 = Array.from({ length: size }, (_unused, index) => index);
  const shuffled2 = [];
  while (rest2.length > 0) shuffled2.push(...rest2.splice(random.int(rest2.length), 1));
  const isMistaken = (stroke) => mistaken >> stroke & 1;
  return shuffled2.sort((a, b) => isMistaken(b) - isMistaken(a));
}
function strokeValues(random, context, { layer, judging, intended }) {
  if (layer.kind.type !== "placeset" || !isStrokeLayout(layer.kind.layout)) return void 0;
  const most = MOST_STROKES_OF_A_FIELD[layer.kind.layout];
  const solution = context.solutionValue(layer);
  const mistaken = otherOperationValues(context, layer, intended).reduce((strokes2, value) => strokes2 | value ^ solution, 0);
  const strokes = preferredStrokes(random, layoutOf(layer.kind.layout).size, mistaken);
  for (const picked of subsets(strokes, TOGGLED_STROKES)) {
    const toggles = picked.reduce((all, stroke) => all.flatMap((mask) => [mask, mask | fromPlaces([stroke])]), [0]);
    const values = toggles.map((mask) => solution ^ mask);
    if (values.every((value) => popcount(value) <= most && (value === solution || !judging.of(value).forbidden))) return values;
  }
  return void 0;
}

// src/generator/draft.ts
var NOISE_FEATURE = "noise";
var NOISE_TRIES = 100;
var MAX_WRONG_VALUES = 3;
var MAX_VARIANTS_BEFORE_NULL = 4;
function featureNames(layers) {
  return layers.map((layer, index) => {
    const before = layers.slice(0, index).filter((other) => other.carrier === layer.carrier).length;
    return before === 0 ? layer.carrier : `${layer.carrier}${before + 1}`;
  });
}
function kindOfLayer(lineStyles, layer) {
  const kind = carrierOf(layer).kindOf({ lineStyles, layout: layer.layout, withEmpty: layer.withEmpty });
  if (layer.rotatingRays && kind.type === "ordinal") return { ...kind, min: 1, max: kind.max - 1 };
  const pieces = layer.sectorFill?.pieces ?? null;
  if (kind.type === "cyclic" && pieces !== null) return { ...kind, size: pieces };
  const most = layer.maxStrokes ?? pieces;
  return most === null || kind.type !== "ordinal" ? kind : { ...kind, max: Math.min(kind.max, most) };
}
function carrierOf(layer) {
  const carrier2 = carrierNamed(layer.carrier);
  if (carrier2 === void 0) throw new RangeError(`Unknown carrier ${layer.carrier}`);
  return carrier2;
}
function withTurnedShapes(puzzle, scene) {
  const elements = [...scene.fields.flat().flatMap((picture) => picture ?? []), ...scene.options.flat()];
  const shapes = [...new Set(elements.filter((element2) => element2.rotation !== 0).map((element2) => element2.type))].sort();
  const features = puzzle.features.map((feature) => feature.attribute === ROTATION && shapes.length > 0 ? { ...feature, shapes } : feature);
  return { ...puzzle, features };
}
function drawFeatures(random, blueprint) {
  const names = featureNames(blueprint.layers);
  const ruled = blueprint.layers.map((_layer, index) => ruleOfLayer(blueprint, index));
  const drawn = drawValues(random, blueprint, ruled);
  if (drawn === void 0) return void 0;
  const layers = blueprint.layers.map((layer, index) => {
    const { kind } = ruled[index];
    const values = drawn[index];
    const variants = domainOf(kind).length < MAX_VARIANTS_BEFORE_NULL ? domainOf(kind).length : null;
    const placement2 = layer.placement === null ? {} : { placement: layer.placement };
    const sectorFill = layer.sectorFill === null ? {} : { sectorFill: layer.sectorFill };
    const end = layer.end === "outer" ? { end: layer.end } : {};
    return { name: names[index] ?? layer.carrier, kind: markEmptyUse(kind, values), role: "layer", rule: parseRuleId(layer.rule), attribute: carrierOf(layer).attribute, variants, values, ...placement2, ...sectorFill, ...end };
  });
  const noise2 = drawNoiseFeature(random, blueprint);
  return noise2 === void 0 ? layers : [...layers, noise2];
}
function drawValues(random, blueprint, ruled) {
  if (blueprint.arrangement === "strokeOverlay") return drawOverlayValues(random, blueprint.layers);
  const drawn = [];
  for (let index = 0; index < ruled.length; index++) {
    const first = ruled[index];
    const second = isSecondEnd(blueprint.layers, index + 1) ? ruled[index + 1] : void 0;
    if (first === void 0) return void 0;
    if (second === void 0) {
      const values = drawLayerValues(random, first.kind, first.rule);
      if (values === void 0) return void 0;
      drawn.push(values);
    } else {
      const both = drawEndValues(random, first, second);
      if (both === void 0) return void 0;
      drawn.push(...both);
      index++;
    }
  }
  return drawn;
}
function ruleOfLayer(blueprint, index) {
  const layer = blueprint.layers[index];
  const drawnKind = kindOfLayer(blueprint.lineStyles, layer);
  const fitting = layer.carrier === "lineStyle" ? onSpiral(blueprint, drawnKind) : drawnKind;
  const kind = carrierOf(layer).writes === SHAPE && figureMates(blueprint, index).some(dividesFigure) ? divisible(fitting) : fitting;
  const rule = findRule(kind, layer.rule, carrierOf(layer).attribute);
  return rule === void 0 ? void 0 : { kind, rule };
}
function onSpiral(blueprint, kind) {
  const styles = spiralStylesOfRule(blueprint.lineStyles, blueprint);
  return styles === null || kind.type !== "nominal" ? kind : { ...kind, values: styles };
}
function divisible(kind) {
  return kind.type === "nominal" ? { ...kind, values: kind.values.filter((value) => maxSectorPieces(value) > 0) } : kind;
}
function noiseKindOf(blueprint, kind) {
  if (kind.name === LINE_STYLE_NOISE) return { type: "nominal", values: blueprint.fittingLineStyles };
  const pieces = blueprint.layers.find((layer) => layer.sectorFill !== null)?.sectorFill?.pieces;
  if (kind.name === SECTOR_POSITION_NOISE && pieces !== void 0) return { type: "cyclic", size: pieces };
  return kind.carrier === "type" && blueprint.layers.some(dividesFigure) ? divisible(kind.kind) : kind.kind;
}
function drawNoiseFeature(random, blueprint) {
  const kind = NOISE_KINDS.find((candidate) => candidate.name === blueprint.noise);
  if (kind === void 0) return void 0;
  for (let attempt = 0; attempt < NOISE_TRIES; attempt++) {
    const values = matrixFrom(() => drawValue(random, noiseKindOf(blueprint, kind)));
    const feature = { name: NOISE_FEATURE, kind: noiseKindOf(blueprint, kind), role: "noise", rule: null, attribute: kind.attribute, variants: null, values };
    if (linePatterns(feature).length === 0 && matrixPatterns(feature).length === 0) return feature;
  }
  return void 0;
}
function noiseValues(random, feature, count2, answer) {
  for (let attempt = 0; attempt < NOISE_TRIES; attempt++) {
    const values = Array.from({ length: count2 }, () => random.pick(domainOf(feature.kind)));
    if (singlesOutSolution(feature.kind, values, answer) === null) return values;
  }
  return void 0;
}
function shuffledIndices(random, count2) {
  const rest2 = [...Array(count2).keys()];
  const out = [];
  while (rest2.length > 0) out.push(...rest2.splice(random.int(rest2.length), 1));
  return out;
}
var EXTRA_BLOCKERS_TRIED = 40;
function judge(context, layer, intended) {
  const alternatives = alternativesFor(context, layer, intended.key, intended.descriptionLength + context.margin);
  const easier = easierCandidates(context, layer);
  return {
    easier: easier.length,
    of(value) {
      const option = /* @__PURE__ */ new Map([[layer.name, value]]);
      return {
        forbidden: alternatives.some((alternative) => alternative.view.valueOfOption(option) === alternative.value),
        blocks: easier.flatMap(({ view: view2, candidate }, index) => candidate.solutions.has(view2.valueOfOption(option)) ? [index] : [])
      };
    }
  };
}
function allowedBeside(context, layer, picked) {
  const ends = twoEndsOf(context.puzzle.features);
  if (ends === void 0) return () => true;
  const truthOf = (feature) => valueAt(feature.values, context.puzzle.question);
  if (layer.name === ends.inner.name) return (value) => !tooFewStrokes(value, truthOf(ends.outer));
  if (layer.name !== ends.outer.name) return () => true;
  const earliestEnd = Math.min(...picked.get(ends.inner.name) ?? [truthOf(ends.inner)]);
  return (value) => !tooFewStrokes(earliestEnd, value);
}
function pickWrong(random, context, layer, intended, { count: count2, allowed }) {
  const judging = judge(context, layer, intended);
  const typical = plausibleWrongValues(context, layer, intended).filter(allowed);
  const domain = domainOf(layer.kind).filter(allowed);
  const truth = valueAt(layer.values, context.puzzle.question);
  const others = judging.easier > 0 ? domain.filter((value) => value !== truth && !typical.includes(value)) : [];
  const extra = Array.from({ length: Math.min(EXTRA_BLOCKERS_TRIED, others.length) }, () => others.splice(random.int(others.length), 1)[0] ?? truth);
  const pool = [...typical, ...extra].map((value) => ({ value, ...judging.of(value) })).filter((entry) => !entry.forbidden);
  const typicalValues = new Set(typical);
  const uncovered = new Set(Array.from({ length: judging.easier }, (_unused, index) => index));
  const picked = [];
  while (picked.length < count2) {
    const left = pool.filter((entry) => !picked.includes(entry.value) && (typicalValues.has(entry.value) || entry.blocks.some((index) => uncovered.has(index))));
    if (left.length === 0) return void 0;
    const gain = (entry) => entry.blocks.filter((index) => uncovered.has(index)).length;
    const best = Math.max(...left.map(gain));
    const chosen = random.pick(left.filter((entry) => gain(entry) === best));
    picked.push(chosen.value);
    chosen.blocks.forEach((index) => uncovered.delete(index));
  }
  return picked;
}
var EQUAL_DIFFICULTY_TIE_CHANCE = 0.5;
function wideLayerOf(random, context, pools) {
  const [first = 0, second = 0] = context.layers.map((layer2) => context.intendedRule(layer2)?.difficulty ?? 0);
  const preferred = first === second ? random.chance(EQUAL_DIFFICULTY_TIE_CHANCE) ? 0 : 1 : first > second ? 0 : 1;
  const fits2 = (index) => (pools[index]?.length ?? 0) >= MAX_WRONG_VALUES;
  if (fits2(preferred)) return preferred;
  const layer = context.layers[preferred];
  const variants = layer === void 0 ? 0 : layer.variants ?? domainOf(layer.kind).length;
  const other = 1 - preferred;
  return first !== second && variants >= MAX_VARIANTS_BEFORE_NULL ? void 0 : fits2(other) ? other : void 0;
}
function wrongCounts(random, context, pools) {
  const { layers } = context;
  if (layers.length === 1) return [MAX_WRONG_VALUES];
  if (layers.length === 2) {
    const wide = wideLayerOf(random, context, pools);
    return wide === void 0 ? void 0 : [wide === 0 ? MAX_WRONG_VALUES : 1, wide === 1 ? MAX_WRONG_VALUES : 1];
  }
  return layers.map(() => 1);
}
function layerValueSets(random, context) {
  const [figure] = context.layers;
  if (isStrokeOverlay(context.puzzle.features)) {
    const counts2 = wrongCounts(random, context, context.layers.map(() => Array.from({ length: MAX_WRONG_VALUES }, () => 0)));
    return counts2 === void 0 ? void 0 : overlayValueSets(random, context, counts2);
  }
  if (figure !== void 0 && isStrokeFeature(figure.kind)) {
    const intended = context.intendedRule(figure);
    const values = intended === void 0 ? void 0 : strokeValues(random, context, { layer: figure, judging: judge(context, figure, intended), intended });
    return values === void 0 ? void 0 : [values];
  }
  const pools = context.layers.map((layer) => {
    const intended = context.intendedRule(layer);
    return intended === void 0 ? [] : plausibleWrongValues(context, layer, intended).filter(allowedBeside(context, layer, /* @__PURE__ */ new Map()));
  });
  const counts = wrongCounts(random, context, pools);
  if (counts === void 0) return void 0;
  const sets = [];
  const picked = /* @__PURE__ */ new Map();
  for (const [index, layer] of context.layers.entries()) {
    const intended = context.intendedRule(layer);
    const wanted = { count: counts[index] ?? 1, allowed: allowedBeside(context, layer, picked) };
    const wrong = intended === void 0 ? void 0 : pickWrong(random, context, layer, intended, wanted);
    if (wrong === void 0) return void 0;
    const set = [valueAt(layer.values, context.puzzle.question), ...wrong];
    picked.set(layer.name, set);
    sets.push(set);
  }
  return sets;
}
function drawOptions(random, context) {
  const { puzzle } = context;
  const sets = layerValueSets(random, context);
  if (sets === void 0) return void 0;
  const combinations = sets.reduce((all, set) => all.flatMap((prefix) => set.map((value) => [...prefix, value])), [[]]);
  const shuffled2 = shuffledIndices(random, combinations.length);
  const answer = shuffled2.findIndex((index) => (combinations[index] ?? []).every((value, layer) => value === sets[layer]?.[0]));
  const noise2 = puzzle.features.find((feature) => feature.role === "noise");
  const noiseOfOptions = noise2 === void 0 ? void 0 : noiseValues(random, noise2, shuffled2.length, answer);
  if (noise2 !== void 0 && noiseOfOptions === void 0) return void 0;
  const options2 = shuffled2.map((index, position) => {
    const entries = context.layers.map((layer, layerIndex) => [layer.name, combinations[index]?.[layerIndex] ?? 0]);
    return new Map(noise2 === void 0 ? entries : [...entries, [noise2.name, noiseOfOptions?.[position] ?? 0]]);
  });
  return { options: options2, answer };
}
function withSolutionOnly(blueprint, features, previous) {
  const solution = new Map(features.map((feature) => [feature.name, feature.role === "noise" ? 0 : valueAt(feature.values, blueprint.question)]));
  return {
    level: blueprint.level,
    features,
    hidden: blueprint.hidden === null ? [] : [blueprint.hidden],
    question: blueprint.question,
    options: [solution],
    answer: 0,
    history: previous,
    lineStyle: blueprint.lineStyle
  };
}

// src/generator/random.ts
function sceneSeedOf(seed) {
  return seed + 1;
}
function noveltySeedOf(seed) {
  return seed + 2;
}
function randomFrom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = state + 1831565813 >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ mixed >>> 15, mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61);
    return ((mixed ^ mixed >>> 14) >>> 0) / 2 ** 32;
  };
  const int = (n) => {
    if (!Number.isInteger(n) || n < 1) throw new RangeError(`Cannot draw from ${n} items`);
    return Math.floor(next() * n);
  };
  return {
    int,
    chance: (p) => next() < p,
    pick(items) {
      const item = items[int(items.length)];
      if (item === void 0) throw new RangeError("Cannot pick from an empty list");
      return item;
    },
    pickWeighted(items, weightOf) {
      const weights = items.map(weightOf);
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      if (total <= 0) throw new RangeError("Cannot pick: no item has a weight above 0");
      let point = next() * total;
      for (const [index, item] of items.entries()) {
        point -= weights[index] ?? 0;
        if (point < 0 && (weights[index] ?? 0) > 0) return item;
      }
      const last = items.filter((_item, index) => (weights[index] ?? 0) > 0).pop();
      if (last === void 0) throw new RangeError("Cannot pick from an empty list");
      return last;
    }
  };
}

// src/generator/blueprint.ts
var MAX_ATTEMPTS = 400;
var SEED_NOVELTY_ATTEMPTS = 100;
var MAX_VALUES_ON_SHARED_LINE = 64;
var END_ATTEMPTS = 10;
var DICE_CHANCE = 0.5;
var SPIRAL2 = "spiral";
var SECTOR_START = "sectorStart";
var SOLID3 = "solid";
var THICKEST = STROKE_WIDTHS[STROKE_WIDTHS.length - 1] ?? BASE_STROKE_WIDTH;
var PLAIN_SHAPE = BASE_SHAPES[0] ?? "circle";
var MOST_CORNERS = CORNER_SHAPES[CORNER_SHAPES.length - 1] ?? PLAIN_SHAPE;
var COUNT_PLACES_CHANCE = 0.5;
function directionOf(rule) {
  return rule.id.scope === "matrix" ? "both" : rule.id.scope;
}
function layerOf(candidate) {
  const { rule } = candidate;
  return {
    rule: rule.key,
    family: rule.id.family,
    carrier: candidate.carrier.name,
    layout: candidate.layout,
    withEmpty: candidate.withEmpty,
    direction: directionOf(rule),
    level: rule.level,
    type: rule.type,
    difficulty: rule.difficulty,
    placement: null,
    rays: null,
    rotatingRays: false,
    dots: false,
    baseGrade: BASE_GRADE,
    end: candidate.carrier.name === SPIRAL2 ? "inner" : null,
    maxStrokes: null,
    sectorFill: null
  };
}
function withCountDots(attempt, room) {
  return room.layers.map((layer, index) => layer.carrier === "count" && !isRayLayer(layer) && countAsDots(smallestRadiusOf(attempt, room, index)) ? { ...layer, dots: true } : layer);
}
function withEnd(layer, end) {
  return end === void 0 ? layer : { ...layer, end };
}
function withPlacement(attempt, layer, pinned) {
  const { random, level: level2 } = attempt;
  if (isRayLayer(layer)) return { ...layer, placement: rayOrder(random, pinned) };
  if (layer.carrier !== "count") return layer;
  if (isRayFillOrder(pinned)) throw new DrawError(`--fill-order ${pinned}: a ray fill order needs a layer on rays`);
  const fillOnly = layer.layout === INNER_COUNT_LAYOUT;
  if (fillOnly && pinned === DICE_PLACEMENT) throw new DrawError("--fill-order dice: a count in the 2\xD72 grid takes a fill order, dice need the 3\xD73 grid");
  const placement2 = pinned ?? (!fillOnly && (level2 < FILL_ORDER_FROM_LEVEL || random.chance(DICE_CHANCE)) ? DICE_PLACEMENT : random.pick(FILL_ORDERS));
  return { ...layer, placement: placement2 };
}
function rayOrder(random, pinned) {
  if (pinned === void 0) return random.pick(RAY_FILL_ORDERS);
  if (!isRayFillOrder(pinned)) throw new DrawError(`--fill-order ${pinned}: rays take a ray fill order, e.g. rays0Clockwise`);
  return pinned;
}
function fittingLineStyles(attempt, room) {
  const { layers } = room;
  if (layers.some((layer) => layer.carrier === "lineStyle")) return [SOLID3];
  if (layers.some((layer) => carrierNamed(layer.carrier)?.counted)) return [COUNTED_LINE_STYLE];
  if (layers.every(isRayLayer)) return [SOLID3];
  const drawn = layers.flatMap((layer, index) => layer.dots || isRayLayer(layer) ? [] : [smallestRadiusOf(attempt, room, index)]);
  const widest = layers.some((layer) => layer.carrier === "strokeWidth") ? THICKEST : BASE_STROKE_WIDTH;
  return lineStylesThatFit(attempt.draw.lineStyles, Math.min(...drawn), widest);
}
function figureMinimum(attempt, room, layer) {
  const carriers = figureMates(room, layer).map((mate) => mate.carrier);
  const styles = carriers.includes("lineStyle") ? attempt.draw.lineStyles : [SOLID3];
  const worst = (lineStyle) => minimumRadius({
    type: carriers.includes("corners") ? MOST_CORNERS : PLAIN_SHAPE,
    lineStyle,
    strokeWidth: carriers.includes("strokeWidth") ? THICKEST : BASE_STROKE_WIDTH,
    sectors: figureMates(room, layer).some(dividesFigure) ? 1 : 0
  });
  return Math.max(...styles.map(worst));
}
function baseGradeOf(attempt, room, layer) {
  const { dots, carrier: carrier2, layout } = room.layers[layer] ?? { dots: false, carrier: "", layout: null };
  if (dots || carrier2 === SPIRAL2 || isRayLayer({ carrier: carrier2, layout })) return BASE_GRADE;
  return attempt.geometry.baseGrade(room, layer, () => legibleBaseGrade(room, layer, figureMinimum(attempt, room, layer)));
}
function smallestRadiusOf(attempt, room, layer) {
  return attempt.geometry.smallestRadius(room, layer, () => smallestRadius(room, layer));
}
function withBaseGrades(attempt, room) {
  const grades = room.layers.map((_layer, index) => baseGradeOf(attempt, room, index));
  if (grades.includes(null)) return void 0;
  return room.layers.map((layer, index) => ({ ...layer, baseGrade: grades[index] ?? BASE_GRADE }));
}
var TRIAL_SEED = 0;
function withSpiralStrokes(attempt, room) {
  const layers = room.layers.map((layer, index) => layer.carrier === SPIRAL2 ? { ...layer, maxStrokes: spiralStrokesAt(room, index) } : layer);
  const ruleOf = (layer) => {
    const kind = kindOfLayer(attempt.draw.lineStyles, layer);
    const rule = findRule(kind, layer.rule, carrierNamed(layer.carrier)?.attribute ?? null);
    return rule === void 0 ? void 0 : { kind, rule };
  };
  const fits2 = layers.every((layer, index) => {
    if (layer.maxStrokes === null || isSecondEnd(layers, index)) return true;
    const first = ruleOf(layer);
    const next = layers[index + 1];
    if (first === void 0) return false;
    if (next === void 0 || !isSecondEnd(layers, index + 1)) return drawLayerValues(randomFrom(TRIAL_SEED), first.kind, first.rule) !== void 0;
    const second = ruleOf(next);
    return second !== void 0 && drawEndValues(randomFrom(TRIAL_SEED), first, second) !== void 0;
  });
  return fits2 ? layers : void 0;
}
function dividesFigure(layer) {
  return carrierNamed(layer.carrier)?.writes === SECTOR_FILL;
}
var STEP_PARAMS2 = ["step", "across", "down"];
function stepFits(layer, pieces) {
  if (layer.carrier !== SECTOR_START) return true;
  const { params } = parseRuleId(layer.rule);
  return STEP_PARAMS2.every((name) => {
    const step = params[name];
    return typeof step !== "number" || Math.abs(step) <= Math.floor(pieces / 2);
  });
}
function fitsPieces(attempt, room, layer, pieces) {
  const divided = { ...layer, sectorFill: { pieces, throughCorners: false, direction: "clockwise" } };
  const kind = kindOfLayer(attempt.draw.lineStyles, divided);
  if (room.layers.length === 1 && domainOf(kind).length <= MAX_WRONG_VALUES) return false;
  if (!stepFits(layer, pieces)) return false;
  const rule = findRule(kind, layer.rule, carrierNamed(layer.carrier)?.attribute ?? null);
  return rule !== void 0 && drawLayerValues(randomFrom(TRIAL_SEED), kind, rule) !== void 0;
}
function constantShape(room, layer, shapes) {
  const outer = regionOfLayer(room, layer) === "outer";
  if (figureMates(room, layer).some((mate) => carrierNamed(mate.carrier)?.writes === SHAPE)) return null;
  if (outer) return shapes.outerShape;
  return room.noise === "type" ? null : shapes.shape;
}
function drawDirection({ random, level: level2 }) {
  return level2 >= EITHER_DIRECTION_FROM_LEVEL && random.chance(COUNTERCLOCKWISE_CHANCE) ? "counterclockwise" : "clockwise";
}
function drawFilled(random, pieces) {
  return 1 + random.int(pieces - 1);
}
function withSectorDivision(attempt, room, pins) {
  const pinned = pins?.sectorPieces;
  const sectored = room.layers.flatMap((layer, index) => dividesFigure(layer) ? [index] : []);
  if (sectored.length === 0) return { layers: room.layers, shape: null, outerShape: null };
  const { random, level: level2 } = attempt;
  const baseShapes = baseShapesOf(room);
  if (pinned !== void 0 && !divisionPossible(level2, pinned, baseShapes)) {
    throw new DrawError(`--sector-pieces ${pinned}: level ${level2} divides into ${divisionsFor(level2, null).join(", ")} pieces or through the corners of a polygon`);
  }
  const fitting = new Map(sectored.map((index) => {
    const layer = room.layers[index];
    return [index, ALL_SECTOR_PIECES.filter((pieces) => layer !== void 0 && (pinned === void 0 || pieces === pinned) && fitsPieces(attempt, room, layer, pieces))];
  }));
  const outerShapes = room.arrangement === "nesting" ? OUTER_SHAPES : [null];
  const choices = baseShapes.flatMap((shape) => outerShapes.map((outerShape) => {
    const shapes2 = { shape, outerShape };
    const perLayer2 = sectored.map((index) => {
      const constant = constantShape(room, index, shapes2);
      const most = maxSectorPieces(constant);
      return { index, constant, pieces: divisionsFor(level2, constant).filter((pieces) => pieces <= most && fitting.get(index)?.includes(pieces)) };
    });
    return { shapes: shapes2, perLayer: perLayer2 };
  })).filter(({ perLayer: perLayer2 }) => perLayer2.every(({ pieces }) => pieces.length > 0));
  if (choices.length === 0) return void 0;
  const { shapes, perLayer } = random.pick(choices);
  const layers = [...room.layers];
  for (const { index, constant, pieces } of perLayer) {
    const layer = layers[index];
    const drawnPieces = random.pick(pieces);
    const filled = layer?.carrier === SECTOR_START ? { filled: drawFilled(random, drawnPieces) } : {};
    const direction = pins?.sectorDirection ?? drawDirection(attempt);
    if (layer !== void 0) layers[index] = { ...layer, sectorFill: { pieces: drawnPieces, throughCorners: runsThroughCorners(drawnPieces, constant), direction, ...filled } };
  }
  return { layers, ...shapes };
}
function fittingRegions(attempt, room) {
  const limits = (layer) => layer.carrier !== "count" && !isRayLayer(layer);
  return REGION_DIRECTIONS.filter((regions) => room.layers.every((layer, index) => !limits(layer) || baseGradeOf(attempt, { ...room, regions }, index) !== null));
}
function drawRegions(attempt, room, pinned) {
  if (room.arrangement !== "separate") return null;
  const fitting = fittingRegions(attempt, room);
  if (pinned !== void 0) return fitting.includes(pinned) ? pinned : void 0;
  return fitting.length === 0 ? void 0 : attempt.random.pick(fitting);
}
function dotsCarryOnlyCount(arrangement, layers, noise2) {
  if (!layers.some((layer) => layer.dots)) return true;
  if (arrangement === "bundle") return false;
  if (noise2 === COUNT_PLACES_NOISE) return true;
  return noise2 === null || layers.some((layer) => !layer.dots && !isRayLayer(layer));
}
function spiralKeepsFullSize(arrangement, layers) {
  const carriers = layers.map((layer) => layer.carrier);
  const slots = figureSlots(arrangement, layers);
  const inside = carriers.filter((_carrier, index) => slots[index] !== 0);
  if (arrangement === "nesting") return !(carriers[0] === SPIRAL2 && inside.includes("count"));
  return arrangement !== "bundle" || !(carriers.includes(SPIRAL2) && carriers.includes("size"));
}
function noveltiesAt(level2, drawable) {
  return [
    ...newGroups(level2).filter(drawable).map((name) => ({ kind: "rule", name })),
    ...STRUCTURES.filter((structure) => structure.level === level2).map((structure) => ({ kind: "structure", name: structure.name }))
  ];
}
var OUTER_FIXED = ["count", "position", "fill", "size", "type", "corners", ROTATION, RAY_START];
var OVERLAID_CARRIERS = ["places", "sides"];
function rayRotationFits(arrangement, together) {
  const names = together.map((candidate) => candidate.carrier.name);
  if (!names.includes(RAY_START)) return true;
  if (arrangement === "nesting") return false;
  return arrangement !== "bundle" || names.every((name, index) => (name === RAY_START || name === "count") && names.indexOf(name) === index);
}
function fitsArrangement(arrangement, chosen, candidate) {
  const { carrier: carrier2 } = candidate;
  const inner = arrangement === "nesting" && chosen.length === 1;
  if (!rayRotationFits(arrangement, [...chosen, candidate])) return false;
  if (carrier2.name === "count" && candidate.layout === INNER_COUNT_LAYOUT !== inner) return false;
  if (arrangement === "nesting" && chosen.length === 0 && OUTER_FIXED.includes(carrier2.name)) return false;
  if (inner && carrier2.name === "position") return false;
  if (arrangement === "bundle" || arrangement === "nesting") {
    if (!carrier2.shapeFeature || chosen.some((other) => other.carrier.writes === carrier2.writes)) return false;
    if (arrangement === "bundle" && chosen.some((other) => clashesWithRotation(other.carrier, carrier2) || hidesFilling(other.carrier, carrier2))) return false;
    const sharing = arrangement === "bundle" ? chosen : chosen.slice(1);
    return !lineStyleSpoilsCount([...sharing.map((other) => other.carrier), carrier2]);
  }
  if (arrangement === "overlay") return OVERLAID_CARRIERS.includes(carrier2.name) && chosen.every((other) => other.layout === candidate.layout);
  return carrier2.shapeFeature ? chosen.every((other) => other.carrier.name !== carrier2.name) : true;
}
function fitsDirection(draw, novelty, chosen, candidate) {
  const first = chosen[0];
  if (first === void 0) return true;
  if (draw.sameDirection) return first.rule.id.scope === candidate.rule.id.scope;
  if (novelty?.name === "differentDirections") return chosen.every((other) => other.rule.id.scope !== candidate.rule.id.scope);
  return true;
}
function drawLayer(attempt, group, arrangement, novelty, chosen) {
  const { random, avoid, draw } = attempt;
  const fits2 = attempt.poolOf(group).filter(
    (candidate) => !avoid.types?.has(candidate.rule.type) && fitsArrangement(arrangement, chosen, candidate) && // A stroke figure is drawn only to show the new set operation, on its own level (research §3).
    (!isStrokeFigure(candidate.carrier.name, candidate.layout) || chosen.length === 0 && novelty?.name === group && candidate.rule.level === attempt.level) && fitsDirection(draw, novelty, chosen, candidate)
  );
  if (fits2.length === 0) return void 0;
  const family = random.pick([...new Set(fits2.map((candidate) => candidate.rule.id.family))]);
  const ofFamily = fits2.filter((candidate) => candidate.rule.id.family === family);
  const carrier2 = random.pick([...new Set(ofFamily.map((candidate) => candidate.carrier.name))]);
  return pickVariant(random, ofFamily.filter((candidate) => candidate.carrier.name === carrier2));
}
function pickArrangement(attempt, novelty) {
  const forced = novelty?.kind === "structure" ? FORCED_ARRANGEMENT[novelty.name] : void 0;
  if (forced !== void 0) return forced;
  if (attempt.draw.layers === 1) return "single";
  const unlocked = Object.keys(ARRANGEMENT_LEVELS).filter((name) => ARRANGEMENT_LEVELS[name] <= attempt.level);
  return attempt.random.pick(unlocked);
}
function layerCount(attempt, arrangement) {
  const { random, level: level2, draw } = attempt;
  if (arrangement === "bundle" && level2 >= THREE_FEATURE_BUNDLE_FROM_LEVEL && draw.layers < MAX_LAYERS) return random.pick([draw.layers, MAX_LAYERS]);
  return draw.layers;
}
function hasCandidate(attempt, group) {
  return attempt.poolOf(group).some((candidate) => !attempt.avoid.types?.has(candidate.rule.type));
}
function earlierGroupsOf(attempt) {
  return earlierGroups(attempt.level).filter((group) => hasCandidate(attempt, group));
}
function drawLayers(attempt, novelty, arrangement, count2) {
  const { random } = attempt;
  if (arrangement === "strokeOverlay") return drawOverlayLayers(random, attempt.avoid.types);
  const chosen = [];
  if (novelty?.kind === "rule") {
    const first = drawLayer(attempt, novelty.name, arrangement, novelty, chosen);
    if (first === void 0) return void 0;
    if (isStrokeFigure(first.carrier.name, first.layout)) return [first];
    chosen.push(first);
  }
  const earlier = earlierGroupsOf(attempt);
  if (chosen.length < count2 && earlier.length === 0) return void 0;
  while (chosen.length < count2) {
    const group = random.pick(earlier);
    const next = drawLayer(attempt, group, arrangement, novelty, chosen);
    if (next === void 0) return void 0;
    chosen.push(next);
  }
  return chosen;
}
function drawQuestion(attempt, rules, pinned, hidden) {
  const { random, level: level2, avoid } = attempt;
  const allowed = questionPositions(rules, level2).filter((position) => hidden === void 0 || hidden === null || !samePosition(position, hidden));
  const weighted = allowed.filter((position) => fieldWeight(level2, fieldClass(position)) > 0);
  const pool = weighted.length > 0 || !pinned ? weighted : allowed;
  const fresh = pool.filter((position) => avoid.question === void 0 || !samePosition(position, avoid.question));
  const candidates2 = fresh.length > 0 ? fresh : pool;
  if (candidates2.length === 0) return void 0;
  return random.pickWeighted(candidates2, (position) => pinned && weighted.length === 0 ? 1 : fieldWeight(level2, fieldClass(position)));
}
function drawNoise(attempt, arrangement, candidates2, lineStyles) {
  const used = new Set(candidates2.map((candidate) => candidate.carrier.name));
  const rotates2 = candidates2.some(({ rule }) => rule.id.family === "symmetryStep" || typeof rule.id.params["post"] === "string" && rule.id.params["post"] !== "complement");
  const shapeChanges = candidates2.some(({ carrier: carrier2 }) => carrier2.writes === SHAPE);
  const divided = candidates2.some(({ carrier: carrier2 }) => carrier2.writes === SECTOR_FILL);
  const innerCount = candidates2.some(({ carrier: carrier2, layout }) => carrier2.name === "count" && layout === INNER_COUNT_LAYOUT);
  const spiral = used.has(SPIRAL2);
  const overlaid = arrangement === "overlay";
  const kinds = NOISE_KINDS.filter(
    (kind) => (kind.carrier === null || !used.has(kind.carrier)) && (kind.needs === null || used.has(kind.needs)) && !(kind.rotation && (rotates2 || shapeChanges || divided)) && !(kind.name === "type" && (used.has(ROTATION) || shapeChanges || overlaid)) && !(kind.name === "size" && (innerCount || spiral || overlaid)) && !(kind.name === LINE_STYLE_NOISE && lineStyles.length < MIN_NOISE_LINE_STYLES) && // Random ray places would hide where the rays start.
    !(kind.name === COUNT_PLACES_NOISE && arrangement === "bundle" && used.has(RAY_START))
  );
  const shapeless = candidates2.every(({ carrier: carrier2, layout }) => isRayLayer({ carrier: carrier2.name, layout }));
  const shown2 = shapeless ? kinds.filter((kind) => kind.name === COUNT_PLACES_NOISE) : kinds;
  if (shown2.length === 0) return null;
  const countPlaces = shown2.find((kind) => kind.name === COUNT_PLACES_NOISE);
  if (countPlaces !== void 0 && attempt.random.chance(COUNT_PLACES_CHANCE)) return countPlaces.name;
  const others = shown2.filter((kind) => kind !== countPlaces);
  return attempt.random.pick(others.length > 0 ? others : shown2).name;
}
function build(attempt, { seed, pins }, wanted) {
  const { random, level: level2, draw } = attempt;
  const pinned = pins !== void 0 && pins.layers.length > 0;
  const novelty = pinned ? null : wanted;
  const pinnedStrokes = pinned && pins.layers.some(({ candidate }) => isStrokeFigure(candidate.carrier.name, candidate.layout));
  const pinnedCount = pinned ? Math.max(pins.layers.length, pinnedStrokes || isPinnedRayPair(pins) ? 0 : draw.layers) : 0;
  const arrangement = pinned ? pinnedArrangement(pins, pinnedCount) : pickArrangement(attempt, novelty);
  const count2 = pinned ? pinnedCount : layerCount(attempt, arrangement);
  const fixed = pinned ? pins.layers.map((layer) => layer.candidate) : [];
  const chosen = pinned ? drawRemaining(attempt, fixed, arrangement, count2) : drawLayers(attempt, novelty, arrangement, count2);
  if (chosen === void 0) return void 0;
  const drawn = withRays(attempt, arrangement, chosen, fixed.length);
  const alone = drawn.length === 1 && isStrokeFigure(drawn[0].carrier.name, drawn[0].layout);
  const plain = { novelty, arrangement: alone ? "single" : arrangement, candidates: drawn, ends: drawn.map((_candidate, index) => pins?.layers[index]?.end) };
  const spiral = pinned ? void 0 : drawn.find((candidate) => candidate.carrier.name === SPIRAL2);
  const accepted = complete(attempt, { seed, pins }, plain);
  if (accepted === void 0 || spiral === void 0) return accepted;
  const kind = random.pick(endKindsAt(level2));
  for (let tries = 0; tries < END_ATTEMPTS; tries++) {
    const ended = drawSpiralEnds(attempt, plain, kind);
    const blueprint = ended === void 0 ? void 0 : complete(attempt, { seed, pins }, { ...plain, ...ended });
    if (blueprint !== void 0) return blueprint;
  }
  return void 0;
}
function bareRoom(arrangement, candidates2) {
  const layers = candidates2.map(({ carrier: carrier2, layout }) => ({ carrier: carrier2.name, layout }));
  return { arrangement, layers, noise: null, division: null, regions: null, spiralGap: spiralGap([COUNTED_LINE_STYLE]) };
}
function withRays(attempt, arrangement, candidates2, pinned) {
  if (arrangement === "bundle" && candidates2.some((candidate) => candidate.carrier.name === RAY_START)) {
    return candidates2.map((candidate) => candidate.carrier.name === "count" ? { ...candidate, layout: RAY_LAYOUT } : candidate);
  }
  if (arrangement !== "single" && arrangement !== "separate") return candidates2;
  const shapes = baseShapesOf({ layers: bareRoom(arrangement, candidates2).layers, noise: null }).length;
  return candidates2.map((candidate, index) => {
    if (index < pinned || candidate.carrier.name !== "count" || candidate.layout !== COUNT_LAYOUT) return candidate;
    const onRays = { ...candidate, layout: RAY_LAYOUT };
    const fits2 = raysFit(bareRoom(arrangement, candidates2.map((other) => other === candidate ? onRays : other)), index);
    return fits2 && attempt.random.int(shapes + 1) === 0 ? onRays : candidate;
  });
}
function withRayRotation(attempt, arrangement, layers) {
  const slots = figureSlots(arrangement, layers);
  const mateOf = (index, carrier2) => layers.find((layer, other) => slots[other] === slots[index] && layer.carrier === carrier2);
  return layers.map((layer, index) => {
    if (layer.carrier === RAY_START) return mateOf(index, "count") === void 0 ? { ...layer, rays: 1 + attempt.random.int(RAY_COUNT - 1) } : layer;
    const rotation = mateOf(index, RAY_START);
    return layer.carrier === "count" && rotation !== void 0 ? { ...layer, placement: rotation.placement, rotatingRays: true } : layer;
  });
}
function raysHaveRoom(room, pins) {
  const short = room.layers.find((layer, index) => isRayLayer(layer) && !raysFit(room, index));
  if (short === void 0) return true;
  const pinned = pins?.layers.some(({ candidate }) => candidate.layout === RAY_LAYOUT && candidate.rule.key === short.rule) ?? false;
  if (pinned) throw new DrawError(`--layer "${short.rule}@${short.carrier}:${RAY_LAYOUT}": ${room.layers.length} layers leave the rays too short to count`);
  return false;
}
function drawSpiralEnds(attempt, { novelty, candidates: candidates2 }, kind) {
  const { random, level: level2, draw, avoid, poolOf } = attempt;
  const others = candidates2.filter((candidate) => candidate.carrier.name !== SPIRAL2);
  const open = (pool) => pool.filter((candidate) => candidate.carrier.name === SPIRAL2 && !avoid.types?.has(candidate.rule.type) && fitsDirection(draw, novelty, others, candidate));
  const isNovelty = novelty?.kind === "rule" && candidates2[0]?.carrier.name === SPIRAL2;
  const request = { level: level2, drawn: candidates2, pool: open(candidatesAt(level2, draw.lineStyles)), noveltyPool: isNovelty ? open(poolOf(novelty.name)) : null };
  return drawEnds(random, request, kind);
}
function complete(attempt, { seed, pins }, { novelty, arrangement, candidates: drawn, ends }) {
  const { random, level: level2, draw } = attempt;
  const pinned = pins !== void 0 && pins.layers.length > 0;
  const rules = drawn.map((candidate) => candidate.rule);
  const question = pins?.question ?? drawQuestion(attempt, rules, pinned, pins?.hidden);
  if (question === void 0) return void 0;
  const hidden = pins?.hidden !== void 0 ? pins.hidden : arrangement === "strokeOverlay" ? null : drawHidden(attempt, rules, question);
  if (pins?.hidden === void 0 && hidden !== null && sharesLine(hidden, question) && drawn.some((candidate) => isCostly(attempt, candidate))) return void 0;
  const filled = drawn.map(layerOf).map((layer, index) => withEnd(layer, ends[index])).map((layer) => withPlacement(attempt, layer, pins?.fillOrder));
  const placed = withRayRotation(attempt, arrangement, filled);
  if (isRayFillOrder(pins?.fillOrder) && !placed.some(isRayLayer)) throw new DrawError(`--fill-order ${pins.fillOrder}: a ray fill order needs a layer on rays`);
  const division = placed.some((layer) => layer.carrier === "sides") ? drawDivision(attempt, arrangement, pins) : null;
  if (division === void 0) return void 0;
  const ruledStyles = spiralStylesOfRule(attempt.draw.lineStyles, { arrangement, layers: placed });
  if (ruledStyles !== null && ruledStyles.length < (carrierNamed("lineStyle")?.minLineStyles ?? 0)) return void 0;
  const spiralGapOfPuzzle = spiralGap(ruledStyles ?? [pins?.lineStyle ?? COUNTED_LINE_STYLE]);
  const regions = drawRegions(attempt, { arrangement, layers: placed, noise: null, division, regions: null, spiralGap: spiralGapOfPuzzle }, pins?.regions);
  if (regions === void 0) return void 0;
  const quiet = { arrangement, layers: placed, noise: null, division, regions, spiralGap: spiralGapOfPuzzle };
  if (!raysHaveRoom(quiet, pins)) return void 0;
  const noiseStyles = fittingLineStyles(attempt, { ...quiet, layers: withCountDots(attempt, quiet) });
  const strokes = drawn.some((candidate) => isStrokeFigure(candidate.carrier.name, candidate.layout));
  const noise2 = strokes ? null : drawNoiseIfAny(attempt, arrangement, drawn, hidden !== null, noiseStyles);
  const dotted = withCountDots(attempt, { ...quiet, noise: noise2 });
  if (!dotsCarryOnlyCount(arrangement, dotted, noise2) || !spiralKeepsFullSize(arrangement, dotted)) return void 0;
  const graded = withBaseGrades(attempt, { ...quiet, layers: dotted, noise: noise2 });
  if (graded === void 0) return void 0;
  const stroked = withSpiralStrokes(attempt, { ...quiet, layers: graded, noise: noise2 });
  if (stroked === void 0) return void 0;
  const divided = withSectorDivision(attempt, { ...quiet, layers: stroked, noise: noise2 }, pins);
  if (divided === void 0) return void 0;
  const { layers, shape, outerShape } = divided;
  const fitting = noise2 === LINE_STYLE_NOISE ? noiseStyles : fittingLineStyles(attempt, { ...quiet, layers, noise: noise2 });
  return {
    seed,
    level: level2,
    novelty,
    arrangement,
    layers,
    question,
    fieldClass: fieldClass(question),
    hidden,
    noise: noise2,
    lineStyles: draw.lineStyles,
    lineStyle: strokes ? SOLID3 : pins?.lineStyle ?? (noise2 === LINE_STYLE_NOISE ? SOLID3 : random.pick(fitting)),
    fittingLineStyles: fitting,
    spiralGap: spiralGapOfPuzzle,
    shape,
    outerShape,
    regions,
    division,
    placesShownBy: rules.some((rule) => needsVisiblePlaces(rule.id)) ? pins?.separation ?? random.pick(PLACE_DISPLAYS) : null
  };
}
function drawRemaining(attempt, fixed, arrangement, count2) {
  const chosen = [...fixed];
  const earlier = earlierGroupsOf(attempt);
  if (chosen.length < count2 && earlier.length === 0) {
    throw new DrawError(`--layer: level ${attempt.level} draws ${count2} layers, but no rule is left to add to the pinned ones`);
  }
  while (chosen.length < count2) {
    const next = drawLayer(attempt, attempt.random.pick(earlier), arrangement, null, chosen);
    if (next === void 0) return void 0;
    chosen.push(next);
  }
  return chosen;
}
function isPinnedRayPair({ layers }) {
  const carriers = layers.map(({ candidate }) => candidate.carrier.name).sort();
  return carriers.join() === ["count", RAY_START].join() && layers.every(({ candidate }) => candidate.layout === RAY_LAYOUT);
}
function pinnedArrangement(pins, count2) {
  if (isPinnedRayPair(pins)) return "bundle";
  if (pins.layers.length > 1 && pins.layers.every(({ candidate }) => isStrokeFigure(candidate.carrier.name, candidate.layout))) return "strokeOverlay";
  const layers = pins.layers.map(({ candidate, end }) => ({ carrier: candidate.carrier.name, end: candidate.carrier.name === SPIRAL2 ? end ?? "inner" : null }));
  return figureCount("separate", layers) + count2 - layers.length > 1 ? "separate" : "single";
}
function sharesLine(a, b) {
  return a.row === b.row || a.column === b.column;
}
function isCostly(attempt, candidate) {
  const kind = candidate.carrier.kindOf({ lineStyles: attempt.draw.lineStyles, layout: candidate.layout, withEmpty: candidate.withEmpty });
  return domainOf(kind).length > MAX_VALUES_ON_SHARED_LINE;
}
function drawHidden(attempt, rules, question) {
  const { random, draw } = attempt;
  if (draw.hidden === "never" || draw.hidden === "maybe" && !random.chance(OPTIONAL_FEATURE_CHANCE)) return null;
  const positions = hiddenPositions(rules, question, draw.hiddenPlacement);
  return positions.length === 0 ? null : random.pick(positions);
}
function drawNoiseIfAny(attempt, arrangement, candidates2, hasHidden2, lineStyles) {
  const { draw, random } = attempt;
  if (!draw.noise || draw.noiseExcludesHidden && hasHidden2 || !random.chance(OPTIONAL_FEATURE_CHANCE)) return null;
  return drawNoise(attempt, arrangement, candidates2, lineStyles);
}
var DIAGONAL_DIVISIONS = ["diagonal", "antiDiagonal"];
var WHOLE_FIELD_ARRANGEMENTS = ["single", "overlay"];
function drawDivision(attempt, arrangement, pins) {
  const wholeField = WHOLE_FIELD_ARRANGEMENTS.includes(arrangement);
  const pinned = pins?.division;
  if (pinned !== void 0 && !wholeField && DIAGONAL_DIVISIONS.includes(pinned)) {
    if (pins !== void 0 && pins.layers.length > 0) throw new DrawError(`--division ${pinned}: a diagonal division needs the whole field, but side as sign shares it with other layers`);
    return void 0;
  }
  return pinned ?? attempt.random.pick(wholeField ? DIVISIONS : DIVISIONS.filter((division) => !DIAGONAL_DIVISIONS.includes(division)));
}
function drawBlueprint(request, random) {
  const { level: level2, seed, pins, avoid = {}, seedNoveltyAttempts = SEED_NOVELTY_ATTEMPTS } = request;
  if (pins !== void 0) checkPins(pins, level2);
  const draw = levelDraw(level2);
  const attempt = { random, level: level2, draw, poolOf: (group) => candidatesInGroup(level2, draw.lineStyles, group), avoid, geometry: new GeometryMemo() };
  const novelties = noveltiesAt(level2, (group) => hasCandidate(attempt, group));
  const seeded = novelties.length === 0 ? null : randomFrom(noveltySeedOf(seed)).pick(novelties);
  for (let tries = 0; tries < MAX_ATTEMPTS; tries++) {
    const wanted = novelties.length === 0 ? null : tries < seedNoveltyAttempts ? seeded : random.pick(novelties);
    const blueprint = build(attempt, { seed, pins }, wanted);
    if (blueprint !== void 0) return blueprint;
  }
  throw new DrawError(`No blueprint for level ${level2} after ${MAX_ATTEMPTS} attempts${pins === void 0 ? "" : "; check the pins against each other"}`);
}

// src/generator/generate.ts
var OPTION_ATTEMPTS = 20;
var VALUE_ATTEMPTS = 10;
var BLUEPRINT_ATTEMPTS = 40;
var SEED_NOVELTY_BLUEPRINTS = 20;
var SAME_FAILURE_LIMIT = 5;
var VALUE_ATTEMPTS_AFTER_BLUEPRINT_FAILURE = 3;
var TIME_LIMIT_MS = 1e4;
var MARGIN2 = 1;
var ENDINGS = ["attempts", "work", "cutoff"];
var GenerateFailure = class extends Error {
  endedBy;
  workUsed;
  assignments;
  seed;
  blueprint;
  stageFailures;
  checkFailures;
  /** The top of `failureCounts`, as the report has always read. */
  mostFrequentFailure;
  constructor(message, run5, failures) {
    super(message);
    this.name = "GenerateFailure";
    this.endedBy = run5.endedBy;
    this.workUsed = run5.workUsed;
    this.assignments = run5.assignments;
    this.seed = run5.seed;
    this.blueprint = run5.blueprint;
    this.stageFailures = failures.stages;
    this.checkFailures = failures.checks;
    this.mostFrequentFailure = mostFrequent(this.failureCounts());
  }
  /** Stages and checks together: a stage and a check of the same name add up. */
  failureCounts() {
    const counts = new Map(this.stageFailures);
    for (const [check, times] of this.checkFailures) counts.set(check, (counts.get(check) ?? 0) + times);
    return counts;
  }
};
function mostFrequent(counts) {
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
function count(tally, key) {
  tally.set(key, (tally.get(key) ?? 0) + 1);
}
function tryDrawOptions(random, draft, stageFailures) {
  try {
    return drawOptions(random, draft);
  } catch (error) {
    if (!(error instanceof SearchTooLargeError)) throw error;
    count(stageFailures, "search");
    return void 0;
  }
}
var ENDING_TEXT = {
  attempts: "every attempt failed",
  work: "work budget used up",
  cutoff: "time limit reached"
};
function generate(request) {
  const { level: level2, seed } = request;
  const drawing = {
    request,
    random: randomFrom(seed),
    sceneRandom: randomFrom(sceneSeedOf(seed)),
    meter: meterFor({ budget: request.workBudget ?? WORK_BUDGET, timeLimitMs: request.timeLimitMs ?? TIME_LIMIT_MS }),
    failures: { stages: /* @__PURE__ */ new Map(), checks: /* @__PURE__ */ new Map() },
    last: null
  };
  const ended = (endedBy) => new GenerateFailure(`No puzzle for level ${level2}: ${ENDING_TEXT[endedBy]}`, { endedBy, workUsed: drawing.meter.used, assignments: { ...drawing.meter.assignments }, seed, blueprint: drawing.last }, drawing.failures);
  try {
    const generated = drawUntilVerified(drawing);
    if (generated === void 0) throw ended("attempts");
    return generated;
  } catch (error) {
    if (error instanceof WorkBudgetExceeded) throw ended("work");
    if (error instanceof CutoffReached) throw ended("cutoff");
    throw error;
  }
}
function drawUntilVerified(drawing) {
  const { request, random, sceneRandom, meter, failures } = drawing;
  const { level: level2, seed, pins, avoid, history: history2 = null } = request;
  for (let b = 0; b < BLUEPRINT_ATTEMPTS; b++) {
    const blueprint = drawBlueprint({ level: level2, seed, ...b < SEED_NOVELTY_BLUEPRINTS ? {} : { seedNoveltyAttempts: 0 }, ...definedOnly({ pins, avoid }) }, random);
    drawing.last = blueprint;
    let independentFailures = 0;
    for (let v = 0; v < VALUE_ATTEMPTS && independentFailures < VALUE_ATTEMPTS_AFTER_BLUEPRINT_FAILURE; v++) {
      const features = drawFeatures(random, blueprint);
      if (features === void 0) {
        count(failures.stages, "values");
        continue;
      }
      const draft = createContext(withSolutionOnly(blueprint, features, history2), MARGIN2, meter);
      const matrixBlocker = runMatrixChecks(draft).find(isBlocking);
      if (matrixBlocker !== void 0) {
        count(failures.checks, matrixBlocker.check);
        independentFailures++;
        continue;
      }
      const repeats = /* @__PURE__ */ new Map();
      for (let o = 0; o < OPTION_ATTEMPTS; o++) {
        const drawn = tryDrawOptions(random, draft, failures.stages);
        if (drawn === void 0) {
          count(failures.stages, "options");
          break;
        }
        const options2 = draft.withOptions(drawn.options, drawn.answer);
        const puzzle = options2.puzzle;
        const { scene, solvedFields, figures } = drawSolvedScene(sceneRandom, blueprint, puzzle);
        const drawnContext = options2.withScene(scene);
        const blocker = firstBlockingFindings(drawnContext).find(isBlocking);
        if (blocker === void 0) {
          const findings = runChecksIn(drawnContext);
          return { blueprint, puzzle: withTurnedShapes(puzzle, scene), scene, solvedFields, figures, findings, workUsed: meter.used, assignments: { ...meter.assignments } };
        }
        count(failures.checks, blocker.check);
        count(repeats, blocker.check);
        if ([...repeats.values()].some((times) => times >= SAME_FAILURE_LIMIT)) break;
      }
    }
  }
  return void 0;
}

// src/generator/solution.ts
var SOLUTION_BLOCK_VERSION = 1;
function lineScopeOf(rule) {
  const scope = rule?.id.scope;
  return scope === "matrix" ? void 0 : scope;
}
function holdsOnLine(rule, layer, line2) {
  return rule.form === "matrix" || rule.holds(...lineValues(layer.values, line2));
}
function lineOfQuestion(context, layer) {
  const scope = lineScopeOf(context.intendedRule(layer)) ?? "row";
  return linesOf(scope).find((line2) => isOnLine(line2, context.puzzle.question)) ?? linesOf("row")[0] ?? [];
}
function sectorsOf(spec) {
  const setup = spec?.sectorFill;
  return setup === null || setup === void 0 ? null : { pieces: setup.pieces, direction: setup.direction };
}
function layerFacts(context, { blueprint, figures }, layer, index) {
  const spec = blueprint.layers[index];
  const figure = figures[index];
  if (figure === void 0) throw new RangeError(`Layer ${layer.name} has no figure`);
  const line2 = lineOfQuestion(context, layer);
  const values = line2.map((position) => shown(layer, samePosition(position, context.puzzle.question) ? context.solutionValue(layer) : valueOfAt(layer, position)));
  return {
    feature: layer.name,
    rule: spec?.rule ?? "",
    type: spec?.type ?? "",
    direction: spec?.direction ?? "",
    carrier: spec?.carrier ?? "",
    figure,
    layout: spec?.layout ?? null,
    ...definedOnly({ end: spec?.end ?? void 0 }),
    sectors: sectorsOf(spec),
    solutionLine: values,
    ...blueprint.arrangement === "strokeOverlay" ? { matrix: layer.values } : {}
  };
}
var shown = (layer, value) => formatValue(layer.kind, playerValueOf(layer, value));
function valueOfAt(layer, position) {
  return layer.values[position.row]?.[position.column] ?? Number.NaN;
}
function hiddenFacts(context, position) {
  const content = {};
  const visibleLines = {};
  for (const layer of context.layers) {
    content[layer.name] = shown(layer, valueOfAt(layer, position));
    const rule = context.intendedRule(layer);
    const scope = lineScopeOf(rule);
    visibleLines[layer.name] = rule === void 0 || scope === void 0 ? [] : linesOf(scope).flatMap(
      (line2, index) => isOnLine(line2, position) || isOnLine(line2, context.puzzle.question) || !holdsOnLine(rule, layer, line2) ? [] : [{ scope, number: index + 1 }]
    );
  }
  return { position, content, visibleLines };
}
function optionFacts(context, puzzle) {
  return puzzle.options.map((option, index) => {
    const correct = [];
    const missed = [];
    for (const layer of context.layers) {
      const value = optionValue(option, layer.name);
      if (value === context.solutionValue(layer)) correct.push(layer.name);
      else missed.push({ layer: layer.name, value: shown(layer, value) });
    }
    return { letter: optionLetter(index), correct, missed };
  });
}
function divisionOf(blueprint) {
  return blueprint.layers.some((layer) => layer.carrier === "sides") ? blueprint.division ?? NO_DIVISION : null;
}
function solutionBlock(generated) {
  const { puzzle, blueprint } = generated;
  const context = createContext(puzzle, 1);
  const hidden = puzzle.hidden[0];
  return {
    version: SOLUTION_BLOCK_VERSION,
    arrangement: blueprint.arrangement,
    regions: blueprint.arrangement === "separate" ? blueprint.regions ?? DEFAULT_DIRECTION : null,
    division: divisionOf(blueprint),
    ...blueprint.arrangement === "strokeOverlay" ? { question: puzzle.question } : {},
    layers: context.layers.map((layer, index) => layerFacts(context, generated, layer, index)),
    noise: blueprint.noise,
    hidden: hidden === void 0 ? null : hiddenFacts(context, hidden),
    options: optionFacts(context, puzzle),
    difficulty: puzzleDifficulty(puzzle)
  };
}

// src/render/renderPuzzle.ts
import { createHash } from "node:crypto";

// src/render/halo.ts
var REGION_MARGIN = "-50%";
var REGION_SIZE = "200%";
function haloFilter(id) {
  return element("filter", { id, x: REGION_MARGIN, y: REGION_MARGIN, width: REGION_SIZE, height: REGION_SIZE }, [
    element("feMorphology", { in: "SourceAlpha", operator: "dilate", radius: HALO_WIDTH, result: "grown" }),
    element("feFlood", { "flood-color": WHITE }),
    element("feComposite", { in2: "grown", operator: "in" }),
    element("feMerge", {}, [element("feMergeNode"), element("feMergeNode", { in: "SourceGraphic" })])
  ]);
}
function withHalo(node, haloId) {
  return { ...node, attributes: { ...node.attributes, filter: `url(#${haloId})` } };
}

// src/render/sectors.ts
var TOP2 = -Math.PI / 2;
var DEGREES = 180;
var POLYGON_CORNERS = { min: 3, max: 8 };
var PIECE_REACH = 2;
var pointData = ([x, y]) => `${formatNumber(x)},${formatNumber(y)}`;
function checkFill({ sectors, sectorStart, pieces, direction }) {
  if (!isSectorDirection(direction)) throw new Error(`A sector fill runs ${SECTOR_DIRECTIONS.join(" or ")}, not ${String(direction)}`);
  if (!(Number.isInteger(pieces) && pieces >= SECTOR_PIECES.min && pieces <= SECTOR_PIECES.max)) {
    throw new Error(`A shape is divided into ${SECTOR_PIECES.min} to ${SECTOR_PIECES.max} pieces, not ${String(pieces)}`);
  }
  if (!(Number.isInteger(sectors) && sectors >= 0 && sectors <= pieces)) {
    throw new Error(`A sector fill fills 0 to ${pieces} pieces, not ${String(sectors)}`);
  }
  if (!(Number.isInteger(sectorStart) && sectorStart >= 0 && sectorStart < pieces)) {
    throw new Error(`Sector start is a piece from 0 to ${pieces - 1}, not ${String(sectorStart)}`);
  }
}
function isFilled(piece, { sectors, sectorStart, pieces, direction }) {
  const ahead = direction === "clockwise" ? piece - sectorStart : sectorStart - piece;
  return (ahead + pieces) % pieces < sectors;
}
function boundaryTurns(type, pieces) {
  const corners = cornersOf(type);
  if (corners === TRIANGLE_CORNERS && pieces === 2 * corners) return closed(cornerTurns(corners)).flatMap(withMiddle).slice(0, pieces + 1);
  if (corners >= POLYGON_CORNERS.min && corners <= POLYGON_CORNERS.max && corners === pieces) return closed(cornerTurns(corners));
  return Array.from({ length: pieces + 1 }, (_, index) => 2 * Math.PI * index / pieces);
}
function closed(turns) {
  return [...turns, (turns[0] ?? 0) + 2 * Math.PI];
}
function withMiddle(turn, index, turns) {
  const next = turns[index + 1];
  return next === void 0 ? [turn] : [turn, (turn + next) / 2];
}
function sectorFillOf(shape, fill, clipId) {
  checkFill(fill);
  const { pieces: count2 } = fill;
  const { center } = shape;
  const reach = shape.radius * PIECE_REACH;
  const turns = boundaryTurns(shape.type, count2);
  const top = TOP2 + (shape.rotation ?? 0) * Math.PI / DEGREES;
  const pointAt = (turn) => [center[0] + reach * Math.cos(top + turn), center[1] + reach * Math.sin(top + turn)];
  const turnAt = (index) => turns[index] ?? 0;
  const boundary = (index) => pointAt(turnAt(index));
  const indexes = Array.from({ length: count2 }, (_, index) => index);
  const pieces = indexes.map((index) => element("path", {
    // Through the middle of its angle too: the two ends of a half lie on one line with the center.
    d: `M${[center, boundary(index), pointAt((turnAt(index) + turnAt(index + 1)) / 2), boundary(index + 1)].map(pointData).join("L")}Z`,
    fill: isFilled(index, fill) ? LINE_COLOR : WHITE
  }));
  const betweenFilled = (index) => isFilled(index, fill) && isFilled((index + count2 - 1) % count2, fill);
  const linesIn = (color, lines) => lines.length === 0 ? [] : [element("path", {
    d: lines.map((index) => `M${pointData(center)}L${pointData(boundary(index))}`).join(""),
    stroke: color
  })];
  const dividingLines = element("g", { fill: "none", "stroke-width": STROKE_WIDTH.thin }, [
    ...linesIn(LINE_COLOR, indexes.filter((index) => !betweenFilled(index))),
    ...linesIn(WHITE, indexes.filter(betweenFilled))
  ]);
  const outline2 = outlineOf(shape);
  const clip = element("clipPath", { id: clipId }, [
    element("path", { d: String(outline2.attributes["d"]), transform: String(outline2.attributes["transform"]) })
  ]);
  const clipped = element("g", { "clip-path": `url(#${clipId})` }, [element("g", {}, pieces), dividingLines]);
  return element("g", {}, [clip, clipped, { ...outline2, attributes: { ...outline2.attributes, fill: "none" } }]);
}

// src/render/separations.ts
var DIVIDING_LINE_WIDTH = STROKE_WIDTH.medium;
var GUIDE_LINE_WIDTH = STROKE_WIDTH.thin;
var FAINT_DOT_RADIUS = 1.5;
var pointData2 = ([x, y]) => `${formatNumber(x)},${formatNumber(y)}`;
function separationOf(separation) {
  switch (separation.kind) {
    case "line": {
      const { from: [x1, y1], to: [x2, y2] } = separation;
      return element("line", { x1, y1, x2, y2, stroke: GUIDE_COLOR, "stroke-width": DIVIDING_LINE_WIDTH });
    }
    case "guideLines":
      return element("path", {
        d: separation.lines.map(([from, to]) => `M${pointData2(from)}L${pointData2(to)}`).join(""),
        fill: "none",
        stroke: GUIDE_COLOR,
        "stroke-width": GUIDE_LINE_WIDTH
      });
    case "faintDots":
      return element("g", { fill: GUIDE_COLOR }, separation.centers.map(([cx, cy]) => element("circle", { cx, cy, r: FAINT_DOT_RADIUS })));
  }
}

// src/render/field.ts
function drawField(elements, separations, [x, y], context) {
  return element("g", { transform: `translate(${x} ${y})` }, [
    ...separations.map(separationOf),
    groupOf(elements.map((drawn, index) => {
      const node = elementOf(drawn, `${context.idPrefix}${index}`, context);
      return drawn.halo === true ? withHalo(node, context.haloId) : node;
    }))
  ]);
}
function strokeOf(drawn) {
  const [[x1, y1], [x2, y2]] = drawn.ends ?? [drawn.center, drawn.center];
  const width = STROKE_WIDTH[drawn.strokeWidth];
  return element("line", { x1, y1, x2, y2, stroke: LINE_COLOR, "stroke-width": width, "stroke-linecap": "round" });
}
function elementOf(drawn, id, context) {
  if (drawn.type === STROKE) return strokeOf(drawn);
  const fill = fillOf(drawn.fill);
  if (drawn.type === DOT) {
    const [cx, cy] = drawn.center;
    return element("circle", { cx, cy, r: drawn.radius, fill });
  }
  const shape = {
    type: shapeTypeOf(drawn.type),
    center: [drawn.center[0], drawn.center[1]],
    radius: drawn.radius,
    fill,
    lineStyle: drawn.lineStyle,
    strokeWidth: drawn.strokeWidth,
    rotation: drawn.rotation
  };
  if (drawn.strokes !== void 0) {
    const { type, fill: _unfilled, ...spiral } = shape;
    return spiralOf({ ...spiral, corners: cornersOf(type), strokes: drawn.strokes, outerStroke: drawn.outerStroke ?? 1, gap: context.spiralGap });
  }
  if (drawn.sectors !== void 0) {
    const fill2 = { sectors: drawn.sectors, sectorStart: drawn.sectorStart ?? 0, pieces: drawn.sectorPieces ?? EIGHTHS, direction: drawn.sectorDirection ?? CLOCKWISE2 };
    return sectorFillOf(shape, fill2, id);
  }
  return outlineOf(shape);
}
function shapeTypeOf(type) {
  if (!SHAPES.includes(type)) throw new Error(`Unknown shape ${type}`);
  return type;
}
function fillOf(name) {
  const color = FILL_COLORS[name];
  if (color === void 0) throw new Error(`Unknown fill ${name}`);
  return color;
}
var FIELD_SIZE = 100;
var FRAME_WIDTH = 2.5;
var EIGHTHS = 8;
var CLOCKWISE2 = "clockwise";
function frame() {
  const inset = FRAME_WIDTH / 2;
  const side2 = FIELD_SIZE - FRAME_WIDTH;
  return element("rect", { x: inset, y: inset, width: side2, height: side2, fill: "none", stroke: GUIDE_COLOR, "stroke-width": FRAME_WIDTH });
}
function needsHalo(pictures2) {
  return pictures2.some((picture) => (picture ?? []).some((drawn) => drawn.halo === true));
}

// src/render/matrix.ts
var FIELDS_ACROSS = 3;
var MIDDLE2 = FIELD_SIZE / 2;
var QUESTION_HOOK = "M-9,-9A9,9 0 1 1 6.4,-2.6L0,3V7";
var QUESTION_DOT = [0, 15];
var QUESTION_STROKE = 5;
var QUESTION_DOT_RADIUS = 3.5;
var HATCHING_SPACING = 8;
var HATCHING_ANGLE = 45;
var HATCHING_WIDTH = 1;
function drawMatrix(scene, question, matrixContext) {
  const hatchingId = `${matrixContext.idPrefix}hatching`;
  const haloId = `${matrixContext.idPrefix}halo`;
  const context = { ...matrixContext, haloId };
  let hidden = false;
  const fields = scene.fields.flatMap((row, rowIndex) => row.map((picture, column) => {
    const index = rowIndex * FIELDS_ACROSS + column;
    const corner = [column * FIELD_SIZE, rowIndex * FIELD_SIZE];
    const translate = `translate(${corner[0]} ${corner[1]})`;
    if (picture !== null) {
      const drawn = drawField(picture, scene.separations, corner, { ...context, idPrefix: `${context.idPrefix}${index}-` });
      return { ...drawn, children: [...drawn.children, frame()] };
    }
    if (rowIndex === question.row && column === question.column) return element("g", { transform: translate }, [questionMark(), frame()]);
    hidden = true;
    return element("g", { transform: translate }, [
      element("rect", { x: 0, y: 0, width: FIELD_SIZE, height: FIELD_SIZE, fill: `url(#${hatchingId})` }),
      frame()
    ]);
  }));
  const size = FIELDS_ACROSS * FIELD_SIZE;
  const defs = [...needsHalo(scene.fields.flat()) ? [haloFilter(haloId)] : [], ...hidden ? [hatching(hatchingId)] : []];
  return svgRoot(size, size, [...defs.length > 0 ? [element("defs", {}, defs)] : [], ...fields]);
}
function questionMark() {
  const [cx, cy] = QUESTION_DOT;
  return element("g", { "data-question": "", transform: `translate(${MIDDLE2} ${MIDDLE2})`, fill: LINE_COLOR }, [
    element("path", { d: QUESTION_HOOK, fill: "none", stroke: LINE_COLOR, "stroke-width": QUESTION_STROKE, "stroke-linecap": "round", "stroke-linejoin": "round" }),
    element("circle", { cx, cy, r: QUESTION_DOT_RADIUS })
  ]);
}
function hatching(id) {
  return element("pattern", {
    id,
    patternUnits: "userSpaceOnUse",
    width: HATCHING_SPACING,
    height: HATCHING_SPACING,
    patternTransform: `rotate(${HATCHING_ANGLE})`
  }, [element("line", { x1: 0, y1: 0, x2: 0, y2: HATCHING_SPACING, stroke: GUIDE_COLOR, "stroke-width": HATCHING_WIDTH })]);
}

// src/render/renderPuzzle.ts
var MATRIX_ID_PREFIX = "m-";
var FIRST_LETTER = "A".charCodeAt(0);
var PUZZLE_ID_DIGITS = 8;
function puzzleIdPrefix(scene, question) {
  const hash = createHash("sha256").update(JSON.stringify({ scene, question })).digest("hex");
  return `p${hash.slice(0, PUZZLE_ID_DIGITS)}-`;
}
function spiralGapOfScene(scene) {
  return spiralGapOf([...scene.fields.flat(), ...scene.options].flatMap((picture) => picture ?? []));
}
function renderPuzzle({ scene, question }) {
  const spiralGap2 = spiralGapOfScene(scene);
  const puzzle = puzzleIdPrefix(scene, question);
  return {
    matrix: serialize(drawMatrix(scene, question, { idPrefix: `${puzzle}${MATRIX_ID_PREFIX}`, spiralGap: spiralGap2 })),
    options: scene.options.map((picture, index) => {
      const letter = String.fromCharCode(FIRST_LETTER + index);
      const idPrefix = `${puzzle}${letter.toLowerCase()}-`;
      const haloId = `${idPrefix}halo`;
      const field = drawField(picture, scene.separations, [0, 0], { idPrefix, spiralGap: spiralGap2, haloId });
      const defs = needsHalo([picture]) ? [element("defs", {}, [haloFilter(haloId)])] : [];
      return { letter, svg: serialize(svgRoot(FIELD_SIZE, FIELD_SIZE, [...defs, { ...field, children: [...field.children, frame()] }])) };
    })
  };
}

// src/render/solvedMatrix.ts
var SOLVED_ID_PREFIX = "s-";
var SOLUTION_FRAME_WIDTH = 5;
var HATCHING_BAND_WIDTH = 8;
function renderSolvedMatrix({ scene, question }, solvedFields) {
  const idPrefix = `${puzzleIdPrefix(scene, question)}${SOLVED_ID_PREFIX}`;
  const hatchingId = `${idPrefix}hatching`;
  const matrix = drawMatrix({ ...scene, fields: solvedFields }, question, { idPrefix, spiralGap: spiralGapOfScene(scene) });
  const hidden = hiddenPositions2(scene, question);
  let fieldIndex = 0;
  const children = matrix.children.map((child) => {
    if (child.tag !== "g") return child;
    const position = ALL_POSITIONS[fieldIndex];
    fieldIndex += 1;
    if (position === void 0) return child;
    if (isAt(position, question)) return withMarking(child, solutionFrame());
    if (hidden.some((other) => samePosition(other, position))) return withMarking(child, hatchingBand(hatchingId));
    return child;
  });
  const defs = hidden.length > 0 ? [element("defs", {}, [hatching(hatchingId)])] : [];
  return serialize({ ...matrix, children: [...defs, ...children] });
}
function hiddenPositions2(scene, question) {
  return ALL_POSITIONS.filter((position) => scene.fields[position.row]?.[position.column] === null && !isAt(position, question));
}
function isAt(position, other) {
  return position.row === other.row && position.column === other.column;
}
function withMarking(field, marking) {
  return { ...field, children: [...field.children, marking] };
}
function solutionFrame() {
  return insetRect(SOLUTION_FRAME_WIDTH, { stroke: SOLUTION_COLOR, "data-solution": "" });
}
function hatchingBand(hatchingId) {
  return insetRect(HATCHING_BAND_WIDTH, { stroke: `url(#${hatchingId})`, "data-hidden": "" });
}
function insetRect(width, attributes) {
  const inset = width / 2;
  return element("rect", { x: inset, y: inset, width: FIELD_SIZE - width, height: FIELD_SIZE - width, fill: "none", "stroke-width": width, ...attributes });
}

// src/pool/poolRecord.ts
function poolRecordOf(generated, generatorVersion) {
  const { blueprint, puzzle, scene, solvedFields } = generated;
  const solution = solutionBlock(generated);
  const rendered = renderPuzzle({ scene, question: puzzle.question });
  return {
    level: blueprint.level,
    seed: blueprint.seed,
    generatorVersion,
    format: DEFINITION_FORMAT,
    scene,
    question: puzzle.question,
    novelty: blueprint.novelty,
    difficulty: solution.difficulty.total,
    fieldClass: blueprint.fieldClass,
    hasHiddenField: blueprint.hidden !== null,
    hasNoise: blueprint.noise !== null,
    matrixSvg: rendered.matrix,
    optionSvgs: rendered.options,
    answer: puzzle.answer,
    blueprint,
    solution,
    solvedMatrixSvg: renderSolvedMatrix({ scene, question: puzzle.question }, solvedFields)
  };
}

// src/pool/exportPool.ts
var MAX_FAILED_SEEDS = 50;
function noFailures() {
  return Object.fromEntries(ENDINGS.map((ending) => [ending, 0]));
}
function exportLevel(level2, request, dependencies) {
  const start = dependencies.now();
  const records = [];
  const failures = noFailures();
  let failed = 0;
  let seed = request.firstSeed;
  while (records.length < request.count && failed < MAX_FAILED_SEEDS) {
    try {
      records.push(poolRecordOf(dependencies.generate({ level: level2, seed }), request.version));
    } catch (error) {
      if (!(error instanceof GenerateFailure)) throw error;
      failures[error.endedBy]++;
      failed++;
    }
    seed++;
  }
  const report3 = {
    level: level2,
    records: records.length,
    seedsTried: seed - request.firstSeed,
    failures,
    complete: records.length === request.count,
    milliseconds: dependencies.now() - start
  };
  return { records, reports: [report3] };
}
function exportPool(request, dependencies) {
  const levels = [...new Set(request.levels)].sort((a, b) => a - b);
  const results = levels.map((level2) => exportLevel(level2, request, dependencies));
  return { records: results.flatMap(({ records }) => records), reports: results.flatMap(({ reports }) => reports) };
}

// src/exportCommand.ts
var USAGE = [
  "Usage: node gauntlet.mjs export --levels <N>|<from>-<to> --count <N> [--first-seed <S>] [--out <file>]",
  "  writes one pool record per verified puzzle as a JSON line; default file: pool/export-<version>.jsonl"
].join("\n");
var USAGE_ERROR = 1;
var COMPLETE = 0;
var STOPPED_SHORT = 2;
var VERSION_DIGITS_IN_NAME = 12;
var MS_PER_SECOND = 1e3;
var OPTION_NAMES = ["--levels", "--count", "--first-seed", "--out"];
function isOptionName(name) {
  return OPTION_NAMES.includes(name);
}
function valuesOf2(argv) {
  const values = /* @__PURE__ */ new Map();
  for (let index = 0; index < argv.length; index += 2) {
    const [name, value] = [argv[index] ?? "", argv[index + 1]];
    if (!isOptionName(name) || value === void 0) throw new Error(`unknown or incomplete option ${name}`);
    values.set(name, value);
  }
  return values;
}
function wholeNumber(text, name, minimum) {
  const value = Number(text);
  if (text === void 0 || !/^\d+$/.test(text) || value < minimum) throw new Error(`${name} must be a whole number of at least ${minimum}`);
  return value;
}
function level(text) {
  const value = Number(text);
  if (!/^\d+$/.test(text) || !isLevel(value)) throw new Error(`not a level: ${text}`);
  return value;
}
function levelsOf(text) {
  if (text === void 0) throw new Error("--levels is required");
  const bounds2 = text.split("-");
  if (bounds2.length > 2) throw new Error(`not a range of levels: ${text}`);
  const [from, to] = bounds2.map(level);
  if (from === void 0) throw new Error(`not a range of levels: ${text}`);
  const last = to ?? from;
  if (from > last) throw new Error(`not a range of levels: ${text}`);
  return Array.from({ length: last - from + 1 }, (_, offset) => level(String(from + offset)));
}
function parse(argv) {
  const values = valuesOf2(argv);
  return {
    levels: levelsOf(values.get("--levels")),
    count: wholeNumber(values.get("--count"), "--count", 1),
    firstSeed: values.has("--first-seed") ? wholeNumber(values.get("--first-seed"), "--first-seed", 0) : 0,
    out: values.get("--out")
  };
}
function reportLine(report3) {
  const { attempts, work, cutoff } = report3.failures;
  const seconds = (report3.milliseconds / MS_PER_SECOND).toFixed(1);
  const parts = [
    `level ${toRoman(report3.level)}: ${report3.records} records`,
    `${report3.seedsTried} seeds`,
    `failures attempts ${attempts} work ${work} cutoff ${cutoff}`,
    `${seconds} s`
  ];
  return [...parts, ...report3.complete ? [] : ["stopped short"]].join(", ");
}
function runExport(argv, io, generateWith) {
  let options2;
  try {
    options2 = parse(argv);
  } catch (error) {
    io.print(`${error instanceof Error ? error.message : String(error)}

${USAGE}`);
    return USAGE_ERROR;
  }
  const version2 = io.generatorVersion();
  const file = options2.out ?? join(io.poolFolder, `export-${version2.slice(0, VERSION_DIGITS_IN_NAME)}.jsonl`);
  const { records, reports } = exportPool({ ...options2, version: version2 }, { generate: generateWith, now: io.now });
  io.writeFile(file, records.map((record) => `${JSON.stringify(record)}
`).join(""));
  for (const report3 of reports) io.print(reportLine(report3));
  io.print(`Wrote ${records.length} records to ${file}`);
  return reports.every((report3) => report3.complete) ? COMPLETE : STOPPED_SHORT;
}
function exportCommand(argv, io) {
  return runExport(argv, io, generate);
}

// src/generator/state.ts
function historyOf(last) {
  const { puzzle } = last;
  return {
    question: puzzle.question,
    rules: puzzle.features.flatMap((feature) => feature.rule === null ? [] : [formatRuleId(feature.rule)])
  };
}
function serialize2(last) {
  const { puzzle } = last;
  const stored = {
    level: puzzle.level,
    features: puzzle.features.map((feature) => ({ ...feature, rule: feature.rule === null ? null : formatRuleId(feature.rule) })),
    hidden: puzzle.hidden,
    question: puzzle.question,
    options: puzzle.options.map((option) => [...option]),
    answer: puzzle.answer
  };
  return JSON.stringify({ puzzle: stored, novelty: last.novelty });
}
function deserialize(text) {
  try {
    const raw = JSON.parse(text);
    const stored = raw.puzzle;
    if (!isLevel(stored.level)) return null;
    const features = stored.features.map((feature) => ({ ...feature, rule: feature.rule === null ? null : parseRuleId(feature.rule) }));
    const options2 = stored.options.map((entries) => new Map(entries));
    const puzzle = { level: stored.level, features, hidden: stored.hidden, question: stored.question, options: options2, answer: stored.answer, history: null };
    return { puzzle, novelty: raw.novelty };
  } catch {
    return null;
  }
}

// src/generateCommand.ts
var USAGE2 = [
  "Usage: node gauntlet.mjs generate --level N [--after wrong]",
  "  pins (for tests and replays; the skill passes none of them):",
  '    --layer "<rule id>@<carrier>" (repeatable; spiral:outer changes the outer end)  --question row,column  --hidden row,column|none',
  "    --fill-order dice|topLeftByRow|topLeftByColumn|\u2026 (placement of every count layer)  --line-style <style> (constant)",
  "    --regions topToBottom|leftToRight (separate layers)  --separation guideLines|faintDots (places shown)",
  "    --division horizontal|vertical|diagonal|antiDiagonal (side as sign)  --sector-pieces 2\u20268 (division of every sectors layer)",
  "    --sector-direction clockwise|counterclockwise (fill of every sectors layer)",
  "    --seed N  --state <file>"
].join("\n");
var UsageError = class extends Error {
};
var SINGLE_PINS = {
  "--question": "question",
  "--hidden": "hidden",
  "--fill-order": "fillOrder",
  "--line-style": "lineStyle",
  "--regions": "regions",
  "--separation": "separation",
  "--division": "division",
  "--sector-pieces": "sectorPieces",
  "--sector-direction": "sectorDirection"
};
var VALUE_FLAGS = ["--level", "--after", "--seed", "--state", "--layer", ...Object.keys(SINGLE_PINS)];
function parse2(argv) {
  const values = /* @__PURE__ */ new Map();
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index] ?? "";
    const value = argv[index + 1];
    if (!VALUE_FLAGS.includes(flag)) throw new UsageError(`Unknown argument "${flag}"`);
    if (value === void 0) throw new UsageError(`${flag} needs a value`);
    values.set(flag, [...values.get(flag) ?? [], value]);
  }
  const one = (flag) => values.get(flag)?.[0];
  const level2 = one("--level") === void 0 ? void 0 : Number(one("--level"));
  if (level2 !== void 0 && !isLevel(level2)) throw new UsageError(`--level must be 1 to 10, got "${one("--level")}"`);
  const after = one("--after");
  if (after !== void 0 && after !== "wrong") throw new UsageError(`--after takes "wrong", got "${after}"`);
  const seed = one("--seed") === void 0 ? void 0 : Number(one("--seed"));
  if (seed !== void 0 && !Number.isInteger(seed)) throw new UsageError(`--seed must be an integer, got "${one("--seed")}"`);
  const singles = Object.entries(SINGLE_PINS).flatMap(([flag, key]) => {
    const value = one(flag);
    return value === void 0 ? [] : [[key, value]];
  });
  return {
    level: level2,
    afterWrong: after === "wrong",
    seed,
    state: one("--state"),
    pins: { layers: values.get("--layer") ?? [], ...Object.fromEntries(singles) }
  };
}
function readLast(io, file) {
  try {
    return deserialize(io.readFile(file));
  } catch {
    return null;
  }
}
function avoidAfter(last, afterWrong) {
  if (last === null) return {};
  return {
    question: last.puzzle.question,
    ...afterWrong && last.novelty?.kind === "rule" ? { types: /* @__PURE__ */ new Set([last.novelty.name]) } : {}
  };
}
function generateCommand(argv, io) {
  let options2;
  let pins;
  try {
    options2 = parse2(argv);
    const { layers, ...others } = options2.pins;
    const wanted = layers.length > 0 || Object.values(others).some((pin) => pin !== void 0);
    pins = wanted ? parsePins(options2.pins) : void 0;
  } catch (error) {
    io.print(`${error instanceof Error ? error.message : String(error)}

${USAGE2}`);
    return 1;
  }
  const level2 = options2.level ?? (pins === void 0 ? void 0 : levelOfPins(pins));
  if (level2 === void 0) {
    io.print(`--level is required unless a --layer pin sets it

${USAGE2}`);
    return 1;
  }
  const file = options2.state ?? io.stateFile;
  const last = readLast(io, file);
  const seed = options2.seed ?? io.newSeed();
  const request = { level: level2, seed, ...definedOnly({ pins }), history: last === null ? null : historyOf(last) };
  const notes = [];
  try {
    let generated;
    try {
      generated = generate({ ...request, avoid: avoidAfter(last, options2.afterWrong) });
    } catch (error) {
      if (!(options2.afterWrong && (error instanceof DrawError || error instanceof GenerateFailure))) throw error;
      notes.push("No puzzle left without the rule type just explained; the exclusion is dropped.");
      generated = generate({ ...request, avoid: avoidAfter(last, false) });
    }
    const { blueprint, puzzle, scene, findings } = generated;
    const solution = solutionBlock(generated);
    io.writeFile(file, serialize2({ puzzle, novelty: blueprint.novelty }));
    const warnings = findings.filter((finding2) => finding2.severity === "warning").map((finding2) => `${finding2.check}: ${finding2.message}`);
    const printed = leafJson({ format: DEFINITION_FORMAT, seed, level: level2, novelty: blueprint.novelty, question: puzzle.question, answer: puzzle.answer, scene, solution, warnings, notes });
    io.writeFile(io.puzzleFile, `${printed}
`);
    io.print(printed);
    return 0;
  } catch (error) {
    if (error instanceof GenerateFailure) {
      io.print(failureReport(error));
      return 1;
    }
    if (error instanceof DrawError) {
      io.print(error.message);
      return 1;
    }
    throw error;
  }
}
function failureReport(failure) {
  return [
    failure.message,
    `ended by: ${failure.endedBy} (${failure.workUsed} work)`,
    `seed ${failure.seed}`,
    `most frequent failure: ${failure.mostFrequentFailure ?? "none"}`,
    `blueprint: ${JSON.stringify(failure.blueprint)}`
  ].join("\n");
}

// src/render/layerMatrices.ts
var LAYER_MATRIX_SIDE = 210;
function pictureOf2(layer, figure) {
  const { layout } = layer;
  if (!isStrokeLayout(layout)) throw new RangeError(`${layer.feature}: ${layout} is no stroke layout`);
  return strokeElements({ region: "whole", box: boxOf("whole", 1, DEFAULT_DIRECTION) }, layoutOf(layout), toPlaces(figure));
}
function marked(field, position, question) {
  return samePosition(position, question) ? { ...field, children: [...field.children, solutionFrame()] } : field;
}
function matrixOf(layer, matrix, question) {
  const fields = matrix.map((row) => row.map((figure) => pictureOf2(layer, figure)));
  const scene = { fields, options: [], separations: [] };
  const drawn = drawMatrix(scene, question, { idPrefix: "l-", spiralGap: 0 });
  const children = drawn.children.map((field, index) => marked(field, ALL_POSITIONS[index], question));
  return serialize({ ...drawn, attributes: { ...drawn.attributes, width: LAYER_MATRIX_SIDE, height: LAYER_MATRIX_SIDE }, children });
}
function layerMatricesOf(block) {
  const { question } = block;
  if (question === void 0) return [];
  return block.layers.flatMap((layer) => layer.matrix === void 0 ? [] : [matrixOf(layer, layer.matrix, question)]);
}

// src/layersCommand.ts
var USAGE3 = "Usage: node gauntlet.mjs layers";
var FAILURE = 1;
function layersCommand(argv, io) {
  if (argv.length > 0) {
    io.print(USAGE3);
    return FAILURE;
  }
  let block;
  try {
    block = JSON.parse(io.readFile(io.puzzleFile)).solution;
  } catch {
    io.print(`Cannot read ${io.puzzleFile}: run generate first`);
    return FAILURE;
  }
  for (const svg of layerMatricesOf(block)) io.print(svg);
  return 0;
}

// src/renderCommand.ts
import { join as join2 } from "node:path";
var USAGE4 = [
  "Usage: node gauntlet.mjs render [<puzzle.json>]",
  "  without a file: the puzzle generate printed last",
  '  prints {"matrix": {file, svg}, "options": [{letter, file, svg}, \u2026]}; the files are for preview only'
].join("\n");
var FAILURE2 = 1;
function renderCommand(argv, io) {
  if (argv.length > 1 || argv.some((argument) => argument.startsWith("--"))) {
    io.print(USAGE4);
    return FAILURE2;
  }
  const file = argv[0] ?? io.puzzleFile;
  let text;
  try {
    text = io.readFile(file);
  } catch {
    io.print(`Cannot read ${file}: run generate first, or name a puzzle file`);
    return FAILURE2;
  }
  const definition = readDefinition(text);
  if (typeof definition === "string") {
    io.print(definition);
    return FAILURE2;
  }
  let rendered;
  try {
    rendered = renderPuzzle(definition);
  } catch (error) {
    io.print(error instanceof Error ? error.message : String(error));
    return FAILURE2;
  }
  const matrix = { file: join2(io.svgFolder, "matrix.svg"), svg: rendered.matrix };
  const options2 = rendered.options.map(({ letter, svg }) => ({ letter, file: join2(io.svgFolder, `option-${letter}.svg`), svg }));
  for (const { file: path, svg } of [matrix, ...options2]) io.writeFile(path, svg);
  io.print(JSON.stringify({ matrix, options: options2 }, null, 2));
  return 0;
}

// src/tryCommand.ts
var USAGE5 = "Usage: node gauntlet.mjs try <rule id>@<feature> [--state <file>]";
var MARGIN3 = 1;
function tryCommand(argv, io) {
  const [idea, flag, stateArgument, ...extra] = argv;
  if (idea === void 0 || extra.length > 0 || flag !== void 0 && (flag !== "--state" || stateArgument === void 0)) {
    io.print(USAGE5);
    return 1;
  }
  let text;
  try {
    text = io.readFile(stateArgument ?? io.stateFile);
  } catch {
    io.print("no previous puzzle; run `generate` first");
    return 1;
  }
  const last = deserialize(text);
  if (last === null) {
    io.print("no previous puzzle; run `generate` first");
    return 1;
  }
  const at2 = idea.lastIndexOf("@");
  const context = createContext(last.puzzle, MARGIN3);
  const feature = at2 < 0 ? void 0 : context.puzzle.features.find((candidate) => candidate.name === idea.slice(at2 + 1));
  if (feature === void 0) {
    io.print(`${USAGE5}
features of the previous puzzle: ${context.puzzle.features.map((candidate) => candidate.name).join(", ")}`);
    return 1;
  }
  let rule;
  try {
    rule = findRule(feature.kind, idea.slice(0, at2), feature.attribute);
  } catch {
    rule = void 0;
  }
  if (rule === void 0) {
    io.print(`not verifiable: "${idea.slice(0, at2)}" is not a rule of this tool for feature ${feature.name}`);
    return 0;
  }
  const lines = [];
  if (rule.form === "line") {
    const { hidden, question } = context.puzzle;
    const visible = linesOf(rule.scope).flatMap((line2, index) => isOnLine(line2, question) || hidden.some((position) => isOnLine(line2, position)) ? [] : [{ line: line2, index }]);
    const broken = visible.find(({ line: line2 }) => !rule.holds(...lineValues(feature.values, line2)));
    lines.push(broken === void 0 ? `holds: yes, on every visible line` : `holds: no, breaks on ${scopeWord(rule.scope)} ${broken.index + 1}`);
  } else {
    lines.push("holds: judged on the whole matrix by the value below");
  }
  const unknownLine = rule.form === "line" ? ALL_POSITIONS.filter((position) => !linesOf(rule.scope).some((line2) => isOnLine(line2, context.puzzle.question) && isOnLine(line2, position))) : [];
  const solutions = solveRule(context.puzzle, context.baseView(feature), rule, rule.form === "line" ? { unknown: unknownLine } : {});
  if (solutions === null) {
    lines.push('value for "?": none, the rule contradicts the visible fields');
  } else {
    lines.push(`value for "?": ${[...solutions].map((value) => formatValue(feature.kind, value)).join(", ")}`);
    const others = context.layers.filter((layer) => layer.name !== feature.name);
    const left = context.puzzle.options.flatMap(
      (option, index) => solutions.has(optionValue(option, feature.name)) && others.every((layer) => optionValue(option, layer.name) === context.solutionValue(layer)) ? [optionLetter(index)] : []
    );
    lines.push(`options left with the other layers correct: ${left.length === 0 ? "none" : left.join(", ")}`);
    const intended = context.intendedRule(feature);
    const truth = context.solutionValue(feature);
    if (intended !== void 0 && rule.key !== intended.key && !solutions.has(truth)) {
      const known = alternativesFor(context, feature, intended.key, intended.descriptionLength + MARGIN3).some((alternative) => alternative.candidate.rule.key === rule.key);
      lines.push(known ? "counter-rule: yes, a known one" : "counter-rule: it leads away from the solution, but is less obvious than the budget");
    } else lines.push("counter-rule: no");
  }
  io.print(lines.join("\n"));
  return 0;
}

// src/report.ts
var SEVERITY_ORDER = ["error", "unsupported", "warning", "info"];
var SEVERITY_WIDTH = 12;
var CHECK_WIDTH = 17;
function exitCodeOf(findings) {
  if (findings.some((item) => item.severity === "error")) return 1;
  if (findings.some((item) => item.severity === "unsupported")) return 2;
  return 0;
}
function sorted(findings) {
  return [...findings].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || CHECK_NAMES.indexOf(a.check) - CHECK_NAMES.indexOf(b.check) || a.message.localeCompare(b.message)
  );
}
function plural(count2, word) {
  return `${count2} ${word}${count2 === 1 || word === "unsupported" ? "" : "s"}`;
}
function headline(findings) {
  const count2 = (severity) => findings.filter((item) => item.severity === severity).length;
  const parts = [
    plural(count2("error"), "error"),
    plural(count2("unsupported"), "unsupported"),
    plural(count2("warning"), "warning")
  ].filter((part) => !part.startsWith("0 "));
  switch (exitCodeOf(findings)) {
    case 0:
      return parts.length === 0 ? "Puzzle passed all checks" : `Puzzle passed all checks, ${parts.join(", ")}`;
    case 2:
      return `Puzzle passed the supported checks; check the unsupported rules by hand (${parts.join(", ")})`;
    case 1:
      return parts.join(", ");
  }
}
function formatText(findings) {
  const lines = sorted(findings).map((item) => `${item.severity.padEnd(SEVERITY_WIDTH)}${item.check.padEnd(CHECK_WIDTH)}${item.message}`);
  return [headline(findings), "", ...lines].join("\n").trimEnd();
}
function formatJson(findings) {
  return JSON.stringify({ exitCode: exitCodeOf(findings), findings: sorted(findings) }, null, 2);
}

// src/widget.ts
function rawValue(kind, value) {
  switch (kind.type) {
    case "nominal":
      return kind.values[value] ?? value;
    case "placeset":
      return toPlaces(value);
    case "symbols":
      return toDigits(value, layoutOf(kind.layout).size);
    case "ordinal":
    case "cyclic":
    case "sides":
      return value;
  }
}
function isConcealed(puzzle, position) {
  return samePosition(position, puzzle.question) || puzzle.hidden.some((hidden) => samePosition(hidden, position));
}
function widgetFeature(puzzle, feature) {
  return {
    name: feature.name,
    kind: feature.kind,
    attribute: feature.attribute,
    values: mapMatrix(feature.values, (value, position) => isConcealed(puzzle, position) ? null : rawValue(feature.kind, value))
  };
}
function widgetOption(features, option) {
  return Object.fromEntries(features.map((feature) => [feature.name, rawValue(feature.kind, optionValue(option, feature.name))]));
}
function widgetData(puzzle) {
  return {
    level: puzzle.level,
    question: puzzle.question,
    hidden: puzzle.hidden,
    features: puzzle.features.map((feature) => widgetFeature(puzzle, feature)),
    options: puzzle.options.map((option) => widgetOption(puzzle.features, option))
  };
}

// src/verifyCommand.ts
var DEFAULT_MARGIN = 1;
var FAILURE3 = 1;
var USAGE6 = [
  "Usage: node gauntlet.mjs verify <puzzle.json> [--margin n] [--json] [--widget-out <file>]",
  "  --margin n         how much longer an alternative rule may be and still count (default 1)",
  "  --json             print the findings as JSON",
  "  --widget-out file  write the data for the widget, without the hidden field and the solution, if no check fails",
  "Exit code: 0 passed, 1 a check failed, 2 a rule is not supported and must be checked by hand."
].join("\n");
function parseArguments2(argv) {
  let file = null;
  let margin = DEFAULT_MARGIN;
  let json = false;
  let widgetOut = null;
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (argument === "--json") json = true;
    else if (argument === "--margin") {
      margin = Number(argv[++index]);
      if (!Number.isInteger(margin) || margin < 0) return "--margin needs a whole number of at least 0";
    } else if (argument === "--widget-out") {
      widgetOut = argv[++index] ?? null;
      if (widgetOut === null) return "--widget-out needs a file name";
    } else if (argument !== void 0 && !argument.startsWith("--") && file === null) file = argument;
    else return `Unknown argument ${String(argument)}`;
  }
  return file === null ? "Missing puzzle file" : { file, margin, json, widgetOut };
}
function verifyCommand(argv, io) {
  const parsed = parseArguments2(argv);
  if (typeof parsed === "string") {
    io.print(`${parsed}

${USAGE6}`);
    return FAILURE3;
  }
  const puzzle = readVersionedPuzzle(io, parsed.file);
  if (typeof puzzle === "string") {
    io.print(puzzle);
    return FAILURE3;
  }
  const findings = runChecks(puzzle, parsed.margin);
  const exitCode = exitCodeOf(findings);
  io.print(parsed.json ? formatJson(findings) : formatText(findings));
  if (parsed.widgetOut !== null && exitCode !== FAILURE3) io.writeFile(parsed.widgetOut, `${JSON.stringify(widgetData(puzzle), null, 2)}
`);
  return exitCode;
}

// src/gauntlet.ts
var COMMANDS = {
  verify: { summary: "verify <puzzle.json>              check a puzzle for a unique solution, counter-rules and design rules", run: verifyCommand },
  level: { summary: "level <N>                        what level N allows and names as new", run: levelCommand },
  diff: { summary: "diff <A> <B>                     what changes from level A to level B", run: diffCommand },
  explain: { summary: "explain <rule id> [--carrier x]  contributions, level, type and difficulty of a rule", run: explainCommand },
  matrix: { summary: "matrix                           every weight of the rule specs and of the puzzle", run: matrixCommand },
  generate: { summary: "generate --level N [--after wrong]  one complete puzzle: scene, solution block, difficulty", run: generateCommand },
  render: { summary: "render [<puzzle.json>]           the matrix and the options of a puzzle as SVG", run: renderCommand },
  layers: { summary: "layers                           the layers of a stroke overlay as small matrices, after the answer", run: layersCommand },
  try: { summary: "try <rule id>@<feature>          would this idea have solved the previous puzzle?", run: tryCommand },
  difficulty: { summary: "difficulty <puzzle.json>         the parts and the sum of a puzzle's difficulty", run: difficultyCommand },
  export: { summary: "export --levels 1-10 --count N    a stock of verified puzzles as pool records, one JSON line each", run: exportCommand }
};
var USAGE7 = [
  "Usage: node gauntlet.mjs <command> [arguments]",
  "Commands:",
  ...Object.values(COMMANDS).map((command) => `  ${command.summary}`)
].join("\n");
function run4(argv, io) {
  const [name, ...rest2] = argv;
  const command = name === void 0 ? void 0 : COMMANDS[name];
  if (command === void 0) {
    io.print(USAGE7);
    return 1;
  }
  return command.run(rest2, io);
}

// src/pool/generatorVersion.ts
import { createHash as createHash2 } from "node:crypto";
function generatorVersionOf(bundle) {
  return createHash2("sha256").update(bundle).digest("hex");
}

// src/main.ts
var BUNDLE = fileURLToPath(import.meta.url);
var REPOSITORY_ROOT = join3(dirname(BUNDLE), "..", "..", "..");
var version;
process.exitCode = run4(process.argv.slice(2), {
  readFile: (path) => readFileSync(path, "utf8"),
  writeFile: (path, content) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content, "utf8");
  },
  print: (text) => process.stdout.write(`${text}
`),
  stateFile: join3(tmpdir(), "matrix-gauntlet", "last.json"),
  puzzleFile: join3(tmpdir(), "matrix-gauntlet", "puzzle.json"),
  svgFolder: join3(tmpdir(), "matrix-gauntlet", "svg"),
  newSeed: () => randomInt(1, 2 ** 31),
  // Read only when asked: the skill's commands never need it.
  generatorVersion: () => version ??= generatorVersionOf(readFileSync(BUNDLE)),
  now: () => Date.now(),
  poolFolder: join3(REPOSITORY_ROOT, "pool")
});
