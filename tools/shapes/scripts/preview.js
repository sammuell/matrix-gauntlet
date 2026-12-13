// Generates preview.html: every shape in every line style, size and stroke width, drawn with the
// compiled shapes.js. Meant for viewing in a browser; the page checks nothing by itself.
import { readFileSync, writeFileSync } from 'node:fs';

const COMPILED = new URL('../../../.claude/skills/matrix-gauntlet/shapes.js', import.meta.url);
const OUTPUT = new URL('../preview.html', import.meta.url);

const SHAPE_NAMES = ['Circle', 'Teardrop', 'Lens', 'Triangle', 'Square', 'Pentagon', 'Hexagon', 'Heptagon', 'Octagon'];
const LINE_STYLES = {
  solid: 'solid',
  longDash: 'long dash',
  shortDash: 'short dash',
  dashDot: 'dash-dot',
  dotted: 'dotted',
  wavy: 'wavy',
  zigzag: 'zigzag',
};
const STROKE_WIDTHS = { thin: 1, medium: 2.5, thick: 4.5 };

/** Shape types in row order; the circle comes last, right below the octagon it resembles most. */
const ROW_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 0];

/**
 * Shape radii in px: the minimum radii from the skill's "Dimensions" section (16, 20, 26, 35) and the
 * largest shape, a single one in the middle of a 100 px field (40.5).
 */
const RADII = [16, 20, 26, 35, 40.5];

/** Space around a shape inside its cell, in px. */
const CELL_PADDING = 10;
/** Narrowest cell, so the column labels still fit. */
const MIN_CELL_SIZE = 76;
const LABEL_WIDTH = 90;
const HEADER_HEIGHT = 24;

function gridScript() {
  return `
const SHAPE_NAMES = ${JSON.stringify(SHAPE_NAMES)};
const LINE_STYLES = ${JSON.stringify(LINE_STYLES)};
const STROKE_WIDTHS = ${JSON.stringify(STROKE_WIDTHS)};
const RADII = ${JSON.stringify(RADII)};
const ROW_ORDER = ${JSON.stringify(ROW_ORDER)};
const PADDING = ${CELL_PADDING}, MIN_CELL = ${MIN_CELL_SIZE}, LABEL = ${LABEL_WIDTH}, HEADER = ${HEADER_HEIGHT};
const SVG = 'http://www.w3.org/2000/svg';

function element(name, attributes, parent) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  parent.appendChild(node);
  return node;
}

function label(parent, x, y, text, anchor = 'start') {
  element('text', { x, y, 'text-anchor': anchor, class: 'label' }, parent).textContent = text;
}

function drawGrid(container, radius, strokeWidth) {
  const styles = Object.keys(LINE_STYLES);
  const cell = Math.max(MIN_CELL, 2 * radius + 2 * PADDING);
  const section = document.createElement('section');
  section.innerHTML = '<h2>Radius ' + radius + ' px</h2>';
  const svg = element('svg', {
    width: LABEL + styles.length * cell,
    height: HEADER + ROW_ORDER.length * cell,
  }, section);

  styles.forEach((style, column) =>
    label(svg, LABEL + column * cell + cell / 2, 16, LINE_STYLES[style], 'middle'));

  ROW_ORDER.forEach((type, row) => {
    const top = HEADER + row * cell;
    label(svg, 4, top + cell / 2 + 4, SHAPE_NAMES[type] + ' (' + type + ')');
    styles.forEach((lineStyle, column) => {
      const left = LABEL + column * cell;
      element('rect', { x: left + 2, y: top + 2, width: cell - 4, height: cell - 4, class: 'cell' }, svg);
      drawShape(svg, { type, center: [left + cell / 2, top + cell / 2], radius, lineStyle, strokeWidth });
    });
  });
  container.appendChild(section);
}

function drawAll(strokeWidth) {
  const container = document.getElementById('grids');
  container.replaceChildren();
  for (const radius of RADII) drawGrid(container, radius, strokeWidth);
}

function strokeWidthPicker() {
  const picker = document.getElementById('stroke-widths');
  for (const [name, width] of Object.entries(STROKE_WIDTHS)) {
    const button = document.createElement('button');
    button.textContent = name + ' (' + width + ' px)';
    button.onclick = () => {
      picker.querySelectorAll('button').forEach((other) => other.classList.toggle('active', other === button));
      drawAll(name);
    };
    picker.appendChild(button);
  }
  picker.querySelector('button').click();
}

strokeWidthPicker();

function drawSpirals() {
  const container = document.getElementById('spirals');
  const styles = ['solid', 'longDash', 'dashDot', 'dotted', 'wavy', 'zigzag'];
  const sections = [['Complete spirals', 1, null], ['A piece: strokes 3 to 7 of the complete spiral', 3, 7], ['Inner figure in the hole', 1, null]];
  const corners = [3, 4, 5, 6];
  sections.forEach(([title, from, to], index) => {
    const section = document.createElement('section');
    section.innerHTML = '<h2>' + title + '</h2>';
    const rows = index === 2 ? ['thin'] : Object.keys(STROKE_WIDTHS);
    const maxStrokes = { 3: 7, 4: 10, 5: 12, 6: 15 };
    const columns = index === 2 ? corners.map((c) => ({ c })) : styles.flatMap((lineStyle) => corners.filter((c) => lineStyle !== 'dotted' || c < 5).map((c) => ({ c, lineStyle })));
    const svg = element('svg', { width: LABEL + columns.length * 100, height: 1 }, section);
    let top = HEADER;
    let previous = null;
    columns.forEach(({ c, lineStyle }, column) => {
      if (lineStyle !== previous) { label(svg, LABEL + column * 100 + 4, 16, lineStyle || ''); previous = lineStyle; }
    });
    rows.forEach((strokeWidth) => {
      label(svg, 4, top + 54, index === 2 ? 'figures' : strokeWidth);
      columns.forEach(({ c, lineStyle = 'solid' }, column) => {
        const left = LABEL + column * 100;
        element('rect', { x: left + 1, y: top + 1, width: 98, height: 98, class: 'cell' }, svg);
        const gap = lineStyle === 'wavy' || lineStyle === 'zigzag' ? 8 : 6;
        const spiral = { corners: c, center: [left + 50, top + 50], from, to: to === null ? maxStrokes[c] : Math.min(to, maxStrokes[c]), lineStyle, strokeWidth, gap };
        try { drawSpiral(svg, spiral); } catch { label(svg, left + 50, top + 54, 'refused', 'middle'); }
        if (index === 2 && c > 3) {
          const hole = spiralHole(spiral);
          drawShape(svg, { type: 0, center: hole, radius: Math.max(2, spiralHoleRadius(spiral) - 4), fill: 'var(--text-primary)' });
        }
      });
      top += 100;
    });
    svg.setAttribute('height', top + 4);
    container.appendChild(section);
  });
}
drawSpirals();

function drawExtremes() {
  const container = document.getElementById('extremes');
  const NAMES = ['triangle', 'square', 'pentagon', 'hexagon'];
  const MAX_STROKES = { 3: 7, 4: 10, 5: 12, 6: 15 };
  const LONGEST_FIRST = { 6: { 3: 48, 4: 63, 5: 38, 6: 31 }, 8: { 3: 34, 4: 54, 5: 32, 6: 26 } };
  const variants = [6, 8].flatMap((gap) => [
    ['shortest, gap ' + gap + ', first stroke 15 px', 15, (c) => 1, gap],
    ['longest, gap ' + gap + ', first stroke 15 px', 15, (c) => MAX_STROKES[c], gap],
    ['shortest, gap ' + gap + ', longest first stroke', null, (c) => 1, gap],
    ['longest, gap ' + gap + ', longest first stroke', null, (c) => MAX_STROKES[c], gap],
  ]);
  const section = document.createElement('section');
  const svg = element('svg', { width: 8 * 130 + LABEL, height: HEADER + 4 * 130 }, section);
  variants.forEach(([title], column) => {
    const words = title.split(', ');
    label(svg, LABEL + column * 130 + 4, 12, words[0] + ', ' + words[1]);
    label(svg, LABEL + column * 130 + 4, 24, words[2]);
  });
  [3, 4, 5, 6].forEach((c, row) => {
    const top = HEADER + 12 + row * 130;
    label(svg, 4, top + 64, NAMES[c - 3] + ' ' + MAX_STROKES[c]);
    variants.forEach(([, first, strokes, gap], column) => {
      const left = LABEL + column * 130;
      element('rect', { x: left + 1, y: top + 1, width: 100, height: 100, class: 'cell' }, svg);
      drawSpiral(svg, { corners: c, center: [left + 51, top + 51], from: 1, to: strokes(c), firstStroke: first ?? LONGEST_FIRST[gap][c], gap });
    });
  });
  svg.setAttribute('height', HEADER + 12 + 4 * 130);
  container.appendChild(section);
}
drawExtremes();
`;
}

function page(shapesSource) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Outline preview – matrix-gauntlet</title>
<style>
  :root { --text-primary: #1f1f1f; --text-secondary: #6b6b6b; --surface-1: #ffffff; --border-strong: #c8c8c8; --page: #f4f4f2; }
  @media (prefers-color-scheme: dark) {
    :root { --text-primary: #ececec; --text-secondary: #a0a0a0; --surface-1: #262626; --border-strong: #4a4a4a; --page: #1a1a1a; }
  }
  body { margin: 24px; background: var(--page); color: var(--text-primary); font-family: system-ui, sans-serif; }
  h1 { font-size: 18px; font-weight: 600; }
  h2 { font-size: 15px; font-weight: 500; margin: 28px 0 8px; }
  .label { font-size: 12px; fill: var(--text-secondary); }
  .cell { fill: var(--surface-1); stroke: var(--border-strong); stroke-width: 1; }
  #stroke-widths { display: flex; gap: 8px; align-items: center; }
  #stroke-widths button { font: inherit; padding: 4px 12px; border: 1px solid var(--border-strong); border-radius: 6px;
    background: var(--surface-1); color: var(--text-primary); cursor: pointer; }
  #stroke-widths button.active { border-color: var(--text-primary); font-weight: 600; }
</style>
</head>
<body>
<h1>Outlines: shapes × line styles × sizes</h1>
<p>Generated by <code>pnpm build</code> from the compiled <code>shapes.js</code>. Do not edit by hand.</p>
<div id="stroke-widths">Stroke width:</div>
<div id="grids"></div>
<h1>Spirals</h1>
<div id="spirals"></div>
<h1>Shortest and longest spiral per polygon</h1>
<div id="extremes"></div>
<script>
${shapesSource}
${gridScript()}
</script>
</body>
</html>
`;
}

writeFileSync(OUTPUT, page(readFileSync(COMPILED, 'utf8')));
console.log('Preview written: tools/shapes/preview.html');
