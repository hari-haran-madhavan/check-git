/** 2D geometry helpers. All coordinates are millimetres in plan (world) space. */

export interface Point {
  readonly x: number;
  readonly y: number;
}

export const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Point, k: number): Point => ({ x: a.x * k, y: a.y * k });
export const distance = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);
export const samePoint = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;

/** Point at `along` mm from `a` towards `b`. */
export function pointAlong(a: Point, b: Point, along: number): Point {
  const len = distance(a, b);
  if (len === 0) return a;
  return add(a, scale(sub(b, a), along / len));
}

/** Distance along segment a→b of the projection of `p`, clamped to [0, length]. */
export function projectOffset(a: Point, b: Point, p: Point): number {
  const len = distance(a, b);
  if (len === 0) return 0;
  const d = sub(b, a);
  const t = ((p.x - a.x) * d.x + (p.y - a.y) * d.y) / (len * len);
  return Math.min(Math.max(t, 0), 1) * len;
}

export function snapToGrid(p: Point, step: number): Point {
  return { x: Math.round(p.x / step) * step, y: Math.round(p.y / step) * step };
}

/** Constrain `to` so the segment from→to is horizontal or vertical (whichever is closer). */
export function constrainOrthogonal(from: Point, to: Point): Point {
  return Math.abs(to.x - from.x) >= Math.abs(to.y - from.y)
    ? { x: to.x, y: from.y }
    : { x: from.x, y: to.y };
}
