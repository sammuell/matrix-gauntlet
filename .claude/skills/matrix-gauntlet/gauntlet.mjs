// Generated from tools/gauntlet/src by pnpm build. Do not edit by hand.

// src/main.ts
import { randomInt } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

// src/matrix.ts
var INDICES = [0, 1, 2];
var ALL_POSITIONS = INDICES.flatMap((row) => INDICES.map((column) => ({ row, column })));
var CLASS_BY_DIAGONAL = ["E", "D", "C", "B", "A"];
function toIndex(value) {
  const wrapped = (value % 3 + 3) % 3;
  if (wrapped === 0 || wrapped === 1 || wrapped === 2) return wrapped;
  throw new RangeError(`Not an index: ${value}`);
}
function positionAt(scope, line, step) {
  switch (scope) {
    case "row":
      return { row: line, column: step };
    case "column":
      return { row: step, column: line };
    case "diagonal":
      return { row: step, column: toIndex(line + step) };
    case "antiDiagonal":
      return { row: step, column: toIndex(2 - line - step) };
  }
}
function lineAt(scope, line) {
  return [positionAt(scope, line, 0), positionAt(scope, line, 1), positionAt(scope, line, 2)];
}
function linesOf(scope) {
  return INDICES.map((line) => lineAt(scope, line));
}
function samePosition(a, b) {
  return a.row === b.row && a.column === b.column;
}
function locate(scope, position) {
  for (const line of INDICES) {
    const step = lineAt(scope, line).findIndex((candidate) => samePosition(candidate, position));
    if (step >= 0) return { line, step: toIndex(step) };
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
function lineValues(matrix, line) {
  return [valueAt(matrix, line[0]), valueAt(matrix, line[1]), valueAt(matrix, line[2])];
}
var SCOPE_WORDS = { row: "row", column: "column", diagonal: "diagonal", antiDiagonal: "anti-diagonal" };
function scopeWord(scope) {
  return SCOPE_WORDS[scope];
}
function isOnLine(line, position) {
  return line.some((other) => samePosition(other, position));
}

// src/level.ts
var MAX_LEVEL = 10;
var ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
function isLevel(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_LEVEL;
}
function levelFrom(value) {
  if (isLevel(value)) return value;
  throw new RangeError(`Not a level: ${value}`);
}
function toRoman(level) {
  return ROMAN[level - 1] ?? String(level);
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
function familyContribution(family, level, difficulty, group = family) {
  return { source: "family", name: "family", value: family, level, group, difficulty, toolkit: true };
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
  xorDifference: { level: 6, group: "xorDifference", difficulty: 6 },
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
  secondMinusFirst: SET_GROUPS.xorDifference,
  notFirst: SET_GROUPS.notOperand,
  firstMinusSecond: SET_GROUPS.xorDifference,
  notSecond: SET_GROUPS.notOperand,
  xor: SET_GROUPS.xorDifference,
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
  /** Strokes of a spiral end: step ±1 is level II; free start and step ±2 are already raised by their axes. */
  spiral: { progression: { level: 2, group: "spiral", difficulty: 1 } }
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
  const carriers = [
    ...Object.entries(CARRIER_ENTRIES).flatMap(
      ([attribute, byFamily]) => Object.entries(byFamily).map(([family, entry]) => ({ contribution: carrierContribution(attribute, entry), appliesTo: family }))
    ),
    ...Object.entries(EMPTY_VALUE_ENTRIES).map(([family, entry]) => ({ contribution: carrierContribution(EMPTY_VALUE, entry), appliesTo: family }))
  ];
  return [
    ...Object.values(FAMILIES).map(plain),
    ...axes.flatMap((from) => Object.keys(from.values).map((value) => plain(axisContribution(from, value)))),
    ...carriers,
    ...Object.keys(SCOPE_ENTRIES).map((scope) => plain(scopeContribution(scope)))
  ];
}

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

// src/rules/types.ts
function identify(spec, scope) {
  const id = { family: spec.family, params: spec.params ?? {}, scope };
  const contributions = inDeclaredOrder([...spec.contributions, scopeContribution(scope)]);
  return {
    id,
    key: formatRuleId(id),
    descriptionLength: spec.descriptionLength + SCOPE_EXTRA_DESCRIPTION_LENGTH[scope],
    contributions,
    ...summarize(contributions),
    operation: spec.operation ?? "none"
  };
}
function onCarrier(rule, added) {
  if (added.length === 0) return rule;
  const contributions = inDeclaredOrder([...rule.contributions, ...added]);
  return { ...rule, contributions, ...summarize(contributions) };
}
function lineRule(spec, scope, holds, third = null) {
  return { ...identify(spec, scope), form: "line", scope, holds, third };
}
function matrixRule(spec, scope, symbolic, holds) {
  return { ...identify(spec, scope), form: "matrix", symbolic, holds };
}
function inEveryScope(spec, holds, third = null) {
  return LINE_SCOPES.map((scope) => lineRule(spec, scope, holds, third));
}
var LINE_SCOPES = ["row", "column", "diagonal", "antiDiagonal"];
function ruleHolds(rule, matrix) {
  if (rule.form === "matrix") return rule.holds(matrix);
  return linesOf(rule.scope).every((line) => rule.holds(...lineValues(matrix, line)));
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
  return inEveryScope(spec, (first, second, third) => compute(first, second) === third, compute);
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
  return inEveryScope(spec, (first, second, third) => compute(first, second) === third, compute);
}
function constantSum(sum) {
  const spec = { family: "constantSum", params: { sum }, ...ARITHMETIC.constantSum, contributions: [FAMILIES.constantSum] };
  return inEveryScope(spec, (a, b, c) => a + b + c === sum, (a, b) => sum - a - b);
}

// src/rules/basic.ts
var ORIENTATIONS = ["rising", "falling"];
function basicRules() {
  return [
    ...inEveryScope({ family: "constant", ...BASIC.constant, contributions: [FAMILIES.constant] }, (a, b, c) => a === b && b === c, (_a, b) => b),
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
  const [first, ...rest2] = linesOf(scope).map((line) => lineValues(matrix, line));
  if (first === void 0 || new Set(first).size !== 3) return false;
  return rest2.every((line) => sameSet(line, first));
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
  return inEveryScope(spec, (a, b, c) => wrap(a + step) === b && wrap(b + step) === c, (_a, b) => wrap(b + step));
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
  return inEveryScope(
    spec,
    (a, b, c) => wrap(a + first) === b && wrap(b + first + change) === c,
    (_a, b) => wrap(b + first + change)
  );
}
function stepByLine(first, change, scope, wrap) {
  const spec = { family: "stepByLine", params: { first, change }, ...PROGRESSION.stepByLine, contributions: [FAMILIES.stepByLine] };
  return matrixRule(
    spec,
    scope,
    false,
    (matrix) => linesOf(scope).every((line, index) => {
      const step = first + index * change;
      const [a, b, c] = lineValues(matrix, line);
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

// src/layouts.ts
var LAYOUT_NAMES = ["corners4", "edges4", "grid2x2", "grid3x3", "ring8", "halves6", "halves8", "leftRight8", "diagonal8", "antiDiagonal8"];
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
var SPECS = {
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
function permutationOf(points, transform) {
  const images = points.map((point) => points.findIndex((other) => samePoint(other, transform(point))));
  return images.every((image) => image >= 0) ? images : null;
}
function symmetriesOf(points) {
  return SYMMETRY_NAMES.flatMap((name) => {
    const permutation = permutationOf(points, TRANSFORMS[name]);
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
    symmetries: symmetriesOf(spec.points),
    spread: spec.spread ?? "cells",
    divider: spec.divider ?? null
  };
}
var LAYOUTS = new Map(LAYOUT_NAMES.map((name) => [name, buildLayout(name)]));
function isLayoutName(value) {
  return typeof value === "string" && LAYOUT_NAMES.includes(value);
}
function layoutOf(name) {
  return LAYOUTS.get(name) ?? buildLayout(name);
}

// src/rules/sets.ts
var SET_OPERATIONS = [
  { name: "empty", table: 0, descriptionLength: 6 },
  { name: "nor", table: 1, descriptionLength: 3 },
  { name: "secondMinusFirst", table: 2, descriptionLength: 3 },
  { name: "notFirst", table: 3, descriptionLength: 5 },
  { name: "firstMinusSecond", table: 4, descriptionLength: 2 },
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
    apply: (mask) => permute(mask, symmetry.permutation)
  }));
  return [...symmetries, { name: "complement", apply: (mask) => complement(mask, size) }];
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
  return inEveryScope(spec, (first, second, third) => compute(first, second) === third, compute);
}
function transformStep(transform) {
  const spec = transform.name === "complement" ? { family: "inversion", ...SET_RULES.inversion, contributions: [FAMILIES.inversion] } : { family: "symmetryStep", params: { by: transform.name }, ...SET_RULES.symmetryStep, contributions: [FAMILIES.symmetryStep] };
  return inEveryScope(
    spec,
    (a, b, c) => transform.apply(a) === b && transform.apply(b) === c,
    (_a, b) => transform.apply(b)
  );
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
  return inEveryScope(spec, (first, second, third) => compute(first, second) === third, compute);
}
function sideRules() {
  return OPERATIONS.flatMap((operation) => [...sideRule(operation, false), ...sideRule(operation, true)]);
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

// src/rules/symbols.ts
var rest = (value) => (value % SYMBOL_BASE + SYMBOL_BASE) % SYMBOL_BASE;
var OPERATIONS2 = [
  { family: "symbolSum", params: {}, descriptionLength: SYMBOL_RULES.sum.descriptionLength, combine: (a, b) => rest(a + b) },
  { family: "symbolDifference", params: { order: "firstMinusSecond" }, descriptionLength: SYMBOL_RULES.difference.descriptionLength, combine: (a, b) => rest(a - b) },
  { family: "symbolDifference", params: { order: "secondMinusFirst" }, descriptionLength: SYMBOL_RULES.difference.descriptionLength, combine: (a, b) => rest(b - a) }
];
function transformsOf2(layout) {
  const { size, symmetries } = layoutOf(layout);
  const swap = { name: "swap", apply: (value) => combineDigits(value, 0, size, (digit) => rest(-digit)) };
  return [...symmetries.map((symmetry) => ({ name: symmetry.name, apply: (value) => permuteDigits(value, symmetry.permutation) })), swap];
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
  return inEveryScope(spec, (first, second, third) => compute(first, second) === third, compute);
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
  return rules.map((rule) => onCarrier(rule, carrierContributions(rule.id.family, kind, attribute)));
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
function startsAtBottom(placement) {
  return placement.startsWith("bottom");
}
function fillSequence(order, side) {
  const line = Array.from({ length: side }, (_unused, index) => index);
  const rows = order.startsWith("top") ? line : [...line].reverse();
  const columns2 = order.includes("Left") ? line : [...line].reverse();
  const byRow = order.endsWith("ByRow");
  return (byRow ? rows : columns2).flatMap((outer) => (byRow ? columns2 : rows).map((inner) => byRow ? outer * side + inner : inner * side + outer));
}
function placesOf(placement, count, side = GRID_SIDE) {
  if (placement !== DICE_PLACEMENT) return fillSequence(placement, side).slice(0, count);
  if (side !== GRID_SIDE) throw new RangeError("Dice patterns need the 3\xD73 grid");
  const places = DICE[count];
  if (places === void 0) throw new RangeError(`No dice pattern for a count of ${count}`);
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
function scatteredPlaces(scatter, count, side = GRID_SIDE) {
  const order = (side === GRID_SIDE ? SCATTERS : SMALL_SCATTERS)[scatter];
  if (order === void 0) throw new RangeError(`No scattered order ${scatter}`);
  return order.slice(0, count);
}

// src/difficulty.ts
var FIELD_CLASS_DIFFICULTY = { A: 0, B: 1, C: 2, D: 3, E: 4 };
var HIDDEN_FIELD_DIFFICULTY = 3;
var BOTTOM_UP_FILL_DIFFICULTY = 0.5;
var LINE_STYLE_DIFFICULTY = 0.5;
var SOLID = "solid";
var NOISE_FEATURE_DIFFICULTY = 1;
function layerParts(puzzle) {
  const rated = puzzle.features.filter((feature) => feature.role === "layer" && feature.rule !== null).map((feature) => ({ feature, rule: findRule(feature.kind, feature.rule ?? "", feature.attribute) }));
  return {
    parts: rated.flatMap(({ feature, rule }) => rule === void 0 ? [] : [{ name: `layer ${feature.name}`, value: rule.difficulty }]),
    unsupported: rated.filter(({ rule }) => rule === void 0).map(({ feature }) => feature.name)
  };
}
function bottomUpFills(puzzle) {
  return puzzle.features.filter((feature) => feature.placement !== void 0 && startsAtBottom(feature.placement)).length;
}
function puzzleDifficulty(puzzle) {
  const noise2 = puzzle.features.filter((feature) => feature.role === "noise").length;
  const layers = layerParts(puzzle);
  const parts = [
    ...layers.parts,
    { name: "field class", value: FIELD_CLASS_DIFFICULTY[fieldClass(puzzle.question)] },
    { name: "hidden field", value: puzzle.hidden.length > 0 ? HIDDEN_FIELD_DIFFICULTY : 0 },
    { name: "noise", value: noise2 * NOISE_FEATURE_DIFFICULTY },
    { name: "fill order", value: bottomUpFills(puzzle) * BOTTOM_UP_FILL_DIFFICULTY },
    { name: "line style", value: (puzzle.lineStyle ?? SOLID) === SOLID ? 0 : LINE_STYLE_DIFFICULTY }
  ];
  return { parts, total: parts.reduce((sum, part) => sum + part.value, 0), unsupported: layers.unsupported };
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
  let complete = true;
  list.forEach((item, index) => {
    const result = read(item, `${path}[${index}]`);
    if (result === void 0) complete = false;
    else items.push(result);
  });
  return complete ? items : void 0;
}

// src/model.ts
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
  const level = readLevel(object["level"], problems);
  const features = readEach(object["features"], "features", problems, (item, path) => readFeature(item, path, problems));
  const question = readPosition(object["question"], "question", problems);
  const hidden = readHidden(object["hidden"], question, problems);
  const options2 = features === void 0 ? void 0 : readOptions(object["options"], features, problems);
  const answer = readAnswer(object["answer"], options2, problems);
  const history2 = readHistory(object["history"], problems);
  const lineStyle = object["lineStyle"] === void 0 ? void 0 : readString(object["lineStyle"], "lineStyle", problems);
  if (level === void 0 || features === void 0 || question === void 0) return void 0;
  if (hidden === void 0 || options2 === void 0 || answer === void 0 || history2 === void 0) return void 0;
  return { level, features, hidden, question, options: options2, answer, history: history2, ...lineStyle === void 0 ? {} : { lineStyle } };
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
  const placement = object["placement"];
  if (placement !== void 0 && !isCountPlacement(placement)) problems.add(`${path}.placement`, `expected one of ${COUNT_PLACEMENTS.join(", ")}`);
  return { name, kind: markEmptyUse(kind, values), role, rule, attribute, variants, values, ...isCountPlacement(placement) ? { placement } : {} };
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
  if (isLayoutName(layout)) return { type, layout };
  problems.add(`${path}.layout`, `unknown layout ${JSON.stringify(layout)}`);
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
  const complete = entries.filter((entry) => entry[1] !== void 0);
  return complete.length === entries.length ? new Map(complete) : void 0;
}
function readAnswer(value, options2, problems) {
  const isIndex = typeof value === "number" && Number.isInteger(value) && value >= 0;
  if (isIndex && (options2 === void 0 || value < options2.length)) return value;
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

// src/readPuzzle.ts
function readPuzzle2(io, file) {
  try {
    return loadPuzzle(JSON.parse(io.readFile(file)));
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
  const line = (cells) => `| ${cells.join(" | ")} |`;
  return [line(header), line(header.map(() => "---")), ...rows.map(line)].join("\n");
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
var FIELD_WEIGHTS = [
  { upTo: 3, weights: { A: 1, B: 0, C: 0, D: 0, E: 0 } },
  { upTo: 4, weights: { A: 4, B: 3, C: 2, D: 0, E: 0 } },
  { upTo: 5, weights: { A: 3, B: 3, C: 2, D: 1, E: 1 } },
  { upTo: 7, weights: { A: 2, B: 2, C: 2, D: 2, E: 2 } },
  { upTo: 9, weights: { A: 1, B: 1, C: 2, D: 3, E: 3 } },
  { upTo: 10, weights: { A: 0, B: 0, C: 0, D: 1, E: 1 } }
];
var FILL_ORDER_FROM_LEVEL = 4;
function lineStylesAt(level) {
  if (level >= 7) return ["solid", "longDash", "dotted", "shortDash", "dashDot", "wavy", "zigzag"];
  if (level >= 5) return ["solid", "longDash", "dotted", "shortDash", "dashDot"];
  if (level >= 3) return ["solid", "longDash", "dotted"];
  return ["solid"];
}
function layersAt(level) {
  if (level <= 2) return 1;
  if (level <= 9) return 2;
  return 3;
}
function ruleLevelsNamedAt(level) {
  if (level === 3) return [1, 2, 3];
  if (level === 10) return [7, 8, 9, 10];
  return [level];
}
var OPTIONAL_FEATURE_CHANCE = 0.4;
function fieldWeight(level, fieldClass2) {
  const row = FIELD_WEIGHTS.find((candidate) => level <= candidate.upTo);
  return row?.weights[fieldClass2] ?? 0;
}
function levelDraw(level) {
  return {
    layers: layersAt(level),
    fieldClasses: FIELD_CLASSES.filter((fieldClass2) => fieldWeight(level, fieldClass2) > 0),
    lineStyles: lineStylesAt(level),
    hidden: level === 10 ? "always" : level >= 6 ? "maybe" : "never",
    hiddenPlacement: level === 10 ? "offLine" : level >= 8 ? "anywhere" : "sharesLine",
    noise: level >= 6,
    noiseExcludesHidden: level === 6 || level === 7
  };
}

// src/generator/groups.ts
function groupLevels() {
  const found = /* @__PURE__ */ new Map();
  for (const { contribution } of allRows()) {
    const isPlainDirection = contribution.source === "scope" && contribution.level === 1;
    if (!contribution.toolkit || isPlainDirection) continue;
    const known = found.get(contribution.group);
    if (known === void 0 || contribution.level < known) found.set(contribution.group, contribution.level);
  }
  return found;
}
function newGroups(level) {
  const named = ruleLevelsNamedAt(level);
  return [...groupLevels()].filter(([, first]) => named.includes(first)).map(([group]) => group);
}
function earlierGroups(level) {
  return [...groupLevels()].filter(([, first]) => first < level).map(([group]) => group);
}

// src/inspect/levelCommand.ts
function levelLabel(level) {
  return `Level ${toRoman(level)}`;
}
function parseLevel(text) {
  const value = Number(text);
  return isLevel(value) ? value : `Not a level: ${String(text)}; expected a number from 1 to 10`;
}
var HIDDEN_FIELD_TEXT = { never: "none", maybe: "at most 1", always: "always" };
function parameters(level) {
  const draw = levelDraw(level);
  return [
    ["Layers", String(draw.layers)],
    ["Field classes", draw.fieldClasses.join(", ")],
    ["Line styles", draw.lineStyles.join(", ")],
    ["Hidden field", HIDDEN_FIELD_TEXT[draw.hidden]],
    ["Noise", draw.noise ? "up to 1" : "none"]
  ];
}
function levelCommand(argv, io) {
  const level = parseLevel(argv[0]);
  if (typeof level === "string") {
    io.print(level);
    return 1;
  }
  const lines = [
    levelLabel(level),
    ...parameters(level).map(([label, value]) => `${label}: ${value}`),
    `New: ${newGroups(level).join(", ")}`,
    `Earlier: ${earlierGroups(level).join(", ") || "\u2013"}`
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
    part("noise feature", NOISE_FEATURE_DIFFICULTY)
  ];
}
function matrixTable() {
  return markdownTable(HEADER, [...specRows(), ...puzzleRows()]);
}
function matrixCommand(_argv, io) {
  io.print(matrixTable());
  return 0;
}

// src/generator/drawError.ts
var DrawError = class extends Error {
};

// src/derived.ts
var TOTAL_ELEMENTS_VIEW = "elements";
function viewsOf(puzzle) {
  const placesets = puzzle.features.filter((feature) => feature.kind.type === "placeset");
  return [
    ...puzzle.features.map(featureView),
    ...placesets.flatMap(countViews),
    ...puzzle.features.flatMap(symbolViews),
    ...puzzle.features.flatMap(sideViews),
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
function derivedView(feature, suffix, max, map) {
  return viewWithKind(feature, suffix, { type: "ordinal", min: 0, max }, map);
}
function viewWithKind(feature, suffix, kind, map) {
  return {
    name: `${feature.name}.${suffix}`,
    sources: [feature.name],
    kind,
    attribute: null,
    extraDescriptionLength: DERIVED_VIEW_DESCRIPTION_LENGTH,
    values: mapMatrix(feature.values, map),
    valueOfOption: (option) => map(optionValue(option, feature.name))
  };
}
function countViews(feature) {
  if (feature.kind.type !== "placeset") return [];
  const regions = Object.entries(layoutOf(feature.kind.layout).regions);
  return [
    derivedView(feature, "count", placeCount(feature), popcount),
    ...regions.map(([region, places]) => {
      const regionMask = places.reduce((mask, place) => mask | 1 << place, 0);
      return derivedView(feature, region, places.length, (mask) => popcount(mask & regionMask));
    })
  ];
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
    viewWithKind(feature, "ones", placeset, places((digit) => digit === 1)),
    viewWithKind(feature, "twos", placeset, places((digit) => digit === 2)),
    viewWithKind(feature, "occupied", placeset, places((digit) => digit > 0)),
    derivedView(feature, "count", size, (value) => popcount(placesWith(value, size, (digit) => digit > 0))),
    derivedView(feature, "sum", size * (SYMBOL_BASE - 1), (value) => toDigits(value, size).reduce((sum, digit) => sum + digit, 0))
  ];
}
var plusSide = (net) => Math.max(net, 0);
var minusSide = (net) => Math.max(-net, 0);
function sideViews(feature) {
  if (feature.kind.type !== "sides") return [];
  const capacity = feature.kind.capacity;
  return [
    derivedView(feature, "plus", capacity, plusSide),
    derivedView(feature, "minus", capacity, minusSide),
    derivedView(feature, "count", capacity, Math.abs)
  ];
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

// src/features.ts
function domainOf(kind) {
  switch (kind.type) {
    case "nominal":
      return range(0, kind.values.length - 1);
    case "ordinal":
      return range(kind.min, kind.max);
    case "cyclic":
      return range(0, kind.size - 1);
    case "placeset":
      return range(0, 2 ** layoutOf(kind.layout).size - 1);
    case "symbols":
      return range(0, symbolDomainSize(layoutOf(kind.layout).size) - 1);
    case "sides":
      return range(-kind.capacity, kind.capacity);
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
function range(first, last) {
  return Array.from({ length: Math.max(0, last - first + 1) }, (_unused, offset) => first + offset);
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

// src/solve.ts
var MAX_ASSIGNMENTS = 2e6;
var SearchTooLargeError = class extends Error {
  constructor(view, rule, assignments2) {
    super(`Too many unknown fields to try ${rule} on ${view}: ${assignments2} assignments`);
    this.name = "SearchTooLargeError";
  }
};
function unknownPositions(puzzle, options2 = {}) {
  const extra = options2.unknown ?? [];
  return ALL_POSITIONS.filter(
    (position) => samePosition(position, puzzle.question) || puzzle.hidden.some((hidden) => samePosition(hidden, position)) || extra.some((other) => samePosition(other, position))
  );
}
function candidates(puzzle, view, options2 = {}) {
  return rulesFor(view.kind, view.attribute).flatMap((rule) => {
    const solutions = solveRule(puzzle, view, rule, options2);
    return solutions === null ? [] : [{ rule, view, descriptionLength: rule.descriptionLength + view.extraDescriptionLength, solutions }];
  });
}
function solveRule(puzzle, view, rule, options2 = {}) {
  const unknown = unknownPositions(puzzle, options2);
  const firstOnly = options2.firstOnly ?? false;
  const solutions = rule.form === "line" ? solveLines(view, rule, unknown, puzzle.question, firstOnly) : solveMatrix(view, rule, unknown, puzzle.question, firstOnly);
  return solutions.size === 0 ? null : solutions;
}
function isUnknown(unknown, position) {
  return unknown.some((other) => samePosition(other, position));
}
function solveLines(view, rule, unknown, question, firstOnly) {
  const solutions = /* @__PURE__ */ new Set();
  for (const line of linesOf(rule.scope)) {
    const questionStep = line.findIndex((position) => samePosition(position, question));
    const found = completionsOf(view, rule, line, unknown, questionStep >= 0 && !firstOnly);
    if (found.length === 0) return /* @__PURE__ */ new Set();
    if (questionStep >= 0) found.forEach((values) => solutions.add(values[questionStep] ?? Number.NaN));
  }
  return solutions;
}
function completionsOf(view, rule, line, unknown, all) {
  const known = line.map((position) => isUnknown(unknown, position) ? null : valueAt(view.values, position));
  const domain = domainOf(view.kind);
  const inDomain = new Set(domain);
  const computeThird = rule.third !== null && known[2] === null;
  const searched = computeThird ? [0, 1] : [0, 1, 2];
  const free = searched.filter((step) => known[step] === null);
  const results = [];
  const cases = domain.length ** free.length;
  if (cases > MAX_ASSIGNMENTS) throw new SearchTooLargeError(view.name, rule.key, cases);
  if (free.length > 2) throw new RangeError('A line has at most two unknown fields: the "?" and one hidden field');
  const [firstFree, secondFree] = free;
  const choices = (step) => step === void 0 ? [null] : domain;
  for (const a of choices(firstFree)) {
    for (const b of choices(secondFree)) {
      const values = [known[0] ?? Number.NaN, known[1] ?? Number.NaN, known[2] ?? Number.NaN];
      if (firstFree !== void 0 && a !== null) values[firstFree] = a;
      if (secondFree !== void 0 && b !== null) values[secondFree] = b;
      const [first, second] = values;
      const third = computeThird && rule.third !== null ? rule.third(first, second) : values[2];
      if (!inDomain.has(third) || !rule.holds(first, second, third)) continue;
      results.push([first, second, third]);
      if (!all) return results;
    }
  }
  return results;
}
function* assignments(domain, count) {
  if (count === 0) {
    yield [];
    return;
  }
  for (const value of domain) {
    for (const rest2 of assignments(domain, count - 1)) yield [value, ...rest2];
  }
}
function valuePool(view, rule, unknown) {
  const domain = domainOf(view.kind);
  if (!rule.symbolic) return domain;
  const known = new Set(ALL_POSITIONS.filter((position) => !isUnknown(unknown, position)).map((position) => valueAt(view.values, position)));
  const fresh = domain.filter((value) => !known.has(value)).slice(0, unknown.length);
  return [...known, ...fresh];
}
function solveMatrix(view, rule, unknown, question, firstOnly) {
  const pool = valuePool(view, rule, unknown);
  const total = pool.length ** unknown.length;
  if (total > MAX_ASSIGNMENTS) throw new SearchTooLargeError(view.name, rule.key, total);
  const solutions = /* @__PURE__ */ new Set();
  for (const assignment of assignments(pool, unknown.length)) {
    const matrix = fill(view.values, unknown, assignment);
    if (!rule.holds(matrix)) continue;
    solutions.add(valueAt(matrix, question));
    if (firstOnly) break;
  }
  return solutions;
}
function fill(values, unknown, assignment) {
  const valueFor = (position, value) => {
    const index = unknown.findIndex((other) => samePosition(other, position));
    return index < 0 ? value : assignment[index] ?? value;
  };
  return [
    [valueFor({ row: 0, column: 0 }, values[0][0]), valueFor({ row: 0, column: 1 }, values[0][1]), valueFor({ row: 0, column: 2 }, values[0][2])],
    [valueFor({ row: 1, column: 0 }, values[1][0]), valueFor({ row: 1, column: 1 }, values[1][1]), valueFor({ row: 1, column: 2 }, values[1][2])],
    [valueFor({ row: 2, column: 0 }, values[2][0]), valueFor({ row: 2, column: 1 }, values[2][1]), valueFor({ row: 2, column: 2 }, values[2][2])]
  ];
}

// src/checks/context.ts
function createContext(puzzle, margin) {
  return contextOver(puzzle, margin, viewsOf(puzzle), /* @__PURE__ */ new Map(), /* @__PURE__ */ new Map(), null);
}
function contextOver(puzzle, margin, views, candidateCache, memo, scene) {
  const solutionOption = puzzle.options[puzzle.answer];
  if (solutionOption === void 0) throw new RangeError("The answer index lies outside the options");
  return {
    puzzle,
    margin,
    layers: puzzle.features.filter((feature) => feature.role === "layer"),
    ruled: puzzle.features.filter((feature) => feature.role !== "noise"),
    solutionOption,
    scene,
    viewsOfFeature: (feature) => views.filter((view) => view.sources.length === 1 && view.sources[0] === feature.name),
    baseView: featureView,
    candidatesOf(view) {
      const cached = candidateCache.get(view.name);
      if (cached !== void 0) return cached;
      const list = candidates(puzzle, view);
      candidateCache.set(view.name, list);
      return list;
    },
    intendedRule: (feature) => feature.rule === null ? void 0 : findRule(feature.kind, feature.rule, feature.attribute),
    truthOf: (view) => valueAt(view.values, puzzle.question),
    solutionValue: (feature) => optionValue(solutionOption, feature.name),
    withOptions: (options2, answer) => contextOver({ ...puzzle, options: options2, answer }, margin, views, candidateCache, memo, null),
    withScene: (drawn) => contextOver(puzzle, margin, views, candidateCache, memo, drawn),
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
  "everyCase"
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
  run: (context) => [
    ...context.puzzle.features.flatMap((feature) => [...fieldsOutside(feature), ...optionsOutside(context, feature)]),
    ...solutionMismatch(context)
  ]
};

// src/checks/distractors.ts
var MISTAKE_DESCRIPTION_LENGTH_SLACK = 2;
var FITTED_FAMILIES = ["constantSum"];
function questionLine(context, rule) {
  return linesOf(rule.scope).find((line) => isOnLine(line, context.puzzle.question));
}
function suggestedByVisibleLine(context, layer, rule) {
  if (!FITTED_FAMILIES.includes(rule.id.family)) return true;
  const { hidden, question } = context.puzzle;
  return linesOf(rule.scope).some(
    (line) => !isOnLine(line, question) && !hidden.some((position) => isOnLine(line, position)) && rule.holds(...lineValues(layer.values, line))
  );
}
function explanations(context, layer, budget) {
  return context.shared(`explanations:${layer.name}:${budget}`, () => explainValues(context, layer, budget));
}
function explainValues(context, layer, budget) {
  const view = context.baseView(layer);
  const lineRules = rulesFor(layer.kind, layer.attribute).filter((rule) => rule.form === "line" && rule.descriptionLength <= budget).sort((a, b) => a.descriptionLength - b.descriptionLength);
  const found = /* @__PURE__ */ new Map();
  for (const rule of lineRules) {
    const line = questionLine(context, rule);
    if (line === void 0 || !suggestedByVisibleLine(context, layer, rule)) continue;
    const unknown = ALL_POSITIONS.filter((position) => !isOnLine(line, position));
    for (const value of solveRule(context.puzzle, view, rule, { unknown }) ?? []) if (!found.has(value)) found.set(value, rule);
  }
  return found;
}
function mistakeBudget(context, intended) {
  return intended.descriptionLength + context.margin + MISTAKE_DESCRIPTION_LENGTH_SLACK;
}
function plausibleWrongValues(context, layer, intended) {
  const solution = context.solutionValue(layer);
  const explained = [...explanations(context, layer, mistakeBudget(context, intended)).keys()];
  const domain = domainOf(layer.kind);
  const others = layer.kind.type === "nominal" ? layer.values.flat() : domain.filter((value) => distance(layer.kind, value, solution) === 1);
  return [.../* @__PURE__ */ new Set([...explained, ...others])].filter((value) => value !== solution && domain.includes(value));
}
function explain(context, layer, value, found) {
  const shown = formatValue(layer.kind, value);
  const rule = found.get(value);
  if (rule !== void 0) return finding("distractors", "info", layer.name, `${shown} comes from ${rule.key}`);
  if (layer.kind.type === "nominal" && layer.values.flat().includes(value)) {
    return finding("distractors", "info", layer.name, `${shown} is another value of the matrix`);
  }
  if (layer.kind.type !== "nominal" && distance(layer.kind, value, context.solutionValue(layer)) === 1) {
    return finding("distractors", "info", layer.name, `${shown} is one step off the solution`);
  }
  return finding("distractors", "warning", layer.name, `${shown} is no typical mistake`);
}
function checkLayer(context, layer) {
  const intended = context.intendedRule(layer);
  if (intended === void 0) return [];
  const found = explanations(context, layer, mistakeBudget(context, intended));
  const solution = valueAt(layer.values, context.puzzle.question);
  const wrong = [...new Set(context.puzzle.options.map((option) => optionValue(option, layer.name)))].filter((value) => value !== solution);
  return wrong.map((value) => explain(context, layer, value, found));
}
var distractors = {
  name: "distractors",
  run: (context) => context.layers.flatMap((layer) => checkLayer(context, layer))
};

// src/checks/everyRuleNeeded.ts
var everyRuleNeeded = {
  name: "everyRuleNeeded",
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
function hasHidden(context, line) {
  return context.puzzle.hidden.some((position) => isOnLine(line, position));
}
function operationProblems(context, layer) {
  const rule = context.intendedRule(layer);
  if (rule === void 0 || rule.form !== "line" || rule.operation === "none" || context.puzzle.hidden.length === 0) return [];
  const lines = linesOf(rule.scope);
  const question = context.puzzle.question;
  const word = scopeWord(rule.scope);
  const problems = [];
  if (!lines.some((line) => !hasHidden(context, line) && !isOnLine(line, question))) problems.push(`${rule.key} needs a fully visible ${word}`);
  if (lines.some((line) => isOnLine(line, question) && hasHidden(context, line))) problems.push(`the ${word} with the "?" has another hidden field`);
  return problems.map((problem) => finding("hiddenFields", "error", layer.name, problem));
}
var hiddenFields = {
  name: "hiddenFields",
  run: (context) => [
    ...countProblems(context),
    ...context.layers.flatMap((layer) => operationProblems(context, layer))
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
    const solutions = solveRule(context.puzzle, context.baseView(feature), rule);
    const count = solutions?.size ?? 0;
    if (count > 1) problems.push(`${key} leaves ${count} values for the "?"`);
  }
  return problems.map((problem) => finding("intendedRule", "error", feature.name, problem));
}
var intendedRule = {
  name: "intendedRule",
  run: (context) => context.ruled.flatMap((feature) => checkFeature(context, feature))
};

// src/legibility.ts
var MIN_RADIUS = 7;
var MIN_THICK_RADIUS = 16;
var MIN_DASHED_RADIUS = 16;
var MIN_THICK_DASHED_RADIUS = 26;
var MIN_WAVY_RADIUS = 26;
var MIN_MANY_CORNERS_RADIUS = 20;
var MIN_SECTORS_RADIUS = 20;
var MIN_DOT_RADIUS = 3;
var DOT = "dot";
var DOT_FILL = "black";
var DOT_GRADE = 4;
var THICK = "thick";
var SOLID2 = "solid";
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
  if ((shape.sectors ?? 0) > 0) limits.push(MIN_SECTORS_RADIUS);
  return Math.max(...limits);
}
function isLegibleSize(shape) {
  return shape.radius >= minimumRadius(shape);
}
function lineStylesThatFit(pool, smallestRadius2, widestStroke) {
  return pool.filter((lineStyle) => lineStyle === SOLID2 || minimumRadius({ type: "circle", lineStyle, strokeWidth: widestStroke }) <= smallestRadius2);
}
function countAsDots(smallestRadius2) {
  return smallestRadius2 < MIN_RADIUS;
}
var COUNTED_LINE_STYLE = SOLID2;
var SPIRAL_MAX_STROKES = { triangle: 7, square: 10, pentagon: 12, hexagon: 15 };
var SPIRAL_GAP = 6;
var SPIRAL_WAVE_GAP = 8;
var SPIRAL_INNER_CLEARANCE = 4;
var SPIRAL_FORBIDDEN_STYLES = ["shortDash"];
var SPIRAL_DOTTED_SHAPES = ["triangle", "square"];
var SPIRAL_WAVY_STROKE_WIDTHS = ["thin", "medium"];
var SPIRAL_HOLELESS_SHAPES = ["triangle"];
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
var OUTER_SHAPES = ["circle", "square", "pentagon", "hexagon", "heptagon", "octagon"];
var OUTER_FILL = "white";
var OUTER_GRADE = 4;
var INNER_SHARE = 0.6;
function outerShapeAllowed(type) {
  return OUTER_SHAPES.includes(type);
}
var CONFUSION_RADIUS = 26;
var CONFUSION_CORNERS = 6;
var CORNERS = { circle: 0, triangle: 3, square: 4, pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8 };
function isConfusable(a, b, look) {
  if (look.lineStyle === SOLID2 && look.radius >= CONFUSION_RADIUS) return false;
  const [first, second] = [CORNERS[a], CORNERS[b]];
  if (first === void 0 || second === void 0 || first === second) return false;
  const [fewer, more] = first < second ? [first, second] : [second, first];
  if (more < CONFUSION_CORNERS) return false;
  return fewer === 0 || fewer >= CONFUSION_CORNERS && more - fewer === 1;
}

// src/checks/legibility.ts
function pictures(context) {
  const scene = context.scene;
  if (scene === null) return [];
  const fields = scene.fields.flatMap(
    (row, rowIndex) => row.flatMap((picture, column) => picture === null ? [] : [{ where: `field ${rowIndex + 1},${column + 1}`, picture }])
  );
  return [...fields, ...scene.options.map((picture, index) => ({ where: `option ${optionLetter(index)}`, picture }))];
}
function describe(element) {
  return `${element.lineStyle} ${element.strokeWidth} ${element.type}`;
}
function isSpiral(element) {
  return element.strokes !== void 0;
}
function spiralProblem(element) {
  if (!spiralLineStyleAllowed(element.type, element.lineStyle)) return `${element.lineStyle} hides the strokes of a ${element.type} spiral`;
  if (!spiralStrokeWidthAllowed(element.lineStyle, element.strokeWidth)) return `${element.strokeWidth} ${element.lineStyle} turns of a spiral touch`;
  return null;
}
function elementProblem(element) {
  if (isSpiral(element)) return spiralProblem(element);
  if (isLegibleSize(element)) return null;
  return `${describe(element)} at ${element.radius} px is below its minimum of ${minimumRadius(element)} px`;
}
function nestingProblem(picture) {
  if (!picture.some((element) => element.region === "inner")) return null;
  const outer = picture.filter((element) => element.region === "outer");
  if (outer.length > 1) return `${outer.length} outer figures: the inner figure sits in only one`;
  const [shape] = outer;
  if (shape === void 0) return null;
  if (isSpiral(shape)) return spiralHoldsInnerFigure(shape.type) ? null : `the hole of a ${shape.type} spiral has no room for an inner figure`;
  if (!outerShapeAllowed(shape.type)) return `a ${shape.type} leaves no room for an inner figure`;
  if (shape.fill !== OUTER_FILL) return `a ${shape.fill} outer figure hides the inner figure`;
  return null;
}
function problemsIn({ where, picture }) {
  const problems = [...picture.map(elementProblem), nestingProblem(picture)];
  return problems.flatMap((problem) => problem === null ? [] : [finding("legibility", "error", where, problem)]);
}
function typeDifferences(a, b) {
  if (a.length !== b.length) return null;
  const pairs = a.map((element, index) => [element, b[index]]);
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
var legibility = {
  name: "legibility",
  run: (context) => [...pictures(context).flatMap(problemsIn), ...confusions(context)]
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
  run: (context) => [...overall(context), ...context.layers.flatMap((layer) => withinLayer(context, layer))]
};

// src/checks/noMajority.ts
var noMajority = {
  name: "noMajority",
  run: (context) => context.layers.flatMap((layer) => {
    const counts = /* @__PURE__ */ new Map();
    for (const option of context.puzzle.options) {
      const value = optionValue(option, layer.name);
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    const solution = context.solutionValue(layer);
    const solutionCount = counts.get(solution) ?? 0;
    const wrongCounts2 = [...counts].filter(([value]) => value !== solution).map(([, count]) => count);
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
    (scope) => linesOf(scope).flatMap((line, index) => {
      const pattern = linePattern(feature, lineValues(feature.values, line));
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
  const expected = layers <= 1 ? OPTIONS_FOR_ONE_LAYER : OPTIONS_FOR_MORE_LAYERS;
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
  run: (context) => context.layers.flatMap((layer) => operationProblem(context, layer))
};

// src/checks/realWork.ts
var VISIBLE_LINE_SCOPES = ["row", "column"];
function fullyVisibleLines(context, scope) {
  const { hidden, question } = context.puzzle;
  return linesOf(scope).filter((line) => !isOnLine(line, question) && !hidden.some((position) => isOnLine(line, position)));
}
function judgesSingleLines(rule) {
  const scope = rule.id.scope;
  return VISIBLE_LINE_SCOPES.some((candidate) => candidate === scope) && (rule.form === "line" || rule.symbolic);
}
function excludedByPartlyHiddenLine(context, layer) {
  const intended = context.intendedRule(layer);
  if (intended === void 0) return true;
  const view = context.baseView(layer);
  const budget = intended.descriptionLength + context.margin;
  const consistent = new Set(context.candidatesOf(view).map((candidate) => candidate.rule.key));
  return rulesFor(layer.kind, layer.attribute).some((rule) => {
    if (rule.key === intended.key || rule.descriptionLength > budget || consistent.has(rule.key) || !judgesSingleLines(rule)) return false;
    const scope = VISIBLE_LINE_SCOPES.find((candidate) => candidate === rule.id.scope) ?? "row";
    return fullyVisibleLines(context, scope).some((line) => {
      const unknown = ALL_POSITIONS.filter((position) => !isOnLine(line, position));
      return solveRule(context.puzzle, view, rule, { unknown, firstOnly: true }) !== null;
    });
  });
}
var realWork = {
  name: "realWork",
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
function keptOptions(context, layer, view, candidate) {
  const others = context.layers.filter((other) => other !== layer).map((other) => ({ view: context.baseView(other), allowed: /* @__PURE__ */ new Set([context.solutionValue(other)]) }));
  return eliminate(context.puzzle, [{ view, allowed: candidate.solutions }, ...others]);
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
    (view) => context.candidatesOf(view).filter((candidate) => candidate.rule.toolkit && candidate.rule.difficulty < intended.difficulty).filter((candidate) => !(view.extraDescriptionLength === 0 && sameFunction(layer.kind, candidate.rule, intended))).map((candidate) => ({ view, candidate }))
  );
}
function shortcutsFor(context, layer) {
  const found = /* @__PURE__ */ new Map();
  for (const { view, candidate } of easierCandidates(context, layer)) {
    const kept = keptOptions(context, layer, view, candidate);
    const key = `${view.name}:${kept.join()}`;
    if (kept.includes(context.puzzle.answer) && isBetter(candidate, found.get(key))) found.set(key, { view, candidate, kept });
  }
  return [...found.values()];
}
function hardestLayers(context) {
  const difficulties = context.layers.map((layer) => ({ layer, difficulty: context.intendedRule(layer)?.difficulty }));
  const hardest = Math.max(...difficulties.map(({ difficulty }) => difficulty ?? -Infinity));
  return difficulties.filter(({ difficulty }) => difficulty === hardest).map(({ layer }) => layer);
}
function report(context, shortcut2, stillNeeded) {
  const { view, candidate, kept } = shortcut2;
  const rule = `${candidate.rule.key} (difficulty ${candidate.rule.difficulty})`;
  if (kept.length === 1) {
    const leads = `${rule} alone leads to option ${optionLetter(context.puzzle.answer)}`;
    if (stillNeeded.length === 0) return finding("shortcut", "error", view.name, leads);
    const names = stillNeeded.map((layer) => layer.name).join(" and ");
    return finding("shortcut", "warning", view.name, `${leads}; ${names} still needs the hardest rule`);
  }
  const blockers = kept.filter((index) => index !== context.puzzle.answer).map(optionLetter);
  const verb = blockers.length === 1 ? "blocks" : "block";
  return finding("shortcut", "info", view.name, `${rule} leaves options ${kept.map(optionLetter).join(", ")}; ${blockers.join(", ")} ${verb} the shortcut`);
}
function run(context) {
  const found = context.layers.map((layer) => ({ layer, shortcuts: shortcutsFor(context, layer) }));
  const solvedBelow = new Set(found.filter(({ shortcuts }) => shortcuts.some(({ kept }) => kept.length === 1)).map(({ layer }) => layer));
  const stillNeeded = hardestLayers(context).filter((layer) => !solvedBelow.has(layer));
  return found.flatMap(({ shortcuts }) => shortcuts.map((shortcut2) => report(context, shortcut2, stillNeeded)));
}
var shortcut = {
  name: "shortcut",
  run
};

// src/checks/everyCase.ts
var SYMBOL_FAMILIES = ["symbolSum", "symbolDifference"];
var SIDE_FAMILIES = ["sideSum", "sideDifference"];
var DIRECTIONS = ["row", "column"];
var MAX_COMPLETIONS = 2e6;
var REQUIRED_CASES = [["11"], ["12", "21"], ["22"]];
function fits(table, digits, arrangement) {
  const [first, second, third] = digits;
  if (first === void 0 || second === void 0 || third === void 0) return false;
  for (let place = 0; place < first.length; place++) {
    const target = arrangement.symmetry === null ? place : arrangement.symmetry.permutation[place] ?? place;
    const pair = `${first[place]}${second[place]}`;
    const known = table.get(pair);
    if (known === void 0) table.set(pair, third[target] ?? 0);
    else if (known !== third[target]) return false;
  }
  return true;
}
function isFull(line, unknown) {
  return !line.some((position) => unknown.some((other) => samePosition(other, position)));
}
function questionValues(context, feature, size, arrangement) {
  const { puzzle } = context;
  const digitsOf = (values) => values.map((value) => toDigits(value, size));
  const unknown = unknownPositions(puzzle);
  const lines = linesOf(arrangement.scope);
  const table = /* @__PURE__ */ new Map();
  for (const line of lines.filter((candidate) => isFull(candidate, unknown))) {
    if (!fits(table, digitsOf(lineValues(feature.values, line)), arrangement)) return null;
  }
  const questionLine2 = lines.find((line) => line.some((position) => samePosition(position, puzzle.question)));
  if (questionLine2 === void 0) return null;
  return completions(context, feature, questionLine2, unknown, size, table, arrangement);
}
function completions(context, feature, line, unknown, size, table, arrangement) {
  const open = line.flatMap((position, step) => unknown.some((other) => samePosition(other, position)) ? [step] : []);
  const domain = SYMBOL_BASE ** size;
  const total = domain ** open.length;
  if (total > MAX_COMPLETIONS) throw new SearchTooLargeError(feature.name, "everyCase", total);
  const questionStep = line.findIndex((position) => samePosition(position, context.puzzle.question));
  const found = /* @__PURE__ */ new Set();
  const values = [...lineValues(feature.values, line)];
  for (let index = 0; index < total; index++) {
    open.forEach((step, slot) => values[step] = Math.floor(index / domain ** slot) % domain);
    if (fits(new Map(table), values.map((value) => toDigits(value, size)), arrangement)) found.add(values[questionStep] ?? 0);
  }
  return found;
}
function optionsShowing(context, feature, value) {
  const others = context.layers.filter((layer) => layer.name !== feature.name);
  return context.puzzle.options.flatMap(
    (option, index) => index !== context.puzzle.answer && optionValue(option, feature.name) === value && others.every((layer) => optionValue(option, layer.name) === context.solutionValue(layer)) ? [index] : []
  );
}
function missingCases(context, feature, scope, size) {
  const unknown = unknownPositions(context.puzzle);
  const pairs = /* @__PURE__ */ new Set();
  for (const line of linesOf(scope).filter((candidate) => isFull(candidate, unknown))) {
    const [first, second] = lineValues(feature.values, line).map((value) => toDigits(value, size));
    first?.forEach((digit, place) => pairs.add(`${digit}${second?.[place] ?? 0}`));
  }
  return REQUIRED_CASES.filter((alternatives) => !alternatives.some((pair) => pairs.has(pair))).map((alternatives) => {
    const [a, b] = [...alternatives[0] ?? ""];
    return finding("everyCase", "error", feature.name, `the full ${scope}s never show ${a} + ${b}`);
  });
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
function describe2(arrangement) {
  return `${arrangement.scope}s${arrangement.symmetry === null ? "" : `, then ${arrangement.symmetry.name}`}`;
}
function sideCases(context, feature) {
  const intended = context.intendedRule(feature);
  if (feature.kind.type !== "sides" || intended === void 0 || intended.form !== "line") return [];
  if (!SIDE_FAMILIES.includes(intended.id.family)) return [];
  const unknown = unknownPositions(context.puzzle);
  const cancels = linesOf(intended.scope).filter((line) => isFull(line, unknown)).some((line) => {
    const [first = 0, second = 0, third = 0] = lineValues(feature.values, line);
    return Math.abs(third) < Math.abs(first) + Math.abs(second);
  });
  return cancels ? [] : [finding("everyCase", "error", feature.name, `the full ${intended.scope}s never show elements canceling`)];
}
function checkFeature2(context, feature) {
  const intended = context.intendedRule(feature);
  if (feature.kind.type === "sides") return sideCases(context, feature);
  if (feature.kind.type !== "symbols" || intended === void 0 || intended.form !== "line") return [];
  if (!SYMBOL_FAMILIES.includes(intended.id.family)) return [];
  const size = layoutOf(feature.kind.layout).size;
  const truth = context.solutionValue(feature);
  const post = intended.id.params["post"];
  const findings = [...missingCases(context, feature, intended.scope, size)];
  for (const arrangement of arrangementsOf(feature, intended.scope)) {
    const values = questionValues(context, feature, size, arrangement);
    if (values === null) continue;
    const isIntended = arrangement.scope === intended.scope && arrangement.symmetry?.name === symmetryOfPost(post);
    for (const value of values) {
      if (value === truth) continue;
      const reached = optionsShowing(context, feature, value);
      const shown = reached.length === 0 ? "" : ` (option ${reached.map(optionLetter).join(", ")})`;
      if (isIntended) findings.push(finding("everyCase", "error", feature.name, `the full ${describe2(arrangement)} leave a case open: the "?" could also be ${formatValue(feature.kind, value)}${shown}`));
      else if (reached.length > 0) findings.push(finding("everyCase", "error", feature.name, `a table per place fitting the full ${describe2(arrangement)} leads to ${formatValue(feature.kind, value)}${shown}`));
    }
  }
  return findings;
}
var everyCase = {
  name: "everyCase",
  run: (context) => context.layers.flatMap((feature) => checkFeature2(context, feature))
};

// src/checks/uniqueSolution.ts
function alternativesFor(context, feature, intendedKey, budget) {
  const found = /* @__PURE__ */ new Map();
  for (const view of context.viewsOfFeature(feature)) {
    const truth = context.truthOf(view);
    for (const candidate of context.candidatesOf(view)) {
      const isIntended = view.extraDescriptionLength === 0 && candidate.rule.key === intendedKey;
      if (isIntended || candidate.descriptionLength > budget) continue;
      for (const value of candidate.solutions) {
        const key = `${view.name}=${value}`;
        const known = found.get(key);
        if (value !== truth && (known === void 0 || candidate.descriptionLength < known.candidate.descriptionLength)) found.set(key, { view, value, candidate });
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
  const { view, value, candidate } = alternative;
  const reached = optionsReached(context, alternative);
  const gives = `${candidate.rule.key} gives ${formatValue(view.kind, value)} instead of ${formatValue(view.kind, context.truthOf(view))}`;
  const length = `description length ${candidate.descriptionLength}, budget ${budget}`;
  if (reached.length === 0) return finding("uniqueSolution", "warning", view.name, `${gives} (${length}); no option shows it`);
  return finding("uniqueSolution", "error", view.name, `${gives} (${length}) and leads to option ${reached.map(optionLetter).join(", ")}`);
}
function checkFeature3(context, feature) {
  const intended = context.intendedRule(feature);
  if (intended === void 0) return [];
  const budget = intended.descriptionLength + context.margin;
  return alternativesFor(context, feature, intended.key, budget).map((alternative) => report2(context, alternative, budget));
}
var uniqueSolution = {
  name: "uniqueSolution",
  run: (context) => context.ruled.flatMap((feature) => checkFeature3(context, feature))
};

// src/checks/index.ts
var CHECKS = [
  bounds,
  legibility,
  intendedRule,
  uniqueSolution,
  options,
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
  everyCase
];
function runChecks(puzzle, margin) {
  return runChecksIn(createContext(puzzle, margin));
}
function runChecksIn(context) {
  return CHECKS.flatMap((check) => {
    try {
      return check.run(context);
    } catch (error) {
      if (error instanceof SearchTooLargeError) return [finding(check.name, "error", null, error.message)];
      throw error;
    }
  });
}

// src/generator/constraints.ts
var INVERSE_PROBLEMS_FROM_LEVEL = 7;
var LAST_STEP = 2;
function allowsQuestionAt(rule, position, level) {
  if (rule.form === "matrix" || rule.operation === "none") return true;
  if (positionInLine(rule.scope, position) === LAST_STEP) return true;
  return rule.operation === "invertible" && level >= INVERSE_PROBLEMS_FROM_LEVEL;
}
function questionPositions(rules, level) {
  return ALL_POSITIONS.filter((position) => rules.every((rule) => allowsQuestionAt(rule, position, level)));
}
function operationLines(rules, question) {
  return rules.flatMap((rule) => {
    const needsLine = rule.form === "line" ? rule.operation !== "none" : rule.id.family === "distributeThree";
    if (!needsLine || rule.id.scope === "matrix") return [];
    return [lineAt(rule.id.scope, positionOnLine(rule.id.scope, question))];
  });
}
function positionOnLine(scope, question) {
  if (scope === "row") return question.row;
  if (scope === "column") return question.column;
  return 0;
}
function hiddenPositions(rules, question, placement) {
  const blocked = operationLines(rules, question);
  return ALL_POSITIONS.filter((position) => {
    if (samePosition(position, question)) return false;
    if (blocked.some((line) => isOnLine(line, position))) return false;
    const sharesLine2 = position.row === question.row || position.column === question.column;
    if (placement === "sharesLine") return sharesLine2;
    if (placement === "offLine") return !sharesLine2;
    return true;
  });
}
function needsVisiblePlaces(id) {
  if (id.family === "inversion") return true;
  if (id.family !== "setOperation") return false;
  const { op, post } = id.params;
  return typeof op === "string" && fillsEmptyPlaces(op) || post === "complement";
}

// src/generator/pools.ts
var COUNT_PLACES_NOISE = "countPlaces";
var LINE_STYLE_NOISE = "lineStyle";
var MIN_NOISE_LINE_STYLES = 2;
var STROKE_WIDTHS = ["thin", "medium", "thick"];
var BASE_STROKE_WIDTH = STROKE_WIDTHS[1];
var FILLS = ["black", "white", "gray"];
var CORNER_SHAPES = ["circle", "teardrop", "lens", "triangle", "square", "pentagon", "hexagon", "heptagon", "octagon"];
var BASE_SHAPES = ["circle", "teardrop", "lens", "triangle"];
var LAYOUTS2 = PLACE_LAYOUT_NAMES;
var SIZE_GRADES = 4;
var ROTATION_STEPS = 8;
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}
function distinctRotations(type) {
  const corners = CORNER_SHAPES.indexOf(type);
  if (corners < 0) throw new RangeError(`No rotations known for shape ${type}; a shape off the corner scale needs its own count`);
  if (corners === 0) return 1;
  return ROTATION_STEPS / gcd(ROTATION_STEPS, corners);
}
var NOISE_KINDS = [
  { name: "rotationPerShape", carrier: "rotation", rotation: true, needs: null, kind: { type: "cyclic", size: 8 }, attribute: "rotation" },
  { name: "rotationPerField", carrier: "rotation", rotation: true, needs: null, kind: { type: "cyclic", size: 8 }, attribute: "rotation" },
  { name: "size", carrier: "size", rotation: false, needs: null, kind: { type: "ordinal", min: 1, max: SIZE_GRADES }, attribute: null },
  { name: "type", carrier: "type", rotation: false, needs: null, kind: { type: "nominal", values: BASE_SHAPES }, attribute: null },
  { name: "sectorPosition", carrier: null, rotation: false, needs: "sectors", kind: { type: "cyclic", size: 8 }, attribute: null },
  // Its values are the styles every element of the puzzle has room for (blueprint.fittingLineStyles), not this list.
  { name: LINE_STYLE_NOISE, carrier: "lineStyle", rotation: false, needs: null, kind: { type: "nominal", values: [] }, attribute: null },
  { name: COUNT_PLACES_NOISE, carrier: null, rotation: false, needs: "count", kind: { type: "nominal", values: SCATTERS.map((_order, index) => `scatter${index + 1}`) }, attribute: null }
];

// src/generator/carriers.ts
var UNORDERED = ["constant", "latin", "distributeThree", "allDifferent"];
var PROGRESSION2 = ["progression", "variableStep", "stepByLine", "sequence"];
var ARITHMETIC2 = ["linear", "absoluteDifference", "constantSum"];
var PLACE_FAMILIES = ["constant", "setOperation", "inversion", "symmetryStep"];
var NO_STYLE_LIMIT = 0;
var SHAPE = "shape";
var ROTATION = "rotation";
var PLACEMENT = "placement";
var MIN_STYLES_FOR_RULE = 3;
var COUNT_LAYOUT = "grid3x3";
var INNER_COUNT_LAYOUT = "grid2x2";
var COUNT_LAYOUTS = [COUNT_LAYOUT, INNER_COUNT_LAYOUT];
var SIDE_CAPACITY = 4;
function carrier(fields) {
  return { minLineStyles: NO_STYLE_LIMIT, counted: false, shapeFeature: true, canBeEmpty: false, writes: fields.name, ...fields };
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
  carrier({ name: "count", writes: PLACEMENT, kindOf: ({ layout }) => ({ type: "ordinal", min: 1, max: layoutOf(layout ?? COUNT_LAYOUT).size }), attribute: null, families: [...UNORDERED, ...PROGRESSION2, ...ARITHMETIC2], maxStep: 3 }),
  carrier({ name: "sectors", kindOf: ordinal(0, 8), attribute: null, families: [...UNORDERED, ...PROGRESSION2, ...ARITHMETIC2], maxStep: 3 }),
  carrier({ name: "corners", writes: SHAPE, kindOf: ordinal(0, 8), attribute: "corners", families: ["constant", ...PROGRESSION2], maxStep: 3, counted: true }),
  carrier({ name: ROTATION, kindOf: () => ({ type: "cyclic", size: 8 }), attribute: "rotation", families: ["constant", "progression"], maxStep: 3 }),
  carrier({ name: "position", writes: PLACEMENT, kindOf: () => ({ type: "cyclic", size: 8 }), attribute: null, families: [...UNORDERED, ...PROGRESSION2], maxStep: 3 }),
  carrier({ name: "spiral", writes: SHAPE, kindOf: ordinal(1, 12), attribute: "spiral", families: ["progression"], maxStep: 2, counted: true }),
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
  if (LAYOUT_CARRIERS.includes(carrier2.name)) return LAYOUTS2;
  return carrier2.name === "count" ? COUNT_LAYOUTS : [null];
}
function carrierNamed(name) {
  return CARRIERS.find((candidate) => candidate.name === name);
}

// src/generator/candidates.ts
var MAX_DRAWN_RULE_LEVEL = 9;
var EMPTY_FAMILIES = ["latin", "distributeThree"];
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
function candidatesInGroup(level, lineStyles, group) {
  const key = `${level}:${lineStyles.length}:${group}`;
  const known = groupCache.get(key);
  if (known !== void 0) return known;
  const found = candidatesAt(level, lineStyles).filter((candidate) => inGroup(candidate.rule, group));
  groupCache.set(key, found);
  return found;
}
function candidatesAt(level, lineStyles) {
  const key = `${level}:${lineStyles.length}`;
  const known = cache.get(key);
  if (known !== void 0) return known;
  const found = CARRIERS.filter((carrier2) => lineStyles.length >= carrier2.minLineStyles).flatMap(
    (carrier2) => variantsOf(carrier2).flatMap(({ layout, withEmpty }) => {
      const kind = carrier2.kindOf({ lineStyles, layout, withEmpty });
      return rulesFor(kind, carrier2.attribute).filter((rule) => rule.toolkit && rule.level <= Math.min(level, MAX_DRAWN_RULE_LEVEL)).filter((rule) => carrier2.families.includes(rule.id.family) && stepSize(rule) <= carrier2.maxStep && fitsScale(rule, kind)).filter((rule) => !withEmpty || EMPTY_FAMILIES.includes(rule.id.family)).map((rule) => ({ carrier: carrier2, layout, withEmpty, rule }));
    })
  );
  cache.set(key, found);
  return found;
}

// src/scene.ts
var REGION_DIRECTIONS = ["topToBottom", "leftToRight"];
var PLACE_DISPLAYS = ["guideLines", "faintDots"];

// src/generator/pins.ts
var MAX_LAYERS = 3;
var ALL_LINE_STYLES = lineStylesAt(MAX_LEVEL);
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
  const at = text.lastIndexOf("@");
  if (at < 0) fail(`${pin}: expected "<rule id>@<carrier>"`);
  const id = text.slice(0, at);
  const [carrierName = "", option] = text.slice(at + 1).split(":");
  const carrier2 = carrierNamed(carrierName) ?? fail(`${pin}: unknown carrier "${carrierName}"; carriers: ${CARRIERS.map((entry) => entry.name).join(", ")}`);
  const withEmpty = option === EMPTY_VALUE;
  if (withEmpty && !carrier2.canBeEmpty) fail(`${pin}: carrier ${carrier2.name} has no empty value`);
  const allowed = layoutsOf(carrier2);
  if (option !== void 0 && !withEmpty && !(isLayoutName(option) && allowed.includes(option))) fail(`${pin}: unknown option "${option}" for carrier ${carrier2.name}`);
  const layouts = isLayoutName(option) ? [option] : allowed;
  for (const layout of layouts) {
    const kind = carrier2.kindOf({ lineStyles: ALL_LINE_STYLES, layout, withEmpty });
    let rule;
    try {
      rule = findRule(kind, id, carrier2.attribute);
    } catch (error) {
      fail(`${pin}: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (rule === void 0) continue;
    if (!carrier2.families.includes(rule.id.family)) fail(`${pin}: carrier ${carrier2.name} cannot carry ${rule.id.family}`);
    return { carrier: carrier2, layout, withEmpty, rule };
  }
  return fail(`${pin}: no rule ${id} on carrier ${carrier2.name}`);
}
function parsePins(raw) {
  if (raw.layers.length > MAX_LAYERS) fail(`At most ${MAX_LAYERS} --layer pins, got ${raw.layers.length}`);
  const question = raw.question === void 0 ? void 0 : parsePosition(raw.question, `--question "${raw.question}"`);
  const hidden = raw.hidden === void 0 ? void 0 : raw.hidden === "none" ? null : parsePosition(raw.hidden, `--hidden "${raw.hidden}"`);
  const fillOrder = raw.fillOrder === void 0 ? void 0 : parseFillOrder(raw.fillOrder);
  if (raw.lineStyle !== void 0 && !ALL_LINE_STYLES.includes(raw.lineStyle)) fail(`--line-style "${raw.lineStyle}": unknown; use ${ALL_LINE_STYLES.join(", ")}`);
  return {
    layers: raw.layers.map((text) => ({ candidate: resolveLayer(text) })),
    ...question === void 0 ? {} : { question },
    ...hidden === void 0 ? {} : { hidden },
    ...fillOrder === void 0 ? {} : { fillOrder },
    ...raw.lineStyle === void 0 ? {} : { lineStyle: raw.lineStyle },
    ...raw.regions === void 0 ? {} : { regions: parseRegions(raw.regions) },
    ...raw.separation === void 0 ? {} : { separation: parseSeparation(raw.separation) },
    ...raw.division === void 0 ? {} : { division: parseDivision(raw.division) }
  };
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
  return isCountPlacement(text) ? text : fail(`--fill-order "${text}": unknown; use ${COUNT_PLACEMENTS.join(", ")}`);
}
function levelOfPins(pins) {
  const levels = pins.layers.map((layer) => layer.candidate.rule.level);
  const highest = Math.max(...levels);
  return isLevel(highest) ? highest : void 0;
}
function checkPins(pins, level) {
  const rules = pins.layers.map((layer) => layer.candidate.rule);
  const carriers = pins.layers.filter((layer) => layer.candidate.carrier.shapeFeature).map((layer) => layer.candidate.carrier.name);
  const repeated = carriers.find((name, index) => carriers.indexOf(name) !== index);
  if (repeated !== void 0) fail(`--layer: carrier ${repeated} is pinned twice; a feature carries one rule`);
  const { question, hidden } = pins;
  if (question !== void 0) {
    const blocking2 = rules.find((rule) => !allowsQuestionAt(rule, question, level));
    if (blocking2 !== void 0) fail(`--question ${question.row},${question.column}: ${blocking2.key} cannot be solved for that field on level ${level}`);
  }
  if (question !== void 0 && hidden !== void 0 && hidden !== null && samePosition(question, hidden)) fail("--hidden is the same field as --question");
}

// src/generator/scene.ts
var DEGREES_PER_STEP = 45;
var SPIRAL_TYPES = Object.keys(SPIRAL_MAX_STROKES);
var ORIENTED_SHAPES = BASE_SHAPES.filter((type) => distinctRotations(type) === ROTATION_STEPS);
var OUTER_ORIENTED_SHAPES = OUTER_SHAPES.filter((type) => distinctRotations(type) === ROTATION_STEPS);
var SYMBOL_FILLS = ["black", "white"];
var NO_DIVISION = "horizontal";
var MARGIN = 5;
var USABLE = 90;
var SMALLEST_GRADE_SHARE = 0.4;
var LARGEST_GRADE_SHARE = 0.9;
var DEFAULT_DIRECTION = "topToBottom";
var PLACE_CARRIERS = ["places", "symbols"];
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
var RING_PLACES = "ring8";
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
var SIZE_GRADES_FROM_BASE = Array.from({ length: SIZE_GRADES - BASE_GRADE + 1 }, (_unused, index) => BASE_GRADE + index);
function regionsOf(arrangement, count) {
  if (arrangement === "nesting") return ["outer", "inner"];
  if (arrangement !== "separate") return Array.from({ length: count }, () => "whole");
  return count === 2 ? ["start", "end"] : ["start", "middle", "end"];
}
function figureIndex(arrangement, layer) {
  return arrangement === "bundle" || arrangement === "single" ? 0 : layer;
}
function figureIn(region, base, grade) {
  if (region === "outer") return { ...base, region, type: base.outerType, fill: OUTER_FILL, size: OUTER_GRADE };
  return { ...base, region, size: grade };
}
function nominalName(kind, value) {
  return formatValue(kind, value);
}
function applyValue(figure, layer, kind, value) {
  switch (layer.carrier) {
    case "type":
      figure.type = nominalName(kind, value);
      break;
    case "fill":
      figure.fill = nominalName(kind, value);
      break;
    case "lineStyle":
      figure.lineStyle = nominalName(kind, value);
      break;
    case "strokeWidth":
      figure.strokeWidth = STROKE_WIDTHS[value - 1] ?? STROKE_WIDTHS[0];
      break;
    case "size":
      figure.size = value;
      break;
    case "count": {
      const layout = layer.layout ?? COUNT_LAYOUT;
      figure.places = { layout, indexes: placesOf(layer.placement ?? DICE_PLACEMENT, value, gridSide(layout)) };
      figure.counted = true;
      break;
    }
    case "sectors":
      figure.sectors = value;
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
      figure.strokes = value;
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
function applyNoise(figures, noise2, kind, value) {
  if (noise2 === null || kind === void 0) return;
  for (const figure of figures.filter((each) => !each.dots)) {
    if (noise2 === "rotationPerShape" || noise2 === "rotationPerField") figure.rotation = value * DEGREES_PER_STEP;
    else if (noise2 === "size" && figure.region !== "outer") figure.size = value;
    else if (noise2 === "type" && figure.region !== "outer") figure.type = formatValue(kind, value);
    else if (noise2 === LINE_STYLE_NOISE) figure.lineStyle = formatValue(kind, value);
    else if (noise2 === "sectorPosition") figure.sectorStart = value;
    else if (noise2 === COUNT_PLACES_NOISE && figure.counted && figure.places !== null) figure.places = { ...figure.places, indexes: scatteredPlaces(value, figure.places.indexes.length, gridSide(figure.places.layout)) };
  }
}
function symbolFill(figure, index) {
  const digit = figure.symbols?.[index];
  return digit === void 0 ? {} : { fill: SYMBOL_FILLS[digit - 1] ?? figure.fill };
}
function asDot(figure) {
  return { ...figure, type: DOT, size: DOT_GRADE, fill: DOT_FILL, lineStyle: "solid", strokeWidth: STROKE_WIDTHS[0], rotation: 0, sectors: 0 };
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
    ...figure.sectors > 0 ? { sectors: figure.sectors, sectorStart: figure.sectorStart } : {},
    ...figure.strokes > 0 ? { strokes: figure.strokes } : {}
  };
  if (figure.places !== null) {
    const { layout, indexes } = figure.places;
    const { centers: centers2, size: size2 } = placesIn(box, layoutOf(layout));
    return indexes.map((index) => ({ ...base, ...symbolFill(figure, index), place: `${layout}:${index}`, center: centers2[index] ?? [0, 0], radius: radiusIn(figure, size2) }));
  }
  const { centers, size } = placesIn(box, MIDDLE);
  return centers.map((center) => ({ ...base, place: null, center, radius: radiusIn(figure, size) }));
}
function radiusIn(figure, place) {
  return figure.strokes > 0 ? px(place / 2) : radiusOf(figure.size, place);
}
function innerBox(outer, mostStrokes2) {
  const shape = outer[0];
  if (shape === void 0) return WHOLE;
  const hole = shape.strokes === void 0 ? null : spiralHoleRadius(shape.type, shape.radius, mostStrokes2, spiralGap([shape.lineStyle]));
  return boxAround(shape.center, hole === null ? 2 * shape.radius * INNER_SHARE : 2 * spiralInnerRoom(hole));
}
function boxAround(center, side) {
  return { x: center[0] - side / 2, y: center[1] - side / 2, width: side, height: side };
}
function pictureOf(puzzle, blueprint, base, valueOf) {
  const layers = blueprint.layers.map((_layer, index) => puzzle.features[index]).filter((feature) => feature !== void 0);
  const regions = regionsOf(blueprint.arrangement, layers.length);
  const figures = [];
  for (const [index, feature] of layers.entries()) {
    const slot = figureIndex(blueprint.arrangement, index);
    const layer = blueprint.layers[index];
    figures[slot] ??= figureIn(regions[slot] ?? "whole", base, layer?.baseGrade ?? BASE_GRADE);
    const figure = figures[slot];
    if (figure === void 0 || layer === void 0) continue;
    applyValue(figure, layer, feature.kind, valueOf(feature.name));
    if (layer.dots) figure.dots = true;
  }
  const noise2 = puzzle.features.find((feature) => feature.role === "noise");
  applyNoise(figures, blueprint.noise, noise2?.kind, noise2 === void 0 ? 0 : valueOf(noise2.name));
  const count = regions.filter(isBand).length;
  const drawn = [];
  for (const figure of figures) {
    const box = figure.region === "inner" ? innerBox(drawn.filter((element) => element.region === "outer"), figure.mostStrokes) : boxOf(figure.region, count, blueprint.regions ?? DEFAULT_DIRECTION);
    drawn.push(...elementsOf(figure, box));
  }
  return drawn;
}
function figureMates(room, layer) {
  return room.layers.filter((_other, other) => figureIndex(room.arrangement, other) === figureIndex(room.arrangement, layer));
}
function regionOfLayer(room, layer) {
  return regionsOf(room.arrangement, room.layers.length)[figureIndex(room.arrangement, layer)] ?? "whole";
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
    if (layout !== null) return layoutOf(layout);
  }
  return MIDDLE;
}
function smallestBoxOf(room, layer) {
  const region = regionOfLayer(room, layer);
  if (region !== "inner") return boxOf(region, regionsOf(room.arrangement, room.layers.length).filter(isBand).length, room.regions ?? DEFAULT_DIRECTION);
  const center = [MARGIN + USABLE / 2, MARGIN + USABLE / 2];
  if (room.layers[0]?.carrier === "spiral") return boxAround(center, 2 * spiralInnerRoom(smallestSpiralHole(USABLE / 2)));
  return innerBox([{ center, radius: radiusOf(OUTER_GRADE, USABLE), type: "", lineStyle: COUNTED_LINE_STYLE }], 0);
}
function smallestSpiralHole(outerRadius) {
  const holes = SPIRAL_TYPES.filter(spiralHoldsInnerFigure).map((type) => spiralHoleRadius(type, outerRadius, SPIRAL_MAX_STROKES[type] ?? 0, spiralGap([COUNTED_LINE_STYLE])));
  return Math.min(...holes);
}
function smallestRadius(room, layer) {
  return radiusOf(smallestGrade(room, layer), placesIn(smallestBoxOf(room, layer), placesOfFigure(room, layer)).size);
}
function placesPerSide(layout) {
  return layoutOf(layout).size / 2;
}
function gridSide(layout) {
  return Math.sqrt(layoutOf(layout).size);
}
function isBand(region) {
  return region === "start" || region === "middle" || region === "end";
}
function rotates(blueprint) {
  return blueprint.layers.some((layer) => layer.carrier === ROTATION) || NOISE_KINDS.some((kind) => kind.rotation && kind.name === blueprint.noise);
}
function drawBaseFigure(random, blueprint) {
  return {
    region: "whole",
    type: random.pick(rotates(blueprint) ? ORIENTED_SHAPES : BASE_SHAPES),
    size: BASE_GRADE,
    fill: random.pick(FILLS),
    lineStyle: blueprint.lineStyle,
    strokeWidth: BASE_STROKE_WIDTH,
    rotation: 0,
    sectors: 0,
    sectorStart: 0,
    strokes: 0,
    spiralType: "",
    mostStrokes: 0,
    sidesLayout: SIDE_LAYOUTS[blueprint.division ?? NO_DIVISION],
    outerType: "",
    empty: false,
    counted: false,
    dots: false,
    places: null,
    symbols: null
  };
}
function spiralTypeFor(type, mostStrokes2) {
  const fitting = SPIRAL_TYPES.filter((spiral) => (SPIRAL_MAX_STROKES[spiral] ?? 0) >= mostStrokes2);
  return [type, "square"].find((spiral) => fitting.includes(spiral)) ?? fitting[0] ?? type;
}
function mostStrokes(blueprint, puzzle) {
  const spirals = puzzle.features.filter((_feature, index) => blueprint.layers[index]?.carrier === "spiral");
  return Math.max(0, ...spirals.flatMap((feature) => [...feature.values.flat(), ...puzzle.options.map((option) => option.get(feature.name) ?? 0)]));
}
function drawScene(random, blueprint, puzzle) {
  const drawn = drawBaseFigure(random, blueprint);
  const outerType = blueprint.arrangement === "nesting" ? random.pick(rotates(blueprint) ? OUTER_ORIENTED_SHAPES : OUTER_SHAPES) : "";
  const most = mostStrokes(blueprint, puzzle);
  const base = { ...drawn, outerType, spiralType: spiralTypeFor(drawn.type, most), mostStrokes: most };
  const featureByName = new Map(puzzle.features.map((feature) => [feature.name, feature]));
  const fieldPicture = (position) => {
    if (samePosition(position, puzzle.question) || puzzle.hidden.some((hidden) => samePosition(hidden, position))) return null;
    return pictureOf(puzzle, blueprint, base, (name) => {
      const feature = featureByName.get(name);
      return feature === void 0 ? 0 : valueAt(feature.values, position);
    });
  };
  const optionPicture = (option) => pictureOf(puzzle, blueprint, base, (name) => option.get(name) ?? 0);
  const rows = [0, 1, 2].map((row) => ALL_POSITIONS.filter((position) => position.row === row).map(fieldPicture));
  return { fields: rows, options: puzzle.options.map(optionPicture), separations: separationsOf(blueprint) };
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
  const regions = regionsOf(blueprint.arrangement, blueprint.layers.length);
  const region = regions[figureIndex(blueprint.arrangement, layer)] ?? "whole";
  return { region, box: boxOf(region, regions.filter(isBand).length, blueprint.regions ?? DEFAULT_DIRECTION) };
}
function separationsOf(blueprint) {
  const separations = [];
  for (const [index, layer] of blueprint.layers.entries()) {
    const { region, box } = layerBox(blueprint, index);
    if (layer.carrier === "sides") {
      const [from, to] = dividingLine(box, blueprint.division ?? NO_DIVISION);
      separations.push({ kind: "line", region, from, to });
    } else if (layer.layout !== null && blueprint.placesShownBy !== null && PLACE_CARRIERS.includes(layer.carrier) && needsVisiblePlaces(parseRuleId(layer.rule))) {
      const { layout } = layer;
      const shown = separations.some((other) => other.kind !== "line" && other.region === region && other.layout === layout);
      const { centers } = placesIn(box, layoutOf(layout));
      if (shown) continue;
      separations.push(blueprint.placesShownBy === "faintDots" ? { kind: "faintDots", region, layout, centers } : { kind: "guideLines", region, layout, lines: guideLinesThrough(centers) });
    }
  }
  return separations;
}

// src/generator/structures.ts
var STRUCTURES = [
  { name: "secondLayer", level: 3 },
  { name: "differentDirections", level: 4 },
  { name: "featureBundle", level: 4 },
  { name: "nesting", level: 6 },
  { name: "overlay", level: 7 }
];
var ARRANGEMENT_LEVELS = { separate: 3, bundle: 4, nesting: 6, overlay: 7 };
var FORCED_ARRANGEMENT = {
  secondLayer: "separate",
  featureBundle: "bundle",
  nesting: "nesting",
  overlay: "overlay"
};
var THREE_FEATURE_BUNDLE_FROM_LEVEL = 6;

// src/generator/blueprint.ts
var MAX_ATTEMPTS = 200;
var MAX_VALUES_ON_SHARED_LINE = 64;
var MAX_LAYERS2 = 3;
var DICE_CHANCE = 0.5;
var SPIRAL = "spiral";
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
    dots: false,
    baseGrade: BASE_GRADE
  };
}
function withCountDots(room) {
  return room.layers.map((layer, index) => layer.carrier === "count" && countAsDots(smallestRadius(room, index)) ? { ...layer, dots: true } : layer);
}
function withPlacement(attempt, layer, pinned) {
  if (layer.carrier !== "count") return layer;
  const { random, level } = attempt;
  const fillOnly = layer.layout === INNER_COUNT_LAYOUT;
  const placement = pinned ?? (!fillOnly && (level < FILL_ORDER_FROM_LEVEL || random.chance(DICE_CHANCE)) ? DICE_PLACEMENT : random.pick(FILL_ORDERS));
  return { ...layer, placement };
}
function fittingLineStyles(attempt, room) {
  const { layers } = room;
  if (layers.some((layer) => layer.carrier === "lineStyle")) return [SOLID3];
  if (layers.some((layer) => carrierNamed(layer.carrier)?.counted)) return [COUNTED_LINE_STYLE];
  const drawn = layers.flatMap((layer, index) => layer.dots ? [] : [smallestRadius(room, index)]);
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
    sectors: carriers.includes("sectors") ? 1 : 0
  });
  return Math.max(...styles.map(worst));
}
function baseGradeOf(attempt, room, layer) {
  const { dots, carrier: carrier2 } = room.layers[layer] ?? { dots: false, carrier: "" };
  return dots || carrier2 === SPIRAL ? BASE_GRADE : legibleBaseGrade(room, layer, figureMinimum(attempt, room, layer));
}
function withBaseGrades(attempt, room) {
  const grades = room.layers.map((_layer, index) => baseGradeOf(attempt, room, index));
  if (grades.includes(null)) return void 0;
  return room.layers.map((layer, index) => ({ ...layer, baseGrade: grades[index] ?? BASE_GRADE }));
}
function fittingRegions(attempt, room) {
  const limits = (layer) => layer.carrier !== "count";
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
  if (noise2 === COUNT_PLACES_NOISE) return layers.some((layer) => layer.carrier === "count" && !layer.dots);
  return noise2 === null || layers.some((layer) => !layer.dots);
}
function spiralKeepsFullSize(arrangement, layers) {
  const carriers = layers.map((layer) => layer.carrier);
  if (arrangement === "nesting") return !(carriers[0] === SPIRAL && carriers[1] === "count");
  return arrangement !== "bundle" || !(carriers.includes(SPIRAL) && carriers.includes("size"));
}
function noveltiesAt(level, drawable) {
  return [
    ...newGroups(level).filter(drawable).map((name) => ({ kind: "rule", name })),
    ...STRUCTURES.filter((structure) => structure.level === level).map((structure) => ({ kind: "structure", name: structure.name }))
  ];
}
function changesRotatedShape(a, b) {
  return a.name === ROTATION && b.writes === SHAPE || b.name === ROTATION && a.writes === SHAPE;
}
var OUTER_FIXED = ["count", "position", "fill", "size", "type", "corners"];
function fitsArrangement(arrangement, chosen, candidate) {
  const { carrier: carrier2 } = candidate;
  const inner = arrangement === "nesting" && chosen.length === 1;
  if (carrier2.name === "count" && candidate.layout === INNER_COUNT_LAYOUT !== inner) return false;
  if (arrangement === "nesting" && chosen.length === 0 && OUTER_FIXED.includes(carrier2.name)) return false;
  if (inner && carrier2.name === "position") return false;
  if (arrangement === "bundle" || arrangement === "nesting") {
    if (!carrier2.shapeFeature || chosen.some((other) => other.carrier.writes === carrier2.writes)) return false;
    if (arrangement === "bundle" && chosen.some((other) => changesRotatedShape(other.carrier, carrier2))) return false;
    const mixesCountAndStyle = chosen.some((other) => other.carrier.counted && carrier2.name === "lineStyle" || carrier2.counted && other.carrier.name === "lineStyle");
    return arrangement === "nesting" || !mixesCountAndStyle;
  }
  if (arrangement === "overlay") return !carrier2.shapeFeature && chosen.every((other) => other.layout === candidate.layout);
  return carrier2.shapeFeature ? chosen.every((other) => other.carrier.name !== carrier2.name) : true;
}
function fitsDirection(level, novelty, chosen, candidate) {
  const first = chosen[0];
  if (first === void 0) return true;
  if (level === 3) return first.rule.id.scope === candidate.rule.id.scope;
  if (novelty?.name === "differentDirections") return chosen.every((other) => other.rule.id.scope !== candidate.rule.id.scope);
  return true;
}
function drawLayer(attempt, group, arrangement, novelty, chosen) {
  const { random, avoid, level } = attempt;
  const fits2 = attempt.poolOf(group).filter(
    (candidate) => !avoid.types?.has(candidate.rule.type) && fitsArrangement(arrangement, chosen, candidate) && fitsDirection(level, novelty, chosen, candidate)
  );
  if (fits2.length === 0) return void 0;
  const family = random.pick([...new Set(fits2.map((candidate) => candidate.rule.id.family))]);
  const ofFamily = fits2.filter((candidate) => candidate.rule.id.family === family);
  const carrier2 = random.pick([...new Set(ofFamily.map((candidate) => candidate.carrier.name))]);
  return random.pick(ofFamily.filter((candidate) => candidate.carrier.name === carrier2));
}
function pickArrangement(attempt, novelty) {
  const forced = novelty?.kind === "structure" ? FORCED_ARRANGEMENT[novelty.name] : void 0;
  if (forced !== void 0) return forced;
  if (attempt.draw.layers === 1) return "single";
  const unlocked = Object.keys(ARRANGEMENT_LEVELS).filter((name) => ARRANGEMENT_LEVELS[name] <= attempt.level);
  return attempt.random.pick(unlocked);
}
function layerCount(attempt, arrangement) {
  const { random, level, draw } = attempt;
  if (arrangement === "bundle" && level >= THREE_FEATURE_BUNDLE_FROM_LEVEL && draw.layers < MAX_LAYERS2) return random.pick([draw.layers, MAX_LAYERS2]);
  return draw.layers;
}
function hasCandidate(attempt, group) {
  return attempt.poolOf(group).some((candidate) => !attempt.avoid.types?.has(candidate.rule.type));
}
function earlierGroupsOf(attempt) {
  return earlierGroups(attempt.level).filter((group) => hasCandidate(attempt, group));
}
function drawLayers(attempt, novelty, arrangement, count) {
  const { random } = attempt;
  const chosen = [];
  if (novelty?.kind === "rule") {
    const first = drawLayer(attempt, novelty.name, arrangement, novelty, chosen);
    if (first === void 0) return void 0;
    chosen.push(first);
  }
  const earlier = earlierGroupsOf(attempt);
  if (chosen.length < count && earlier.length === 0) return void 0;
  while (chosen.length < count) {
    const group = random.pick(earlier);
    const next = drawLayer(attempt, group, arrangement, novelty, chosen);
    if (next === void 0) return void 0;
    chosen.push(next);
  }
  return chosen;
}
function drawQuestion(attempt, rules, pinned, hidden) {
  const { random, level, avoid } = attempt;
  const allowed = questionPositions(rules, level).filter((position) => hidden === void 0 || hidden === null || !samePosition(position, hidden));
  const weighted = allowed.filter((position) => fieldWeight(level, fieldClass(position)) > 0);
  const pool = weighted.length > 0 || !pinned ? weighted : allowed;
  const fresh = pool.filter((position) => avoid.question === void 0 || !samePosition(position, avoid.question));
  const candidates2 = fresh.length > 0 ? fresh : pool;
  if (candidates2.length === 0) return void 0;
  return random.pickWeighted(candidates2, (position) => pinned && weighted.length === 0 ? 1 : fieldWeight(level, fieldClass(position)));
}
function drawNoise(attempt, candidates2, lineStyles) {
  const used = new Set(candidates2.map((candidate) => candidate.carrier.name));
  const rotates2 = candidates2.some(({ rule }) => rule.id.family === "symmetryStep" || typeof rule.id.params["post"] === "string" && rule.id.params["post"] !== "complement");
  const shapeChanges = candidates2.some(({ carrier: carrier2 }) => carrier2.writes === SHAPE);
  const innerCount = candidates2.some(({ carrier: carrier2, layout }) => carrier2.name === "count" && layout === INNER_COUNT_LAYOUT);
  const spiral = used.has(SPIRAL);
  const kinds = NOISE_KINDS.filter(
    (kind) => (kind.carrier === null || !used.has(kind.carrier)) && (kind.needs === null || used.has(kind.needs)) && !(kind.rotation && (rotates2 || shapeChanges)) && !(kind.name === "type" && (used.has(ROTATION) || shapeChanges)) && !(kind.name === "size" && (innerCount || spiral)) && !(kind.name === LINE_STYLE_NOISE && lineStyles.length < MIN_NOISE_LINE_STYLES)
  );
  if (kinds.length === 0) return null;
  const countPlaces = kinds.find((kind) => kind.name === COUNT_PLACES_NOISE);
  if (countPlaces !== void 0 && attempt.random.chance(COUNT_PLACES_CHANCE)) return countPlaces.name;
  const others = kinds.filter((kind) => kind !== countPlaces);
  return attempt.random.pick(others.length > 0 ? others : kinds).name;
}
function build(attempt, seed, pins) {
  const { random, level, draw } = attempt;
  const pinned = pins !== void 0 && pins.layers.length > 0;
  const novelties = noveltiesAt(level, (group) => hasCandidate(attempt, group));
  const novelty = pinned || novelties.length === 0 ? null : random.pick(novelties);
  const pinnedCount = pinned ? Math.max(pins.layers.length, draw.layers) : 0;
  const arrangement = pinned ? pinnedCount > 1 ? "separate" : "single" : pickArrangement(attempt, novelty);
  const count = pinned ? pinnedCount : layerCount(attempt, arrangement);
  const fixed = pinned ? pins.layers.map((layer) => layer.candidate) : [];
  const drawn = pinned ? drawRemaining(attempt, fixed, arrangement, count) : drawLayers(attempt, novelty, arrangement, count);
  if (drawn === void 0) return void 0;
  const rules = drawn.map((candidate) => candidate.rule);
  const question = pins?.question ?? drawQuestion(attempt, rules, pinned, pins?.hidden);
  if (question === void 0) return void 0;
  const hidden = pins?.hidden !== void 0 ? pins.hidden : drawHidden(attempt, rules, question);
  if (pins?.hidden === void 0 && hidden !== null && sharesLine(hidden, question) && drawn.some((candidate) => isCostly(attempt, candidate))) return void 0;
  const placed = drawn.map(layerOf).map((layer) => withPlacement(attempt, layer, pins?.fillOrder));
  const division = placed.some((layer) => layer.carrier === "sides") ? pins?.division ?? random.pick(DIVISIONS) : null;
  const regions = drawRegions(attempt, { arrangement, layers: placed, noise: null, division, regions: null }, pins?.regions);
  if (regions === void 0) return void 0;
  const quiet = { arrangement, layers: placed, noise: null, division, regions };
  const noiseStyles = fittingLineStyles(attempt, { ...quiet, layers: withCountDots(quiet) });
  const noise2 = drawNoiseIfAny(attempt, drawn, hidden !== null, noiseStyles);
  const dotted = withCountDots({ ...quiet, noise: noise2 });
  if (!dotsCarryOnlyCount(arrangement, dotted, noise2) || !spiralKeepsFullSize(arrangement, dotted)) return void 0;
  const layers = withBaseGrades(attempt, { arrangement, layers: dotted, noise: noise2, division, regions });
  if (layers === void 0) return void 0;
  const fitting = noise2 === LINE_STYLE_NOISE ? noiseStyles : fittingLineStyles(attempt, { arrangement, layers, noise: noise2, division, regions });
  return {
    seed,
    level,
    novelty,
    arrangement,
    layers,
    question,
    fieldClass: fieldClass(question),
    hidden,
    noise: noise2,
    lineStyles: draw.lineStyles,
    lineStyle: pins?.lineStyle ?? (noise2 === LINE_STYLE_NOISE ? SOLID3 : random.pick(fitting)),
    fittingLineStyles: fitting,
    regions,
    division,
    placesShownBy: rules.some((rule) => needsVisiblePlaces(rule.id)) ? pins?.separation ?? random.pick(PLACE_DISPLAYS) : null
  };
}
function drawRemaining(attempt, fixed, arrangement, count) {
  const chosen = [...fixed];
  const earlier = earlierGroupsOf(attempt);
  if (chosen.length < count && earlier.length === 0) {
    throw new DrawError(`--layer: level ${attempt.level} draws ${count} layers, but no rule is left to add to the pinned ones`);
  }
  while (chosen.length < count) {
    const next = drawLayer(attempt, attempt.random.pick(earlier), arrangement, null, chosen);
    if (next === void 0) return void 0;
    chosen.push(next);
  }
  return chosen;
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
function drawNoiseIfAny(attempt, candidates2, hasHidden2, lineStyles) {
  const { draw, random } = attempt;
  if (!draw.noise || draw.noiseExcludesHidden && hasHidden2 || !random.chance(OPTIONAL_FEATURE_CHANCE)) return null;
  return drawNoise(attempt, candidates2, lineStyles);
}
function drawBlueprint(request, random) {
  const { level, seed, pins, avoid = {} } = request;
  if (pins !== void 0) checkPins(pins, level);
  const draw = levelDraw(level);
  const attempt = { random, level, draw, poolOf: (group) => candidatesInGroup(level, draw.lineStyles, group), avoid };
  for (let tries = 0; tries < MAX_ATTEMPTS; tries++) {
    const blueprint = build(attempt, seed, pins);
    if (blueprint !== void 0) return blueprint;
  }
  throw new DrawError(`No blueprint for level ${level} after ${MAX_ATTEMPTS} attempts${pins === void 0 ? "" : "; check the pins against each other"}`);
}

// src/generator/values.ts
var MAX_TRIES = 60;
function drawValue(random, kind) {
  return random.pick(domainOf(kind).filter((value) => isDrawable(kind, value)));
}
function isDrawable(kind, value) {
  if (kind.type !== "placeset") return true;
  const count = popcount(value);
  return count > 0 && count < layoutOf(kind.layout).size;
}
function distinct(random, kind, count) {
  const pool = [...domainOf(kind)];
  if (pool.length < count) return void 0;
  const picked = [];
  while (picked.length < count) {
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
  for (const line of linesOf(rule.scope)) {
    let done = false;
    for (let attempt = 0; attempt < MAX_TRIES && !done; attempt++) {
      const first = drawValue(random, kind);
      const fits2 = domainOf(kind).filter((second2) => {
        const third2 = rule.third?.(first, second2);
        return isDrawable(kind, second2) && third2 !== void 0 && domain.has(third2) && isDrawable(kind, third2) && rule.holds(first, second2, third2);
      });
      if (fits2.length === 0) continue;
      const second = random.pick(fits2);
      const third = rule.third?.(first, second) ?? Number.NaN;
      [first, second, third].forEach((value, index) => values.set(key(line[index] ?? line[0]), value));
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
  const byRow = rule.id.scope === "row";
  const matrix = matrixFrom((position) => lines[byRow ? position.row : position.column]?.[byRow ? position.column : position.row] ?? 0);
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
  for (const [index, line] of lines.entries()) {
    const step = first + index * change;
    const starts = domainOf(kind).filter((start2) => [0, 1, 2].every((offset) => domain.has(wrap(start2 + offset * step))));
    if (starts.length === 0) return void 0;
    const start = random.pick(starts);
    line.forEach((position, offset) => values.set(`${position.row},${position.column}`, wrap(start + offset * step)));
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
function drawLayerValues(random, kind, rule) {
  return rule.form === "line" ? drawLineRule(random, kind, rule) : drawMatrixRule(random, kind, rule);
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
function kindOfLayer(blueprint, layer) {
  const carrier2 = carrierOf(layer);
  return carrier2.kindOf({ lineStyles: blueprint.lineStyles, layout: layer.layout, withEmpty: layer.withEmpty });
}
function carrierOf(layer) {
  const carrier2 = carrierNamed(layer.carrier);
  if (carrier2 === void 0) throw new RangeError(`Unknown carrier ${layer.carrier}`);
  return carrier2;
}
function drawFeatures(random, blueprint) {
  const names = featureNames(blueprint.layers);
  const layers = [];
  for (const [index, layer] of blueprint.layers.entries()) {
    const kind = kindOfLayer(blueprint, layer);
    const rule = findRule(kind, layer.rule, carrierOf(layer).attribute);
    if (rule === void 0) return void 0;
    const values = drawLayerValues(random, kind, rule);
    if (values === void 0) return void 0;
    const variants = domainOf(kind).length < MAX_VARIANTS_BEFORE_NULL ? domainOf(kind).length : null;
    const placement = layer.placement === null ? {} : { placement: layer.placement };
    layers.push({ name: names[index] ?? layer.carrier, kind: markEmptyUse(kind, values), role: "layer", rule: parseRuleId(layer.rule), attribute: carrierOf(layer).attribute, variants, values, ...placement });
  }
  const noise2 = drawNoiseFeature(random, blueprint);
  return noise2 === void 0 ? layers : [...layers, noise2];
}
function noiseKindOf(blueprint, kind) {
  return kind.name === LINE_STYLE_NOISE ? { type: "nominal", values: blueprint.fittingLineStyles } : kind.kind;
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
function noiseValues(random, feature, count, answer) {
  for (let attempt = 0; attempt < NOISE_TRIES; attempt++) {
    const values = Array.from({ length: count }, () => random.pick(domainOf(feature.kind)));
    if (singlesOutSolution(feature.kind, values, answer) === null) return values;
  }
  return void 0;
}
function shuffledIndices(random, count) {
  const rest2 = [...Array(count).keys()];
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
        blocks: easier.flatMap(({ view, candidate }, index) => candidate.solutions.has(view.valueOfOption(option)) ? [index] : [])
      };
    }
  };
}
function pickWrong(random, context, layer, intended, count) {
  const judging = judge(context, layer, intended);
  const typical = plausibleWrongValues(context, layer, intended);
  const domain = domainOf(layer.kind);
  const truth = valueAt(layer.values, context.puzzle.question);
  const others = judging.easier > 0 ? domain.filter((value) => value !== truth && !typical.includes(value)) : [];
  const extra = Array.from({ length: Math.min(EXTRA_BLOCKERS_TRIED, others.length) }, () => others.splice(random.int(others.length), 1)[0] ?? truth);
  const pool = [...typical, ...extra].map((value) => ({ value, ...judging.of(value) })).filter((entry) => !entry.forbidden);
  const typicalValues = new Set(typical);
  const uncovered = new Set(Array.from({ length: judging.easier }, (_unused, index) => index));
  const picked = [];
  while (picked.length < count) {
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
function wideLayerOf(random, context, pools) {
  const [first = 0, second = 0] = context.layers.map((layer2) => context.intendedRule(layer2)?.difficulty ?? 0);
  const preferred = first === second ? random.chance(0.5) ? 0 : 1 : first > second ? 0 : 1;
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
function drawOptions(random, context) {
  const { puzzle } = context;
  const pools = context.layers.map((layer) => {
    const intended = context.intendedRule(layer);
    return intended === void 0 ? [] : plausibleWrongValues(context, layer, intended);
  });
  const counts = wrongCounts(random, context, pools);
  if (counts === void 0) return void 0;
  const sets = [];
  for (const [index, layer] of context.layers.entries()) {
    const intended = context.intendedRule(layer);
    const wrong = intended === void 0 ? void 0 : pickWrong(random, context, layer, intended, counts[index] ?? 1);
    if (wrong === void 0) return void 0;
    sets.push([valueAt(layer.values, puzzle.question), ...wrong]);
  }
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

// src/generator/generate.ts
var OPTION_ATTEMPTS = 20;
var VALUE_ATTEMPTS = 10;
var BLUEPRINT_ATTEMPTS = 40;
var SAME_FAILURE_LIMIT = 5;
var OPTION_INDEPENDENT = ["intendedRule", "realWork", "hiddenFields", "questionPosition", "history", "everyCase"];
var VALUE_ATTEMPTS_AFTER_BLUEPRINT_FAILURE = 3;
var TIME_LIMIT_MS = 1e4;
var MARGIN2 = 1;
var GenerateFailure = class extends Error {
  seed;
  blueprint;
  mostFrequentCheck;
  /** How often each check (or stage) failed, for diagnosis. */
  failures;
  constructor(message, seed, blueprint, failures) {
    super(message);
    this.name = "GenerateFailure";
    this.seed = seed;
    this.blueprint = blueprint;
    this.failures = failures;
    this.mostFrequentCheck = mostFrequent(failures);
  }
};
function blocking(findings) {
  return findings.filter((finding2) => finding2.severity === "error" || finding2.severity === "unsupported");
}
function mostFrequent(tally) {
  return [...tally].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}
function tryDrawOptions(random, draft, failures) {
  try {
    return drawOptions(random, draft);
  } catch (error) {
    if (!(error instanceof SearchTooLargeError)) throw error;
    failures.set("search", (failures.get("search") ?? 0) + 1);
    return void 0;
  }
}
function generate(request) {
  const { level, seed, pins, avoid, history: history2 = null } = request;
  const random = randomFrom(seed);
  const sceneRandom = randomFrom(seed + 1);
  const deadline = Date.now() + (request.timeLimitMs ?? TIME_LIMIT_MS);
  const failures = /* @__PURE__ */ new Map();
  let last = null;
  const timeLeft = () => Date.now() < deadline;
  for (let b = 0; b < BLUEPRINT_ATTEMPTS && timeLeft(); b++) {
    const blueprint = drawBlueprint({ level, seed, ...pins === void 0 ? {} : { pins }, ...avoid === void 0 ? {} : { avoid } }, random);
    last = blueprint;
    let independentFailures = 0;
    for (let v = 0; v < VALUE_ATTEMPTS && independentFailures < VALUE_ATTEMPTS_AFTER_BLUEPRINT_FAILURE && timeLeft(); v++) {
      const features = drawFeatures(random, blueprint);
      if (features === void 0) {
        failures.set("values", (failures.get("values") ?? 0) + 1);
        continue;
      }
      const draft = createContext(withSolutionOnly(blueprint, features, history2), MARGIN2);
      const repeats = /* @__PURE__ */ new Map();
      for (let o = 0; o < OPTION_ATTEMPTS && timeLeft(); o++) {
        const drawn = tryDrawOptions(random, draft, failures);
        if (drawn === void 0) {
          failures.set("options", (failures.get("options") ?? 0) + 1);
          break;
        }
        const options2 = draft.withOptions(drawn.options, drawn.answer);
        const puzzle = options2.puzzle;
        const scene = drawScene(sceneRandom, blueprint, puzzle);
        const findings = runChecksIn(options2.withScene(scene));
        const errors = blocking(findings);
        if (errors.length === 0) return { blueprint, puzzle, scene, findings };
        for (const error of errors) failures.set(error.check, (failures.get(error.check) ?? 0) + 1);
        for (const name of new Set(errors.map((error) => error.check))) repeats.set(name, (repeats.get(name) ?? 0) + 1);
        if ([...repeats.values()].some((count) => count >= SAME_FAILURE_LIMIT)) break;
        if (errors.some((error) => OPTION_INDEPENDENT.includes(error.check))) {
          independentFailures++;
          break;
        }
      }
    }
  }
  throw new GenerateFailure(`No puzzle for level ${level} within ${request.timeLimitMs ?? TIME_LIMIT_MS} ms`, seed, last, failures);
}

// src/generator/solution.ts
function describe3(rule) {
  const id = parseRuleId(rule);
  const params = Object.entries(id.params).map(([key, value]) => `${key} ${String(value)}`);
  return [id.family, ...params, id.scope === "matrix" ? "whole matrix" : `by ${id.scope}`].join(", ");
}
function lineScopeOf(rule) {
  const scope = rule?.id.scope;
  return scope === "matrix" ? void 0 : scope;
}
function holdsOnLine(rule, layer, line) {
  return rule.form === "matrix" || rule.holds(...lineValues(layer.values, line));
}
function lineOfQuestion(context, layer) {
  const scope = lineScopeOf(context.intendedRule(layer)) ?? "row";
  return linesOf(scope).find((line) => isOnLine(line, context.puzzle.question)) ?? linesOf("row")[0] ?? [];
}
function layerFacts(context, blueprint, layer, index) {
  const spec = blueprint.layers[index];
  const line = lineOfQuestion(context, layer);
  const values = line.map((position) => formatValue(layer.kind, samePosition(position, context.puzzle.question) ? context.solutionValue(layer) : valueOfAt(layer, position)));
  return {
    feature: layer.name,
    rule: spec?.rule ?? "",
    type: spec?.type ?? "",
    direction: spec?.direction ?? "",
    carrier: spec?.carrier ?? "",
    description: describe3(spec?.rule ?? ""),
    solutionLine: values
  };
}
function valueOfAt(layer, position) {
  return layer.values[position.row]?.[position.column] ?? Number.NaN;
}
function hiddenFacts(context, position) {
  const content = {};
  const visibleLines = {};
  for (const layer of context.layers) {
    content[layer.name] = formatValue(layer.kind, valueOfAt(layer, position));
    const rule = context.intendedRule(layer);
    const scope = lineScopeOf(rule);
    visibleLines[layer.name] = rule === void 0 || scope === void 0 ? [] : linesOf(scope).flatMap(
      (line, index) => isOnLine(line, position) || isOnLine(line, context.puzzle.question) || !holdsOnLine(rule, layer, line) ? [] : [`${scopeWord(scope)} ${index + 1}`]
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
      else missed.push({ layer: layer.name, value: formatValue(layer.kind, value) });
    }
    return { letter: optionLetter(index), correct, missed };
  });
}
function solutionBlock(puzzle, blueprint) {
  const context = createContext(puzzle, 1);
  const hidden = puzzle.hidden[0];
  return {
    layers: context.layers.map((layer, index) => layerFacts(context, blueprint, layer, index)),
    noise: blueprint.noise,
    hidden: hidden === void 0 ? null : hiddenFacts(context, hidden),
    options: optionFacts(context, puzzle),
    difficulty: puzzleDifficulty(puzzle)
  };
}

// src/generator/state.ts
function historyOf(last) {
  const { puzzle } = last;
  return {
    question: puzzle.question,
    rules: puzzle.features.flatMap((feature) => feature.rule === null ? [] : [formatRuleId(feature.rule)])
  };
}
function serialize(last) {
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
var USAGE = [
  "Usage: node gauntlet.mjs generate --level N [--after wrong]",
  "  pins (for tests and replays; the skill passes none of them):",
  '    --layer "<rule id>@<carrier>" (repeatable)  --question row,column  --hidden row,column|none',
  "    --fill-order dice|topLeftByRow|topLeftByColumn|\u2026 (placement of every count layer)  --line-style <style> (constant)",
  "    --regions topToBottom|leftToRight (separate layers)  --separation guideLines|faintDots (places shown)",
  "    --division horizontal|vertical|diagonal|antiDiagonal (side as sign)",
  "    --seed N  --state <file>"
].join("\n");
var UsageError = class extends Error {
};
var VALUE_FLAGS = ["--level", "--after", "--seed", "--state", "--layer", "--question", "--hidden", "--fill-order", "--line-style", "--regions", "--separation", "--division"];
function parse(argv) {
  const values = /* @__PURE__ */ new Map();
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index] ?? "";
    const value = argv[index + 1];
    if (!VALUE_FLAGS.includes(flag)) throw new UsageError(`Unknown argument "${flag}"`);
    if (value === void 0) throw new UsageError(`${flag} needs a value`);
    values.set(flag, [...values.get(flag) ?? [], value]);
  }
  const one = (flag) => values.get(flag)?.[0];
  const level = one("--level") === void 0 ? void 0 : Number(one("--level"));
  if (level !== void 0 && !isLevel(level)) throw new UsageError(`--level must be 1 to 10, got "${one("--level")}"`);
  const after = one("--after");
  if (after !== void 0 && after !== "wrong") throw new UsageError(`--after takes "wrong", got "${after}"`);
  const seed = one("--seed") === void 0 ? void 0 : Number(one("--seed"));
  if (seed !== void 0 && !Number.isInteger(seed)) throw new UsageError(`--seed must be an integer, got "${one("--seed")}"`);
  const question = one("--question");
  const hidden = one("--hidden");
  const fillOrder = one("--fill-order");
  const lineStyle = one("--line-style");
  const regions = one("--regions");
  const separation = one("--separation");
  const division = one("--division");
  return {
    level,
    afterWrong: after === "wrong",
    seed,
    state: one("--state"),
    pins: { layers: values.get("--layer") ?? [], ...question === void 0 ? {} : { question }, ...hidden === void 0 ? {} : { hidden }, ...fillOrder === void 0 ? {} : { fillOrder }, ...lineStyle === void 0 ? {} : { lineStyle }, ...regions === void 0 ? {} : { regions }, ...separation === void 0 ? {} : { separation }, ...division === void 0 ? {} : { division } }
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
    options2 = parse(argv);
    const { layers, ...others } = options2.pins;
    const wanted = layers.length > 0 || Object.values(others).some((pin) => pin !== void 0);
    pins = wanted ? parsePins(options2.pins) : void 0;
  } catch (error) {
    io.print(`${error instanceof Error ? error.message : String(error)}

${USAGE}`);
    return 1;
  }
  const level = options2.level ?? (pins === void 0 ? void 0 : levelOfPins(pins));
  if (level === void 0) {
    io.print(`--level is required unless a --layer pin sets it

${USAGE}`);
    return 1;
  }
  const file = options2.state ?? io.stateFile;
  const last = readLast(io, file);
  const seed = options2.seed ?? io.newSeed();
  const request = { level, seed, ...pins === void 0 ? {} : { pins }, history: last === null ? null : historyOf(last) };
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
    const solution = solutionBlock(puzzle, blueprint);
    io.writeFile(file, serialize({ puzzle, novelty: blueprint.novelty }));
    const warnings = findings.filter((finding2) => finding2.severity === "warning").map((finding2) => `${finding2.check}: ${finding2.message}`);
    io.print(leafJson({ seed, level, novelty: blueprint.novelty, question: puzzle.question, answer: puzzle.answer, scene, solution, warnings, notes }));
    return 0;
  } catch (error) {
    if (error instanceof GenerateFailure) {
      io.print([`${error.message} (limit ${TIME_LIMIT_MS} ms)`, `seed ${error.seed}`, `most frequent failure: ${error.mostFrequentCheck ?? "none"}`, `blueprint: ${JSON.stringify(error.blueprint)}`].join("\n"));
      return 1;
    }
    if (error instanceof DrawError) {
      io.print(error.message);
      return 1;
    }
    throw error;
  }
}

// src/tryCommand.ts
var USAGE2 = "Usage: node gauntlet.mjs try <rule id>@<feature> [--state <file>]";
var MARGIN3 = 1;
function tryCommand(argv, io) {
  const [idea, flag, stateArgument, ...extra] = argv;
  if (idea === void 0 || extra.length > 0 || flag !== void 0 && (flag !== "--state" || stateArgument === void 0)) {
    io.print(USAGE2);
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
  const at = idea.lastIndexOf("@");
  const context = createContext(last.puzzle, MARGIN3);
  const feature = at < 0 ? void 0 : context.puzzle.features.find((candidate) => candidate.name === idea.slice(at + 1));
  if (feature === void 0) {
    io.print(`${USAGE2}
features of the previous puzzle: ${context.puzzle.features.map((candidate) => candidate.name).join(", ")}`);
    return 1;
  }
  let rule;
  try {
    rule = findRule(feature.kind, idea.slice(0, at), feature.attribute);
  } catch {
    rule = void 0;
  }
  if (rule === void 0) {
    io.print(`not verifiable: "${idea.slice(0, at)}" is not a rule of this tool for feature ${feature.name}`);
    return 0;
  }
  const lines = [];
  if (rule.form === "line") {
    const { hidden, question } = context.puzzle;
    const visible = linesOf(rule.scope).flatMap((line, index) => isOnLine(line, question) || hidden.some((position) => isOnLine(line, position)) ? [] : [{ line, index }]);
    const broken = visible.find(({ line }) => !rule.holds(...lineValues(feature.values, line)));
    lines.push(broken === void 0 ? `holds: yes, on every visible line` : `holds: no, breaks on ${scopeWord(rule.scope)} ${broken.index + 1}`);
  } else {
    lines.push("holds: judged on the whole matrix by the value below");
  }
  const unknownLine = rule.form === "line" ? ALL_POSITIONS.filter((position) => !linesOf(rule.scope).some((line) => isOnLine(line, context.puzzle.question) && isOnLine(line, position))) : [];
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
function plural(count, word) {
  return `${count} ${word}${count === 1 || word === "unsupported" ? "" : "s"}`;
}
function headline(findings) {
  const count = (severity) => findings.filter((item) => item.severity === severity).length;
  const parts = [
    plural(count("error"), "error"),
    plural(count("unsupported"), "unsupported"),
    plural(count("warning"), "warning")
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
var FAILURE = 1;
var USAGE3 = [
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

${USAGE3}`);
    return FAILURE;
  }
  const puzzle = readPuzzle2(io, parsed.file);
  if (typeof puzzle === "string") {
    io.print(puzzle);
    return FAILURE;
  }
  const findings = runChecks(puzzle, parsed.margin);
  const exitCode = exitCodeOf(findings);
  io.print(parsed.json ? formatJson(findings) : formatText(findings));
  if (parsed.widgetOut !== null && exitCode !== FAILURE) io.writeFile(parsed.widgetOut, `${JSON.stringify(widgetData(puzzle), null, 2)}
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
  try: { summary: "try <rule id>@<feature>          would this idea have solved the previous puzzle?", run: tryCommand },
  difficulty: { summary: "difficulty <puzzle.json>         the parts and the sum of a puzzle's difficulty", run: difficultyCommand }
};
var USAGE4 = [
  "Usage: node gauntlet.mjs <command> [arguments]",
  "Commands:",
  ...Object.values(COMMANDS).map((command) => `  ${command.summary}`)
].join("\n");
function run2(argv, io) {
  const [name, ...rest2] = argv;
  const command = name === void 0 ? void 0 : COMMANDS[name];
  if (command === void 0) {
    io.print(USAGE4);
    return 1;
  }
  return command.run(rest2, io);
}

// src/main.ts
process.exitCode = run2(process.argv.slice(2), {
  readFile: (path) => readFileSync(path, "utf8"),
  writeFile: (path, content) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content, "utf8");
  },
  print: (text) => process.stdout.write(`${text}
`),
  stateFile: join(tmpdir(), "matrix-gauntlet", "last.json"),
  newSeed: () => randomInt(1, 2 ** 31)
});
