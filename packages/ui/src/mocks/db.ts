import type { DesignDocument, DesignSummary, Project, ProjectStatus, User } from '@configurator/shared';

/** In-browser mock database, persisted to localStorage so data survives reloads. Dev only. */

interface UserRecord extends User {
  password: string;
}

interface ProjectRecord {
  id: string;
  name: string;
  client: string;
  location: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DesignRecord {
  id: string;
  projectId: string;
  name: string;
  document: DesignDocument;
  createdAt: string;
  updatedAt: string;
}

interface MockDb {
  users: UserRecord[];
  projects: ProjectRecord[];
  designs: DesignRecord[];
}

const STORAGE_KEY = 'gpc-mock-db-v1';
let cache: MockDb | null = null;

function seed(): MockDb {
  const now = new Date().toISOString();
  const lShape: DesignDocument = {
    schemaVersion: 1,
    partitions: [
      { id: 'seed-p1', start: { x: 0, y: 0 }, end: { x: 6000, y: 0 }, height: 2700 },
      { id: 'seed-p2', start: { x: 6000, y: 0 }, end: { x: 6000, y: 4000 }, height: 2700 },
    ],
    doors: [{ id: 'seed-d1', partitionId: 'seed-p1', offset: 1000, width: 900, height: 2100 }],
  };
  return {
    users: [{ id: 'u1', name: 'Demo Designer', email: 'designer@example.com', password: 'password' }],
    projects: [
      { id: 'proj-1', name: 'Sample Office Fit-out', client: 'Sample Client A', location: 'Chennai', status: 'active', createdAt: now, updatedAt: now },
      { id: 'proj-2', name: 'Meeting Room Refresh', client: 'Sample Client B', location: 'Bengaluru', status: 'active', createdAt: now, updatedAt: now },
    ],
    designs: [
      { id: 'des-1', projectId: 'proj-1', name: 'Level 2 – Option A', document: lShape, createdAt: now, updatedAt: now },
      { id: 'des-2', projectId: 'proj-1', name: 'Level 2 – Option B', document: { schemaVersion: 1, partitions: [], doors: [] }, createdAt: now, updatedAt: now },
    ],
  };
}

export function db(): MockDb {
  if (!cache) {
    const raw = localStorage.getItem(STORAGE_KEY);
    cache = raw ? (JSON.parse(raw) as MockDb) : seed();
    if (!raw) persist();
  }
  return cache;
}

export function persist(): void {
  if (cache) localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
}

export const newId = (): string => crypto.randomUUID();
export const nowIso = (): string => new Date().toISOString();

export function toProject(p: ProjectRecord): Project {
  return { ...p, designCount: db().designs.filter((d) => d.projectId === p.id).length };
}

export function toDesignSummary(d: DesignRecord): DesignSummary {
  const { document, ...rest } = d;
  return { ...rest, partitionCount: document.partitions.length, doorCount: document.doors.length };
}

export function touchProject(projectId: string): void {
  const project = db().projects.find((p) => p.id === projectId);
  if (project) project.updatedAt = nowIso();
}
