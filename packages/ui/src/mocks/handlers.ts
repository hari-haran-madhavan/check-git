import { delay, http, HttpResponse } from 'msw';
import type {
  DesignInput,
  LoginRequest,
  LoginResponse,
  ProjectInput,
  ProjectPatch,
  SaveDesignDocumentRequest,
} from '@configurator/shared';
import { db, newId, nowIso, persist, toDesignSummary, toProject, touchProject, type DesignRecord } from './db';

const API = import.meta.env.VITE_API_BASE_URL ?? '/api';
const LATENCY_MS = 200;

const fail = (status: number, message: string) => HttpResponse.json({ message }, { status });

/** Returns a 401 response when the bearer token doesn't match a mock user. */
function requireAuth(request: Request) {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '');
  const user = db().users.find((u) => `mock-token-${u.id}` === token);
  return user ? null : fail(401, 'Your session has expired. Please sign in again.');
}

export const handlers = [
  // ── Auth ────────────────────────────────────────────────────────────────────
  http.post(`${API}/auth/login`, async ({ request }) => {
    await delay(LATENCY_MS);
    const { email, password } = (await request.json()) as LoginRequest;
    const user = db().users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (!user) return fail(401, 'Invalid email or password.');
    const { password: _omit, ...publicUser } = user;
    return HttpResponse.json<LoginResponse>({ token: `mock-token-${user.id}`, user: publicUser });
  }),

  // ── Projects ────────────────────────────────────────────────────────────────
  http.get(`${API}/projects`, async ({ request }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const projects = [...db().projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return HttpResponse.json(projects.map(toProject));
  }),

  http.post(`${API}/projects`, async ({ request }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const input = (await request.json()) as ProjectInput;
    if (!input.name?.trim()) return fail(400, 'Project name is required.');
    const now = nowIso();
    const record = { id: newId(), ...input, status: 'active' as const, createdAt: now, updatedAt: now };
    db().projects.push(record);
    persist();
    return HttpResponse.json(toProject(record), { status: 201 });
  }),

  http.get(`${API}/projects/:projectId`, async ({ request, params }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const project = db().projects.find((p) => p.id === params.projectId);
    return project ? HttpResponse.json(toProject(project)) : fail(404, 'Project not found.');
  }),

  http.patch(`${API}/projects/:projectId`, async ({ request, params }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const project = db().projects.find((p) => p.id === params.projectId);
    if (!project) return fail(404, 'Project not found.');
    const patch = (await request.json()) as ProjectPatch;
    if (patch.name !== undefined && !patch.name.trim()) return fail(400, 'Project name is required.');
    Object.assign(project, patch, { updatedAt: nowIso() });
    persist();
    return HttpResponse.json(toProject(project));
  }),

  http.delete(`${API}/projects/:projectId`, async ({ request, params }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const data = db();
    if (!data.projects.some((p) => p.id === params.projectId)) return fail(404, 'Project not found.');
    data.projects = data.projects.filter((p) => p.id !== params.projectId);
    data.designs = data.designs.filter((d) => d.projectId !== params.projectId);
    persist();
    return new HttpResponse(null, { status: 204 });
  }),

  // ── Designs ─────────────────────────────────────────────────────────────────
  http.get(`${API}/projects/:projectId/designs`, async ({ request, params }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const designs = db()
      .designs.filter((d) => d.projectId === params.projectId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return HttpResponse.json(designs.map(toDesignSummary));
  }),

  http.post(`${API}/projects/:projectId/designs`, async ({ request, params }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const projectId = String(params.projectId);
    if (!db().projects.some((p) => p.id === projectId)) return fail(404, 'Project not found.');
    const { name } = (await request.json()) as DesignInput;
    if (!name?.trim()) return fail(400, 'Design name is required.');
    const now = nowIso();
    const record: DesignRecord = {
      id: newId(),
      projectId,
      name: name.trim(),
      document: { schemaVersion: 1, partitions: [], doors: [] },
      createdAt: now,
      updatedAt: now,
    };
    db().designs.push(record);
    touchProject(projectId);
    persist();
    return HttpResponse.json({ ...toDesignSummary(record), document: record.document }, { status: 201 });
  }),

  http.get(`${API}/designs/:designId`, async ({ request, params }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const design = db().designs.find((d) => d.id === params.designId);
    return design ? HttpResponse.json({ ...toDesignSummary(design), document: design.document }) : fail(404, 'Design not found.');
  }),

  http.patch(`${API}/designs/:designId`, async ({ request, params }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const { name } = (await request.json()) as DesignInput;
    if (!name?.trim()) return fail(400, 'Design name is required.');
    return designResponse(String(params.designId), (d) => (d.name = name.trim()));
  }),

  http.put(`${API}/designs/:designId/document`, async ({ request, params }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const { document } = (await request.json()) as SaveDesignDocumentRequest;
    if (document?.schemaVersion !== 1) return fail(400, 'Unsupported document schema version.');
    return designResponse(String(params.designId), (d) => (d.document = document));
  }),

  http.post(`${API}/designs/:designId/duplicate`, async ({ request, params }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const source = db().designs.find((d) => d.id === params.designId);
    if (!source) return fail(404, 'Design not found.');
    const now = nowIso();
    const copy: DesignRecord = {
      ...structuredClone(source),
      id: newId(),
      name: `Copy of ${source.name}`,
      createdAt: now,
      updatedAt: now,
    };
    db().designs.push(copy);
    touchProject(copy.projectId);
    persist();
    return HttpResponse.json({ ...toDesignSummary(copy), document: copy.document }, { status: 201 });
  }),

  http.delete(`${API}/designs/:designId`, async ({ request, params }) => {
    await delay(LATENCY_MS);
    const denied = requireAuth(request);
    if (denied) return denied;
    const data = db();
    const design = data.designs.find((d) => d.id === params.designId);
    if (!design) return fail(404, 'Design not found.');
    data.designs = data.designs.filter((d) => d.id !== design.id);
    touchProject(design.projectId);
    persist();
    return new HttpResponse(null, { status: 204 });
  }),
];

/** Apply a mutation to a design and respond with the full Design (summary + document). */
function designResponse(id: string, mutate: (d: DesignRecord) => void) {
  const design = db().designs.find((d) => d.id === id);
  if (!design) return fail(404, 'Design not found.');
  mutate(design);
  design.updatedAt = nowIso();
  touchProject(design.projectId);
  persist();
  return HttpResponse.json({ ...toDesignSummary(design), document: design.document });
}
