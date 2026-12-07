import { describe, expect, it } from 'vitest';
import { emptyDocument, type DesignDocument, type Door, type Partition } from './model';
import {
  addDoor,
  addPartition,
  partitionLength,
  removePartition,
  setPartitionLength,
  translatePartition,
  updateDoor,
  validateDocument,
} from './ops';
import { constrainOrthogonal, projectOffset } from './geometry';

const wall: Partition = { id: 'p1', start: { x: 0, y: 0 }, end: { x: 3000, y: 0 }, height: 2700 };
const door: Door = { id: 'd1', partitionId: 'p1', offset: 500, width: 900, height: 2100 };

function unwrap(r: { ok: true; value: DesignDocument } | { ok: false; error: string }): DesignDocument {
  if (!r.ok) throw new Error(r.error);
  return r.value;
}

const withWall = () => unwrap(addPartition(emptyDocument(), wall));
const withDoor = () => unwrap(addDoor(withWall(), door));

describe('partitions', () => {
  it('adds a partition without mutating the input', () => {
    const before = emptyDocument();
    const after = withWall();
    expect(before.partitions).toHaveLength(0);
    expect(after.partitions).toEqual([wall]);
  });

  it('rejects zero-length partitions', () => {
    const r = addPartition(emptyDocument(), { ...wall, end: wall.start });
    expect(r.ok).toBe(false);
  });

  it('sets length along the existing direction', () => {
    const doc = unwrap(setPartitionLength(withWall(), 'p1', 1200));
    expect(doc.partitions[0]?.end).toEqual({ x: 1200, y: 0 });
  });

  it('translates both endpoints', () => {
    const doc = unwrap(translatePartition(withWall(), 'p1', { x: 100, y: 50 }));
    expect(doc.partitions[0]?.start).toEqual({ x: 100, y: 50 });
    expect(partitionLength(doc.partitions[0]!)).toBe(3000);
  });

  it('removes hosted doors with the partition', () => {
    const doc = removePartition(withDoor(), 'p1');
    expect(doc.partitions).toHaveLength(0);
    expect(doc.doors).toHaveLength(0);
  });
});

describe('doors', () => {
  it('accepts a door that fits', () => {
    expect(withDoor().doors).toEqual([door]);
  });

  it('rejects a door beyond the partition end', () => {
    expect(addDoor(withWall(), { ...door, offset: 2500 }).ok).toBe(false);
  });

  it('rejects a door taller than the partition', () => {
    expect(addDoor(withWall(), { ...door, height: 2800 }).ok).toBe(false);
  });

  it('rejects overlapping doors but allows touching ones', () => {
    const doc = withDoor();
    expect(addDoor(doc, { ...door, id: 'd2', offset: 1000 }).ok).toBe(false);
    expect(addDoor(doc, { ...door, id: 'd2', offset: 1400 }).ok).toBe(true);
  });

  it('validates door updates', () => {
    expect(updateDoor(withDoor(), 'd1', { width: 5000 }).ok).toBe(false);
    expect(unwrap(updateDoor(withDoor(), 'd1', { width: 1000 })).doors[0]?.width).toBe(1000);
  });
});

describe('validateDocument', () => {
  it('reports doors that stop fitting after a partition is shortened', () => {
    const doc = unwrap(setPartitionLength(withDoor(), 'p1', 1000));
    const issues = validateDocument(doc);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.ref).toEqual({ kind: 'door', id: 'd1' });
  });

  it('is clean for a valid document', () => {
    expect(validateDocument(withDoor())).toEqual([]);
  });
});

describe('geometry', () => {
  it('projects and clamps onto a segment', () => {
    expect(projectOffset({ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 400, y: 300 })).toBe(400);
    expect(projectOffset({ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: -50, y: 0 })).toBe(0);
  });

  it('constrains to the dominant axis', () => {
    expect(constrainOrthogonal({ x: 0, y: 0 }, { x: 500, y: 40 })).toEqual({ x: 500, y: 0 });
    expect(constrainOrthogonal({ x: 0, y: 0 }, { x: 40, y: 500 })).toEqual({ x: 0, y: 500 });
  });
});
