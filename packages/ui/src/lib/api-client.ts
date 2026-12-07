import type { ApiErrorBody } from '@configurator/shared';
import { useSession } from '../features/auth/session-store';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

/** Every failed request becomes an ApiError with a readable message. Nothing is swallowed. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * Typed fetch wrapper used by every TanStack queryFn/mutationFn.
 * Throws ApiError on failure. TanStack Query catches the throw and exposes it as
 * `query.error` / `mutation.error`, so components can show `error.message`.
 */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  // Not a React component, so no hooks: getState() reads the Zustand store directly.
  const token = useSession.getState().token;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.');
  }

  if (response.status === 401 && token) {
    // Token expired or revoked: drop the session so RequireAuth redirects to login.
    useSession.getState().clear();
  }

  if (!response.ok) {
    let message = `Request failed (${response.status} ${response.statusText})`;
    let code: string | undefined;
    try {
      const body = (await response.json()) as Partial<ApiErrorBody>;
      if (body.message) message = body.message;
      code = body.code;
    } catch {
      // Non-JSON error body; keep the status-based message.
    }
    throw new ApiError(response.status, message, code);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
