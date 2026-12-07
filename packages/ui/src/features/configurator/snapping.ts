import { constrainOrthogonal, distance, snapToGrid, type DesignDocument, type Point } from '@configurator/shared';
import { ENDPOINT_SNAP_PX, GRID_SNAP_MM } from './editor-settings';

interface SnapOptions {
  doc: DesignDocument;
  /** Current zoom (screen px per mm) so the endpoint tolerance is constant on screen. */
  scale: number;
  /** Anchor point when drawing or dragging one end of a segment. */
  from?: Point | null;
  orthogonal?: boolean;
  excludePartitionId?: string;
}

/** Snap priority: existing partition endpoints, then grid. Orthogonal constraint applies to both. */
export function snapPoint(raw: Point, { doc, scale, from, orthogonal, excludePartitionId }: SnapOptions): Point {
  const constrain = (p: Point) => (from && orthogonal ? constrainOrthogonal(from, p) : p);
  const target = constrain(raw);

  let best: Point | null = null;
  let bestDistance = ENDPOINT_SNAP_PX / scale;
  for (const partition of doc.partitions) {
    if (partition.id === excludePartitionId) continue;
    for (const endpoint of [partition.start, partition.end]) {
      const d = distance(endpoint, target);
      if (d <= bestDistance) {
        best = endpoint;
        bestDistance = d;
      }
    }
  }
  if (best) return best;

  return constrain(snapToGrid(target, GRID_SNAP_MM));
}
