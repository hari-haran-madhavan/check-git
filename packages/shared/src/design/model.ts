import type { Point } from './geometry';

/**
 * The design document is the single source of truth for a layout.
 * It is plain, serialisable data: renderers (Konva, Three.js) and the BOM engine
 * read it; they never own it. All lengths are millimetres.
 */

export interface Partition {
  readonly id: string;
  readonly start: Point;
  readonly end: Point;
  readonly height: number;
}

export interface Door {
  readonly id: string;
  readonly partitionId: string;
  /** Distance from the partition's start point to the door's near edge. */
  readonly offset: number;
  readonly width: number;
  readonly height: number;
}

export interface DesignDocument {
  readonly schemaVersion: 1;
  readonly partitions: readonly Partition[];
  readonly doors: readonly Door[];
}

export const emptyDocument = (): DesignDocument => ({
  schemaVersion: 1,
  partitions: [],
  doors: [],
});
