// Draws every shape in every line style and stroke width with the compiled module
// and checks that every attribute has a valid value and that every shape is centered.
import { readFileSync } from 'node:fs';

const compiled = readFileSync(new URL('../../../.claude/skills/matrix-gauntlet/shapes.js', import.meta.url), 'utf8');

const fakeDocument = {
  createElementNS: (_namespace, name) => ({
    name, attributes: {}, children: [],
    setAttribute(key, value) { this.attributes[key] = value; },
    appendChild(child) { this.children.push(child); },
  }),
};
const { drawShape, circumcenter, drawSpiral, spiralHole, spiralHoleRadius } = new Function(
  'document',
  `${compiled}\nreturn { drawShape, circumcenter, drawSpiral, spiralHole, spiralHoleRadius };`,
)(fakeDocument);
const parent = { appendChild() {} };

const shapeTypes = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const lineStyles = ['solid', 'longDash', 'shortDash', 'dashDot', 'dotted', 'wavy', 'zigzag'];
const strokeWidths = ['thin', 'medium', 'thick'];

let failures = 0;
for (const type of shapeTypes) {
  for (const lineStyle of lineStyles) {
    for (const strokeWidth of strokeWidths) {
      const path = drawShape(parent, { type, center: [50, 50], radius: 26, lineStyle, strokeWidth });
      const values = Object.values(path.attributes).join(' ');
      if (/NaN|undefined|Infinity/.test(values)) {
        failures++;
        console.error(`Invalid: shape ${type}, ${lineStyle}, ${strokeWidth}`);
      }
    }
  }
}

const total = shapeTypes.length * lineStyles.length * strokeWidths.length;
console.log(`${total - failures} of ${total} combinations valid`);

// Anything other than a grade name is refused, since the compiled script has no types.
for (const strokeWidth of [1, 2.5, 'thik', 'toString']) {
  try {
    drawShape(parent, { type: 3, center: [0, 0], radius: 20, strokeWidth });
    failures++;
    console.error(`Accepted invalid stroke width: ${strokeWidth}`);
  } catch {}
}

// Every shape is centered by its extent: left and right, top and bottom are equally far from the center.
// Shapes with an odd number of corners have their circumcenter below the center, all others on it.
const TOLERANCE = 0.2;
let offCenter = 0;
for (const type of shapeTypes) {
  const shape = { type, center: [0, 0], radius: 40 };
  const path = drawShape(parent, shape);
  const points = path.attributes.d.slice(1, -1).split('L').map((point) => point.split(',').map(Number));
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const middle = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const [, circumY] = circumcenter(shape);
  const odd = type % 2 === 1;
  if (Math.hypot(...middle) > TOLERANCE || (odd ? circumY <= TOLERANCE : Math.abs(circumY) > TOLERANCE)) {
    offCenter++;
    console.error(`Off center: shape ${type}, middle at ${middle.map((v) => v.toFixed(1))}, circumcenter y ${circumY.toFixed(1)}`);
  }
}
console.log(`${shapeTypes.length - offCenter} of ${shapeTypes.length} shapes centered`);

// ---------- Spiral ----------
const maxStrokes = { 3: 7, 4: 10, 5: 12, 6: 15 };
const spiralStyles = ['solid', 'longDash', 'dashDot', 'dotted', 'wavy', 'zigzag'];
const sink = fakeDocument.createElementNS('', 'svg');
let spiralFailures = 0;
const fail = (message) => { spiralFailures++; console.error(message); };
const refuses = (spiral, why) => {
  try { drawSpiral(sink, spiral); fail(`Accepted: ${why}`); } catch {}
};

let spiralsDrawn = 0;
for (const corners of [3, 4, 5, 6]) {
  for (const lineStyle of spiralStyles) {
    if (lineStyle === 'dotted' && corners > 4) continue;
    for (const strokeWidth of strokeWidths) {
      if (strokeWidth === 'thick' && (lineStyle === 'wavy' || lineStyle === 'zigzag')) continue;
      for (const [from, to] of [[1, maxStrokes[corners]], [3, 6], [maxStrokes[corners], maxStrokes[corners]]]) {
        const gap = lineStyle === 'wavy' || lineStyle === 'zigzag' ? 8 : 6;
        const group = drawSpiral(sink, { corners, center: [50, 50], from, to, lineStyle, strokeWidth, gap });
        spiralsDrawn++;
        const values = group.children.flatMap((node) => Object.values(node.attributes)).join(' ');
        if (/NaN|undefined|Infinity/.test(values)) fail(`Invalid spiral: ${corners} corners, ${lineStyle}, ${strokeWidth}, ${from}-${to}`);
        const expected = lineStyle === 'solid' || lineStyle === 'wavy' || lineStyle === 'zigzag' ? 1 : to - from + 1;
        if (group.children.length !== expected) fail(`Spiral ${corners} ${lineStyle}: ${group.children.length} elements, expected ${expected}`);
      }
    }
  }
}
console.log(`${spiralsDrawn} spirals drawn`);

// The gap between neighboring turns is 6 or 8 px everywhere, and the complete spiral is centered and fits the field.
for (const [corners, gapSize] of [3, 4, 5, 6].flatMap((c) => [[c, 6], [c, 8]])) {
  const full = drawSpiral(sink, { corners, center: [50, 50], from: 1, to: maxStrokes[corners], gap: gapSize });
  const points = full.children[0].attributes.points.split(' ').map((point) => point.split(',').map(Number));
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const middle = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  if (Math.hypot(middle[0] - 50, middle[1] - 50) > 0.3) fail(`Spiral ${corners} not centered: ${middle}`);
  if (Math.max(...xs) - Math.min(...xs) > 90 || Math.max(...ys) - Math.min(...ys) > 90) fail(`Spiral ${corners} wider than 90 px`);
  for (let i = 0; i + corners < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const c = points[i + corners];
    const gap = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (Math.abs(gap - gapSize) > 0.3) fail(`Spiral ${corners}: gap ${gap.toFixed(2)} px at stroke ${i + 1}`);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (i === 0 && Math.abs(length - 15) > 0.2) fail(`Spiral ${corners}: first stroke ${length.toFixed(1)} px`);
  }
  const hole = spiralHole({ corners, center: [50, 50], from: 1, to: 2, gap: gapSize });
  const radius = spiralHoleRadius({ corners, center: [50, 50], from: 1, to: 2, gap: gapSize });
  if (!(radius > 3)) fail(`Spiral ${corners}, gap ${gapSize}: hole radius ${radius}`);
  console.log(`spiral ${corners}, gap ${gapSize}: ${maxStrokes[corners]} strokes, hole center ${hole.map((v) => v.toFixed(1))}, hole radius ${radius.toFixed(1)} px`);
}

// Wavy and zigzag strokes carry whole waves: every corner of the solid spiral lies on the line.
for (const lineStyle of ['wavy', 'zigzag']) {
  for (const corners of [3, 4, 5, 6]) {
    const parse = (style) => drawSpiral(sink, { corners, center: [50, 50], from: 1, to: maxStrokes[corners], lineStyle: style, gap: 8 })
      .children[0].attributes.points.split(' ').map((point) => point.split(',').map(Number));
    const solid = parse('solid');
    const waved = parse(lineStyle);
    for (const [x, y] of solid) {
      if (!waved.some(([wx, wy]) => Math.hypot(wx - x, wy - y) < 0.15)) fail(`${lineStyle} spiral ${corners}: corner ${x},${y} is off the line`);
    }
  }
}

// Every dashed stroke starts and ends with a dash: its pattern, without the closing gap, adds up to the stroke's length.
for (const lineStyle of ['longDash', 'dashDot', 'dotted']) {
  for (const strokeWidth of strokeWidths) {
    const group = drawSpiral(sink, { corners: 4, center: [50, 50], from: 1, to: 10, lineStyle, strokeWidth });
    for (const line of group.children) {
      const { x1, y1, x2, y2, 'stroke-dasharray': array } = line.attributes;
      const parts = array.split(' ').map(Number);
      const covered = parts.slice(0, -1).reduce((sum, value) => sum + value, 0);
      const length = Math.hypot(x2 - x1, y2 - y1);
      if (Math.abs(covered - length) > 0.2 || parts.length % 2 !== 0) fail(`Spiral dashes ${lineStyle}/${strokeWidth}: ${covered.toFixed(1)} of ${length.toFixed(1)} px, ${parts.length} values`);
    }
  }
}

// Settings the skill forbids are refused, since the compiled script has no types.
refuses({ corners: 7, center: [50, 50], from: 1, to: 3 }, '7 corners');
refuses({ corners: 3, center: [50, 50], from: 1, to: 8 }, 'a triangle with 8 strokes');
refuses({ corners: 6, center: [50, 50], from: 0, to: 3 }, 'stroke 0');
refuses({ corners: 6, center: [50, 50], from: 4, to: 3 }, 'to before from');
refuses({ corners: 4, center: [50, 50], from: 1, to: 3, firstStroke: 14 }, 'a first stroke of 14 px');
refuses({ corners: 4, center: [50, 50], from: 1, to: 3, firstStroke: 80 }, 'a spiral wider than the field');
for (const lineStyle of ['shortDash', 'dashed']) refuses({ corners: 4, center: [50, 50], from: 1, to: 3, lineStyle }, lineStyle);
for (const corners of [5, 6]) refuses({ corners, center: [50, 50], from: 1, to: 3, lineStyle: 'dotted' }, `dotted with ${corners} corners`);
refuses({ corners: 4, center: [50, 50], from: 1, to: 3, strokeWidth: 'thik' }, 'stroke width thik');
for (const lineStyle of ['wavy', 'zigzag']) {
  refuses({ corners: 4, center: [50, 50], from: 1, to: 3, lineStyle, strokeWidth: 'thick', gap: 8 }, `${lineStyle} thick`);
  for (const strokeWidth of ['thin', 'medium']) refuses({ corners: 4, center: [50, 50], from: 1, to: 3, lineStyle, strokeWidth }, `${lineStyle} ${strokeWidth} at gap 6`);
}
refuses({ corners: 4, center: [50, 50], from: 1, to: 3, gap: 7 }, 'gap 7');
console.log(spiralFailures ? `${spiralFailures} spiral checks failed` : 'spiral checks passed');
process.exit(failures || offCenter || spiralFailures ? 1 : 0);
