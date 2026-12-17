// Points along SVG path data of the commands the renderer writes (M, L, A with equal radii, Z), so tests can
// measure a drawn outline whether it is written as points or as arcs.
type Point = [number, number];

/** Points per arc command when sampling it. */
const ARC_SAMPLES = 64;
const COMMAND = /([MLAZ])([^MLAZ]*)/g;

export function pathPoints(d: string): Point[] {
  const points: Point[] = [];
  let current: Point = [0, 0];
  let start: Point = [0, 0];
  for (const [, command, rest] of d.matchAll(COMMAND)) {
    const numbers = (rest ?? '').trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (command === 'M' || command === 'L') {
      current = [numbers[0] ?? 0, numbers[1] ?? 0];
      if (command === 'M') start = current;
      points.push(current);
    } else if (command === 'A') {
      const [radius = 0, , , large = 0, sweep = 0, x = 0, y = 0] = numbers;
      points.push(...arcPoints(current, [x, y], radius, large === 1, sweep === 1));
      current = [x, y];
    } else {
      points.push(start);
      current = start;
    }
  }
  return points;
}

/** Endpoint to center parameterization of an SVG arc (SVG 1.1, F.6.5) with equal radii and no rotation. */
function arcPoints([x1, y1]: Point, [x2, y2]: Point, givenRadius: number, large: boolean, sweep: boolean): Point[] {
  const [hx, hy] = [(x1 - x2) / 2, (y1 - y2) / 2];
  const radius = Math.max(givenRadius, Math.hypot(hx, hy));
  const factor = Math.sqrt(Math.max(0, (radius ** 2 - hx ** 2 - hy ** 2) / (hx ** 2 + hy ** 2))) * (large === sweep ? -1 : 1);
  const [cx, cy] = [factor * hy + (x1 + x2) / 2, -factor * hx + (y1 + y2) / 2];
  const from = Math.atan2(y1 - cy, x1 - cx);
  let span = Math.atan2(y2 - cy, x2 - cx) - from;
  if (sweep && span < 0) span += 2 * Math.PI;
  if (!sweep && span > 0) span -= 2 * Math.PI;
  return Array.from({ length: ARC_SAMPLES }, (_, step): Point => {
    const angle = from + (span * (step + 1)) / ARC_SAMPLES;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  });
}

/** Largest distance from any of `points` to the polyline through `path`. */
export function largestDistance(points: readonly Point[], path: readonly Point[]): number {
  return Math.max(...points.map((point) => Math.min(...path.slice(1).map((end, index) => distanceToSegment(point, path[index] as Point, end)))));
}

function distanceToSegment([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
