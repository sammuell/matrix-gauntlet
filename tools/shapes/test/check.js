// Draws every shape in every line style and stroke width with the compiled module
// and checks that every attribute has a valid value and that every shape is centered.
import { readFileSync } from 'node:fs';

const compiled = readFileSync(new URL('../../../.claude/skills/matrix-gauntlet/shapes.js', import.meta.url), 'utf8');

const fakeDocument = {
  createElementNS: () => ({ attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } }),
};
const { drawShape, circumcenter } = new Function('document', `${compiled}\nreturn { drawShape, circumcenter };`)(fakeDocument);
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
process.exit(failures || offCenter ? 1 : 0);
