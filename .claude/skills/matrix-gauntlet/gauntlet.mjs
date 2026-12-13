// Generated from tools/gauntlet/src by pnpm build. Do not edit by hand.

// src/main.ts
import { readFileSync, writeFileSync } from "node:fs";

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

// src/levels.ts
var MAX_LAYERS = 3;
var NOISE_FROM_LEVEL = 6;
var INVERSE_PROBLEMS_FROM_LEVEL = 7;
var NOISE_OR_HIDDEN_UNTIL_LEVEL = 7;
var MAX_NOISE_FEATURES = 1;
var ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
function isLevel(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 10;
}
function levelFrom(value) {
  if (isLevel(value)) return value;
  throw new RangeError(`Not a level: ${value}`);
}
function toRoman(level) {
  return ROMAN[level - 1] ?? String(level);
}
function maxHiddenAt(level) {
  if (level >= 6) return 1;
  return 0;
}
function minHiddenAt(level) {
  return level === 10 ? 1 : 0;
}
function lineStylesAt(level) {
  if (level >= 7) return ["solid", "longDash", "dotted", "shortDash", "dashDot", "wavy", "zigzag"];
  if (level >= 5) return ["solid", "longDash", "dotted", "shortDash", "dashDot"];
  if (level >= 3) return ["solid", "longDash", "dotted"];
  return ["solid"];
}
function fieldClassesAt(level) {
  if (level <= 3) return ["A"];
  if (level === 4) return ["A", "B", "C"];
  if (level === 10) return ["D", "E"];
  return ["A", "B", "C", "D", "E"];
}
function ruleLevelsNamedAt(level) {
  if (level === 3) return [1, 2, 3];
  if (level === 10) return [7, 8, 9, 10];
  return [level];
}
function layersAt(level) {
  if (level <= 2) return 1;
  if (level <= 9) return 2;
  return 3;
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
var LAYOUT_NAMES = ["corners4", "edges4", "grid2x2", "grid3x3", "ring8", "halves6"];
var SYMMETRY_NAMES = [
  "rotate90",
  "rotate180",
  "rotate270",
  "mirrorLeftRight",
  "mirrorTopBottom",
  "mirrorDiagonal",
  "mirrorAntiDiagonal"
];
var SPECS = {
  corners4: { points: [[-1, -1], [1, -1], [1, 1], [-1, 1]], placesVisible: false, regions: {} },
  edges4: { points: [[0, -1], [1, 0], [0, 1], [-1, 0]], placesVisible: false, regions: {} },
  grid2x2: {
    points: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    placesVisible: true,
    regions: { top: [0, 1], bottom: [2, 3], left: [0, 2], right: [1, 3] }
  },
  grid3x3: {
    points: [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
    placesVisible: true,
    regions: {}
  },
  ring8: {
    points: [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]],
    placesVisible: false,
    regions: {}
  },
  halves6: {
    points: [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]],
    placesVisible: false,
    regions: { top: [0, 1, 2], bottom: [3, 4, 5] }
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
    placesVisible: spec.placesVisible,
    regions: spec.regions,
    symmetries: symmetriesOf(spec.points)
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
  const parts = [notFirst & notSecond, notFirst & second, first & notSecond, first & second];
  return parts.reduce((mask, part, index) => (table >> index & 1) === 1 ? mask | part : mask, 0) & fullMask(size);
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

// src/difficulty.ts
var FIELD_CLASS_DIFFICULTY = { A: 0, B: 1, C: 2, D: 3, E: 4 };
var HIDDEN_FIELD_DIFFICULTY = 3;
var NOISE_FEATURE_DIFFICULTY = 1;
function layerParts(puzzle) {
  return puzzle.features.filter((feature) => feature.role === "layer" && feature.rule !== null).flatMap((feature) => {
    const rule = findRule(feature.kind, feature.rule ?? "", feature.attribute);
    return rule === void 0 ? [] : [{ name: `layer ${feature.name}`, value: rule.difficulty }];
  });
}
function puzzleDifficulty(puzzle) {
  const noise3 = puzzle.features.filter((feature) => feature.role === "noise").length;
  const parts = [
    ...layerParts(puzzle),
    { name: "field class", value: FIELD_CLASS_DIFFICULTY[fieldClass(puzzle.question)] },
    { name: "hidden field", value: puzzle.hidden.length > 0 ? HIDDEN_FIELD_DIFFICULTY : 0 },
    { name: "noise", value: noise3 * NOISE_FEATURE_DIFFICULTY }
  ];
  return { parts, total: parts.reduce((sum, part) => sum + part.value, 0) };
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
  const anchor = readString(object["anchor"], "anchor", problems);
  const features = readEach(object["features"], "features", problems, (item, path) => readFeature(item, path, problems));
  const question = readPosition(object["question"], "question", problems);
  const hidden = readHidden(object["hidden"], question, problems);
  const options2 = features === void 0 ? void 0 : readOptions(object["options"], features, problems);
  const answer = readAnswer(object["answer"], options2, problems);
  const history2 = readHistory(object["history"], problems);
  if (level === void 0 || anchor === void 0 || features === void 0 || question === void 0) return void 0;
  if (hidden === void 0 || options2 === void 0 || answer === void 0 || history2 === void 0) return void 0;
  return { level, anchor, features, hidden, question, options: options2, answer, history: history2 };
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
  return { name, kind: markEmptyUse(kind, values), role, rule, attribute, variants, values };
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
  const anchor = readString(value["anchor"], "history.anchor", problems);
  if (question === void 0 || rules === void 0 || anchor === void 0) return void 0;
  return { question, rules, anchor };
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

// src/inspect/difficultyCommand.ts
function load(io, file) {
  try {
    return loadPuzzle(JSON.parse(io.readFile(file)));
  } catch (error) {
    if (error instanceof PuzzleFormatError) return error.message;
    return `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`;
  }
}
function difficultyCommand(argv, io) {
  const file = argv[0];
  if (file === void 0) {
    io.print("Usage: node gauntlet.mjs difficulty <puzzle.json>");
    return 1;
  }
  const puzzle = load(io, file);
  if (typeof puzzle === "string") {
    io.print(puzzle);
    return 1;
  }
  const { parts, total } = puzzleDifficulty(puzzle);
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
function findAnywhere(id, carrier) {
  if (carrier === EMPTY_VALUE) return findRule(NOMINAL_WITH_EMPTY, id);
  return REPRESENTATIVE_KINDS.map((kind) => findRule(kind, id, carrier)).find((rule) => rule !== void 0);
}
function parseArguments(argv) {
  let id = null;
  let carrier = null;
  for (let index = 0; index < argv.length; index++) {
    const argument = argv[index];
    if (argument === "--carrier") {
      carrier = argv[++index] ?? null;
      if (carrier === null) return "--carrier needs a name";
    } else if (argument !== void 0 && !argument.startsWith("--") && id === null) id = argument;
    else return `Unknown argument ${String(argument)}`;
  }
  return id === null ? "Usage: node gauntlet.mjs explain <rule id> [--carrier name]" : { id, carrier };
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

// src/inspect/groups.ts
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
  const before = Math.min(...ruleLevelsNamedAt(level));
  return [...groupLevels()].filter(([, first]) => first < before).map(([group]) => group);
}
function levelLabel(level) {
  return `Level ${toRoman(level)}`;
}

// src/inspect/levelCommand.ts
function parseLevel(text) {
  const value = Number(text);
  return isLevel(value) ? value : `Not a level: ${String(text)}; expected a number from 1 to 10`;
}
function hiddenField(level) {
  if (minHiddenAt(level) > 0) return "always";
  return maxHiddenAt(level) > 0 ? "at most 1" : "none";
}
function noise(level) {
  return level >= NOISE_FROM_LEVEL ? `up to ${MAX_NOISE_FEATURES}` : "none";
}
function parameters(level) {
  return [
    ["Layers", String(layersAt(level))],
    ["Field classes", fieldClassesAt(level).join(", ")],
    ["Line styles", lineStylesAt(level).join(", ")],
    ["Hidden field", hiddenField(level)],
    ["Noise", noise(level)]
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

// src/checks/types.ts
var CHECK_NAMES = [
  "bounds",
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
  "levelConformance",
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
  for (const assignment of assignments(domain, free.length)) {
    const values = known.map((value, step) => value ?? assignment[free.indexOf(step)] ?? Number.NaN);
    const [first = Number.NaN, second = Number.NaN] = values;
    const third = computeThird && rule.third !== null ? rule.third(first, second) : values[2] ?? Number.NaN;
    if (!inDomain.has(third) || !rule.holds(first, second, third)) continue;
    results.push([first, second, third]);
    if (!all) break;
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
function explainingRule(context, layer, value, budget) {
  const view = context.baseView(layer);
  const lineRules = rulesFor(layer.kind, layer.attribute).filter((rule) => rule.form === "line" && rule.descriptionLength <= budget).sort((a, b) => a.descriptionLength - b.descriptionLength);
  return lineRules.find((rule) => {
    const line = questionLine(context, rule);
    if (line === void 0 || !suggestedByVisibleLine(context, layer, rule)) return false;
    const unknown = ALL_POSITIONS.filter((position) => !isOnLine(line, position));
    return solveRule(context.puzzle, view, rule, { unknown })?.has(value) ?? false;
  });
}
function explain(context, layer, value, budget) {
  const shown = formatValue(layer.kind, value);
  const rule = explainingRule(context, layer, value, budget);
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
  const budget = intended.descriptionLength + context.margin + MISTAKE_DESCRIPTION_LENGTH_SLACK;
  const solution = valueAt(layer.values, context.puzzle.question);
  const wrong = [...new Set(context.puzzle.options.map((option) => optionValue(option, layer.name)))].filter((value) => value !== solution);
  return wrong.map((value) => explain(context, layer, value, budget));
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
  const { level, hidden } = context.puzzle;
  if (hidden.length > 1) {
    return [finding("hiddenFields", "error", null, `a puzzle has at most one hidden field, found ${hidden.length}`)];
  }
  if (hidden.length > maxHiddenAt(level)) {
    return [finding("hiddenFields", "error", null, `level ${toRoman(level)} allows no hidden field, found ${hidden.length}`)];
  }
  if (hidden.length < minHiddenAt(level)) {
    return [finding("hiddenFields", "error", null, `level ${toRoman(level)} needs a hidden field`)];
  }
  return [];
}
function positionProblems(context) {
  const { level, hidden, question } = context.puzzle;
  if (hidden.length === 0) return [];
  const [position] = hidden;
  if (position === void 0) return [];
  const sharesLine = position.row === question.row || position.column === question.column;
  if ((level === 6 || level === 7) && !sharesLine) {
    return [finding("hiddenFields", "error", null, `level ${toRoman(level)} puts the hidden field in the row or column of the "?"`)];
  }
  if (level === 10 && sharesLine) {
    return [finding("hiddenFields", "error", null, 'level X puts the hidden field neither in the row nor in the column of the "?"')];
  }
  return [];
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
    ...positionProblems(context),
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
function hasSingleField(level) {
  const classes = fieldClassesAt(level);
  return classes.length === 1 && classes[0] === "A";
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
    if (!hasSingleField(context.puzzle.level) && samePosition(previous.question, context.puzzle.question)) {
      findings.push(finding("history", "error", null, 'the "?" is on the same field as in the previous puzzle'));
    }
    if (sameRules(context, previous.rules)) findings.push(finding("history", "error", null, "same rule combination as the previous puzzle"));
    if (previous.anchor === context.puzzle.anchor) findings.push(finding("history", "error", null, "same anchor as the previous puzzle"));
    return findings;
  }
};

// src/checks/intendedRule.ts
var STEP_PARAMS = ["step", "across", "down"];
var LEVELS_PER_STEP = 2;
var MAX_SIZE_STEP = 2;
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
    const needed = LEVELS_PER_STEP * size + 1;
    const problems = [];
    if (kind.max - kind.min + 1 < needed) problems.push(`a step of \xB1${size} needs at least ${needed} levels`);
    if (feature.attribute === "size" && size > MAX_SIZE_STEP) problems.push("size has at most 6 levels and carries no \xB13");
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

// src/checks/levelConformance.ts
var INVERSION_WITHOUT_GRID_FROM_LEVEL = 3;
var DIRECTIONS_LEVEL = 4;
var ALL_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
function layerCount(context) {
  const count = context.layers.length;
  if (count > MAX_LAYERS) return [finding("levelConformance", "error", null, `at most ${MAX_LAYERS} layers, found ${count}`)];
  const level = context.puzzle.level;
  const expected = layersAt(level);
  if (expected === count) return [];
  const message = `level ${toRoman(level)} uses ${expected} layer${expected === 1 ? "" : "s"}, found ${count}`;
  return [finding("levelConformance", "error", null, message)];
}
function ruleLevels(context) {
  const level = context.puzzle.level;
  const above = context.ruled.flatMap((feature) => {
    const rule = context.intendedRule(feature);
    if (rule === void 0 || rule.level <= level) return [];
    const message = `${rule.key} belongs to level ${toRoman(rule.level)}, above level ${toRoman(level)}`;
    return [finding("levelConformance", "error", feature.name, message)];
  });
  const levels = context.layers.map((layer) => context.intendedRule(layer)?.level);
  const allKnown = levels.every((ruleLevel) => ruleLevel !== void 0);
  const named = ruleLevelsNamedAt(level);
  const current = allKnown && context.layers.length > 0 && !hasOpposedDirections(context) && !levels.some((ruleLevel) => ruleLevel !== void 0 && named.includes(ruleLevel)) ? [finding("levelConformance", "error", null, `no layer uses a rule of level ${toRoman(level)}`)] : [];
  return [...above, ...current];
}
var BOTH_DIRECTIONS_FAMILIES = ["latin"];
function directionOf(rule) {
  if (rule === null) return null;
  if (BOTH_DIRECTIONS_FAMILIES.includes(rule.family)) return "both";
  return rule.scope === "row" || rule.scope === "column" ? rule.scope : null;
}
function hasOpposedDirections(context) {
  if (context.puzzle.level !== DIRECTIONS_LEVEL) return false;
  const directions = new Set(context.layers.map((layer) => directionOf(layer.rule)).filter((direction) => direction !== null));
  return directions.size > 1;
}
function noiseRules(context) {
  const { level, hidden } = context.puzzle;
  const noiseCount = context.puzzle.features.filter((feature) => feature.role === "noise").length;
  if (noiseCount === 0) return [];
  const problems = [];
  if (level < NOISE_FROM_LEVEL) problems.push(`noise starts at level ${toRoman(NOISE_FROM_LEVEL)}`);
  if (noiseCount > MAX_NOISE_FEATURES) problems.push(`at most ${MAX_NOISE_FEATURES} noise feature, found ${noiseCount}`);
  if (level >= NOISE_FROM_LEVEL && level <= NOISE_OR_HIDDEN_UNTIL_LEVEL && hidden.length > 0) {
    problems.push("levels VI and VII use noise or a hidden field, not both");
  }
  return problems.map((problem) => finding("levelConformance", "error", null, problem));
}
function usedValues(context, feature) {
  return /* @__PURE__ */ new Set([...feature.values.flat(), ...context.puzzle.options.map((option) => optionValue(option, feature.name))]);
}
function firstLevelWith(style) {
  return ALL_LEVELS.find((level) => isLevel(level) && lineStylesAt(level).includes(style));
}
function lineStyles(context) {
  const level = context.puzzle.level;
  return context.puzzle.features.filter((feature) => feature.attribute === "lineStyle").flatMap(
    (feature) => [...usedValues(context, feature)].flatMap((value) => {
      const style = formatValue(feature.kind, value);
      if (lineStylesAt(level).includes(style)) return [];
      const first = firstLevelWith(style);
      const when = first === void 0 ? "not a line style of the skill" : `not used before level ${toRoman(first)}`;
      return [finding("levelConformance", "error", feature.name, `line style ${style} is ${when}`)];
    })
  );
}
function fillsEmpty(feature, level) {
  const rule = feature.rule;
  if (rule === null) return null;
  const op = rule.params["op"];
  if (rule.family === "setOperation" && typeof op === "string" && fillsEmptyPlaces(op)) return op;
  if (rule.params["post"] === "complement") return "complement";
  if (rule.family === "inversion" && level < INVERSION_WITHOUT_GRID_FROM_LEVEL) return "inversion";
  return null;
}
function visiblePlaces(context) {
  return context.layers.flatMap((layer) => {
    if (layer.kind.type !== "placeset" || layoutOf(layer.kind.layout).placesVisible) return [];
    const operation = fillsEmpty(layer, context.puzzle.level);
    return operation === null ? [] : [finding("levelConformance", "error", layer.name, `${operation} needs visible places (a grid anchor)`)];
  });
}
var levelConformance = {
  name: "levelConformance",
  run: (context) => [
    ...layerCount(context),
    ...ruleLevels(context),
    ...noiseRules(context),
    ...lineStyles(context),
    ...visiblePlaces(context)
  ]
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
    const wrongCounts = [...counts].filter(([value]) => value !== solution).map(([, count]) => count);
    const mostWrong = Math.max(0, ...wrongCounts);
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
function extremeSolution(context, feature) {
  const values = context.puzzle.options.map((option) => optionValue(option, feature.name));
  const solution = values[context.puzzle.answer];
  if (solution === void 0) return [];
  const others = values.filter((_value, index) => index !== context.puzzle.answer);
  if (feature.kind.type === "ordinal" || feature.kind.type === "cyclic") {
    if (others.every((value) => value < solution)) return [finding("noise", "error", feature.name, "the solution has the only largest value")];
    if (others.every((value) => value > solution)) return [finding("noise", "error", feature.name, "the solution has the only smallest value")];
    return [];
  }
  return others.includes(solution) ? [] : [finding("noise", "error", feature.name, `the solution alone has ${formatValue(feature.kind, solution)}`)];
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
var noise2 = {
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
  const distinct = new Set(context.puzzle.options.map((option) => signature(option, context.layers))).size;
  if (combinations === distinct && distinct === context.puzzle.options.length) return [];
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
function classProblem(context) {
  const { level, question } = context.puzzle;
  const fieldClassOfQuestion = fieldClass(question);
  if (fieldClassesAt(level).includes(fieldClassOfQuestion)) return [];
  return [finding("questionPosition", "error", null, `class ${fieldClassOfQuestion} is not used on level ${toRoman(level)}`)];
}
function operationProblem(context, layer) {
  const rule = context.intendedRule(layer);
  if (rule === void 0 || rule.form !== "line" || rule.operation === "none") return [];
  if (positionInLine(rule.scope, context.puzzle.question) === LAST_FIELD) return [];
  if (rule.operation === "forwardOnly") {
    return [finding("questionPosition", "error", layer.name, `${rule.key} cannot be computed backward, so the "?" must be on field 3`)];
  }
  if (context.puzzle.level < INVERSE_PROBLEMS_FROM_LEVEL) {
    return [finding("questionPosition", "error", layer.name, `inverse problems start at level ${toRoman(INVERSE_PROBLEMS_FROM_LEVEL)}`)];
  }
  return [];
}
var questionPosition = {
  name: "questionPosition",
  run: (context) => [...classProblem(context), ...context.layers.flatMap((layer) => operationProblem(context, layer))]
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
function shortcutsFor(context, layer) {
  const intended = context.intendedRule(layer);
  if (intended === void 0) return [];
  const found = /* @__PURE__ */ new Map();
  for (const view of context.viewsOfFeature(layer)) {
    for (const candidate of context.candidatesOf(view)) {
      if (!candidate.rule.toolkit || candidate.rule.difficulty >= intended.difficulty) continue;
      if (view.extraDescriptionLength === 0 && sameFunction(layer.kind, candidate.rule, intended)) continue;
      const kept = keptOptions(context, layer, view, candidate);
      const key = `${view.name}:${kept.join()}`;
      if (kept.includes(context.puzzle.answer) && isBetter(candidate, found.get(key))) found.set(key, { view, candidate, kept });
    }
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
function describe(arrangement) {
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
      if (isIntended) findings.push(finding("everyCase", "error", feature.name, `the full ${describe(arrangement)} leave a case open: the "?" could also be ${formatValue(feature.kind, value)}${shown}`));
      else if (reached.length > 0) findings.push(finding("everyCase", "error", feature.name, `a table per place fitting the full ${describe(arrangement)} leads to ${formatValue(feature.kind, value)}${shown}`));
    }
  }
  return findings;
}
var everyCase = {
  name: "everyCase",
  run: (context) => context.layers.flatMap((feature) => checkFeature2(context, feature))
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
  const ordinal = { type: "ordinal", min: 0, max: capacity };
  return [
    combinedView(features, "plus", ordinal, plusSide),
    combinedView(features, "minus", ordinal, minusSide),
    combinedView(features, "count", ordinal, Math.abs),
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

// src/checks/context.ts
function createContext(puzzle, margin) {
  const views = viewsOf(puzzle);
  const candidateCache = /* @__PURE__ */ new Map();
  const solutionOption = puzzle.options[puzzle.answer];
  if (solutionOption === void 0) throw new RangeError("The answer index lies outside the options");
  return {
    puzzle,
    margin,
    layers: puzzle.features.filter((feature) => feature.role === "layer"),
    ruled: puzzle.features.filter((feature) => feature.role !== "noise"),
    solutionOption,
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
    solutionValue: (feature) => optionValue(solutionOption, feature.name)
  };
}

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
  intendedRule,
  uniqueSolution,
  options,
  everyRuleNeeded,
  noMajority,
  noCenter,
  questionPosition,
  hiddenFields,
  realWork,
  noise2,
  levelConformance,
  history,
  distractors,
  shortcut,
  everyCase
];
function runChecks(puzzle, margin) {
  const context = createContext(puzzle, margin);
  return CHECKS.flatMap((check) => {
    try {
      return check.run(context);
    } catch (error) {
      if (error instanceof SearchTooLargeError) return [finding(check.name, "error", null, error.message)];
      throw error;
    }
  });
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
    anchor: puzzle.anchor,
    question: puzzle.question,
    hidden: puzzle.hidden,
    features: puzzle.features.map((feature) => widgetFeature(puzzle, feature)),
    options: puzzle.options.map((option) => widgetOption(puzzle.features, option))
  };
}

// src/verifyCommand.ts
var DEFAULT_MARGIN = 1;
var FAILURE = 1;
var USAGE = [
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
function load2(io, file) {
  try {
    return loadPuzzle(JSON.parse(io.readFile(file)));
  } catch (error) {
    if (error instanceof PuzzleFormatError) return error.message;
    return `Cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`;
  }
}
function verifyCommand(argv, io) {
  const parsed = parseArguments2(argv);
  if (typeof parsed === "string") {
    io.print(`${parsed}

${USAGE}`);
    return FAILURE;
  }
  const puzzle = load2(io, parsed.file);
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
  difficulty: { summary: "difficulty <puzzle.json>         the parts and the sum of a puzzle's difficulty", run: difficultyCommand }
};
var USAGE2 = [
  "Usage: node gauntlet.mjs <command> [arguments]",
  "Commands:",
  ...Object.values(COMMANDS).map((command) => `  ${command.summary}`)
].join("\n");
function run2(argv, io) {
  const [name, ...rest2] = argv;
  const command = name === void 0 ? void 0 : COMMANDS[name];
  if (command === void 0) {
    io.print(USAGE2);
    return 1;
  }
  return command.run(rest2, io);
}

// src/main.ts
process.exitCode = run2(process.argv.slice(2), {
  readFile: (path) => readFileSync(path, "utf8"),
  writeFile: (path, content) => writeFileSync(path, content, "utf8"),
  print: (text) => process.stdout.write(`${text}
`)
});
