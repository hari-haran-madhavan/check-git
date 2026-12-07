import type { DesignDocument } from '../design/model';

/**
 * HTTP API contracts shared by UI and API. Timestamps are ISO-8601 strings.
 * Draft: these shapes back the MSW mock today and are the starting point for the real API.
 */

export interface ApiErrorBody {
  message: string;
  code?: string;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

// ── Projects ──────────────────────────────────────────────────────────────────

export type ProjectStatus = 'active' | 'archived';

export interface Project {
  id: string;
  name: string;
  client: string;
  location: string;
  status: ProjectStatus;
  designCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectInput {
  name: string;
  client: string;
  location: string;
}

export type ProjectPatch = Partial<ProjectInput> & { status?: ProjectStatus };

// ── Designs ───────────────────────────────────────────────────────────────────

export interface DesignSummary {
  id: string;
  projectId: string;
  name: string;
  partitionCount: number;
  doorCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Design extends DesignSummary {
  document: DesignDocument;
}

export interface DesignInput {
  name: string;
}

export interface SaveDesignDocumentRequest {
  document: DesignDocument;
}
