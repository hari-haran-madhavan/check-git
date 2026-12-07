import type { DesignDocument, Point } from '@configurator/shared';
import { MAX_SCALE, MIN_SCALE } from './editor-settings';

/** Canvas viewport: screen = world * scale + (x, y). */
export interface View {
  x: number;
  y: number;
  scale: number;
}

export const clampScale = (s: number): number => Math.min(Math.max(s, MIN_SCALE), MAX_SCALE);

export const toWorld = (view: View, screen: Point): Point => ({
  x: (screen.x - view.x) / view.scale,
  y: (screen.y - view.y) / view.scale,
});

/** Zoom by `factor`, keeping the world point under `screen` fixed. */
export function zoomAt(view: View, screen: Point, factor: number): View {
  const scale = clampScale(view.scale * factor);
  const world = toWorld(view, screen);
  return { scale, x: screen.x - world.x * scale, y: screen.y - world.y * scale };
}

export function fitView(doc: DesignDocument, width: number, height: number, padding = 80): View {
  const points = doc.partitions.flatMap((p) => [p.start, p.end]);
  if (points.length === 0 || width === 0 || height === 0) return { x: padding, y: padding, scale: 0.08 };

  const minX = Math.min(...points.map((p) => p.x));
  const maxX = Math.max(...points.map((p) => p.x));
  const minY = Math.min(...points.map((p) => p.y));
  const maxY = Math.max(...points.map((p) => p.y));
  const w = Math.max(maxX - minX, 1000);
  const h = Math.max(maxY - minY, 1000);
  const scale = clampScale(Math.min((width - 2 * padding) / w, (height - 2 * padding) / h));
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return { scale, x: width / 2 - cx * scale, y: height / 2 - cy * scale };
}

/** Smallest "nice" grid spacing that is at least `minPx` apart on screen. */
export function gridSpacing(scale: number, minPx = 8): number {
  for (const step of [10, 50, 100, 500, 1000, 5000, 10000, 50000]) {
    if (step * scale >= minPx) return step;
  }
  return 100000;
}
