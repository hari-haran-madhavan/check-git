import { add, distance, pointAlong, type Point } from './geometry';
import type { DesignDocument, Door, Partition } from './model';

/**
 * Pure, immutable operations on a DesignDocument.
 * Every edit returns a new document; failures are returned, never thrown or silently "fixed".
 */

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const fail = <T>(error: string): Result<T> => ({ ok: false, error });

/** Tolerance for floating-point comparisons, in mm. */
const EPSILON = 1e-6;

export const partitionLength = (p: Partition): number => distance(p.start, p.end);

export const findPartition = (doc: DesignDocument, id: string): Partition | undefined =>
  doc.partitions.find((p) => p.id === id);

export const findDoor = (doc: DesignDocument, id: string): Door | undefined =>
  doc.doors.find((d) => d.id === id);

export const doorsOnPartition = (doc: DesignDocument, partitionId: string): Door[] =>
  doc.doors.filter((d) => d.partitionId === partitionId);

function checkPartition(p: Partition): string | null {
  if (partitionLength(p) <= EPSILON) return 'A partition must have a non-zero length.';
  if (!(p.height > 0)) return 'Partition height must be greater than zero.';
  return null;
}

// ── Partitions ────────────────────────────────────────────────────────────────

export function addPartition(doc: DesignDocument, partition: Partition): Result<DesignDocument> {
  if (findPartition(doc, partition.id)) return fail(`Partition ${partition.id} already exists.`);
  const problem = checkPartition(partition);
  if (problem) return fail(problem);
  return ok({ ...doc, partitions: [...doc.partitions, partition] });
}

/**
 * Changes partition geometry. Doors are left untouched; if they no longer fit,
 * validateDocument() reports it so the user decides how to fix it.
 */
export function updatePartition(
  doc: DesignDocument,
  id: string,
  patch: Partial<Pick<Partition, 'start' | 'end' | 'height'>>,
): Result<DesignDocument> {
  const current = findPartition(doc, id);
  if (!current) return fail(`Partition ${id} not found.`);
  const next: Partition = { ...current, ...patch };
  const problem = checkPartition(next);
  if (problem) return fail(problem);
  return ok({ ...doc, partitions: doc.partitions.map((p) => (p.id === id ? next : p)) });
}

/** Keeps the start point and direction; moves the end point. */
export function setPartitionLength(doc: DesignDocument, id: string, length: number): Result<DesignDocument> {
  const current = findPartition(doc, id);
  if (!current) return fail(`Partition ${id} not found.`);
  if (!(length > 0)) return fail('Length must be greater than zero.');
  return updatePartition(doc, id, { end: pointAlong(current.start, current.end, length) });
}

export function translatePartition(doc: DesignDocument, id: string, delta: Point): Result<DesignDocument> {
  const current = findPartition(doc, id);
  if (!current) return fail(`Partition ${id} not found.`);
  return updatePartition(doc, id, { start: add(current.start, delta), end: add(current.end, delta) });
}

/** Removes the partition and the doors hosted on it. */
export function removePartition(doc: DesignDocument, id: string): DesignDocument {
  return {
    ...doc,
    partitions: doc.partitions.filter((p) => p.id !== id),
    doors: doc.doors.filter((d) => d.partitionId !== id),
  };
}

// ── Doors ─────────────────────────────────────────────────────────────────────

/** Returns a reason the door cannot sit on its partition, or null if it fits. */
export function checkDoorFits(doc: DesignDocument, door: Door): string | null {
  const partition = findPartition(doc, door.partitionId);
  if (!partition) return 'The door is not on an existing partition.';
  if (!(door.width > 0)) return 'Door width must be greater than zero.';
  if (!(door.height > 0)) return 'Door height must be greater than zero.';
  if (door.offset < -EPSILON) return 'Door offset cannot be negative.';
  if (door.offset + door.width > partitionLength(partition) + EPSILON) {
    return 'The door extends beyond the end of the partition.';
  }
  if (door.height > partition.height + EPSILON) return 'The door is taller than the partition.';
  const overlaps = doorsOnPartition(doc, door.partitionId).some(
    (other) =>
      other.id !== door.id &&
      door.offset < other.offset + other.width - EPSILON &&
      other.offset < door.offset + door.width - EPSILON,
  );
  if (overlaps) return 'The door overlaps another door on the same partition.';
  return null;
}

export function addDoor(doc: DesignDocument, door: Door): Result<DesignDocument> {
  if (findDoor(doc, door.id)) return fail(`Door ${door.id} already exists.`);
  const problem = checkDoorFits(doc, door);
  if (problem) return fail(problem);
  return ok({ ...doc, doors: [...doc.doors, door] });
}

export function updateDoor(
  doc: DesignDocument,
  id: string,
  patch: Partial<Pick<Door, 'offset' | 'width' | 'height'>>,
): Result<DesignDocument> {
  const current = findDoor(doc, id);
  if (!current) return fail(`Door ${id} not found.`);
  const next: Door = { ...current, ...patch };
  const problem = checkDoorFits(doc, next);
  if (problem) return fail(problem);
  return ok({ ...doc, doors: doc.doors.map((d) => (d.id === id ? next : d)) });
}

export function removeDoor(doc: DesignDocument, id: string): DesignDocument {
  return { ...doc, doors: doc.doors.filter((d) => d.id !== id) };
}

// ── Validation ────────────────────────────────────────────────────────────────

export interface Issue {
  readonly severity: 'error' | 'warning';
  readonly message: string;
  readonly ref: { readonly kind: 'partition' | 'door'; readonly id: string };
}

/** Whole-document checks, e.g. doors that stopped fitting after a partition edit. */
export function validateDocument(doc: DesignDocument): Issue[] {
  const issues: Issue[] = [];
  for (const p of doc.partitions) {
    const problem = checkPartition(p);
    if (problem) issues.push({ severity: 'error', message: problem, ref: { kind: 'partition', id: p.id } });
  }
  for (const d of doc.doors) {
    const problem = checkDoorFits(doc, d);
    if (problem) issues.push({ severity: 'error', message: problem, ref: { kind: 'door', id: d.id } });
  }
  return issues;
}
