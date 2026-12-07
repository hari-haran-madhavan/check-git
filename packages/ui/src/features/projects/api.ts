import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Project, ProjectInput, ProjectPatch } from '@configurator/shared';
import { apiFetch } from '../../lib/api-client';

/**
 * Query keys
 * ----------
 * Every cached query is identified by an array key. Keys are hierarchical: invalidating
 * ['projects'] also matches ['projects', 'abc'] and ['projects', 'abc', 'designs'],
 * because they all START with 'projects'. Keeping every key in one factory object avoids typos and
 * makes it easy to see what gets refreshed after a change.
 *
 * `as const` makes TypeScript treat the key as a fixed tuple rather than string[].
 */
export const projectKeys = {
  all: ['projects'] as const,
  detail: (id: string) => ['projects', id] as const,
  designs: (id: string) => ['projects', id, 'designs'] as const,
};

/**
 * Lists all projects.
 *
 * TanStack Query — useQuery
 * -------------------------
 *  - queryKey: where the result is cached (see projectKeys above).
 *  - queryFn: fetches the data. TanStack passes it a context object; `signal` is an
 *    AbortSignal that cancels the HTTP request if the component unmounts mid-request.
 *
 * Useful fields on the result:
 *   data       // the cached result, or undefined before the first successful load
 *   isPending  // true until data exists for the first time (show skeletons)
 *   isFetching // true during ANY fetch, including background refetches
 *   error      // the thrown error, or null
 *   refetch()  // fetch again manually
 *
 * By default it also refetches stale data automatically when the window regains focus
 * or the network reconnects.
 */
export function useProjects() {
  return useQuery({
    queryKey: projectKeys.all,
    queryFn: ({ signal }) => apiFetch<Project[]>('/projects', { signal }),
  });
}

/**
 * One project.
 *  - enabled: when false, the query doesn't run at all. Here we wait until we actually have an id
 *    (e.g. the configurator only learns the projectId after the design has loaded).
 */
export function useProject(id: string | undefined) {
  return useQuery({
    queryKey: projectKeys.detail(id ?? ''),
    queryFn: ({ signal }) => apiFetch<Project>(`/projects/${id}`, { signal }),
    enabled: Boolean(id),
  });
}

/**
 * Creates a project.
 *
 * invalidateQueries({ queryKey })
 * --------------------------------
 * Marks every matching cached query as stale and refetches the ones currently on screen.
 * This is the usual way to say "the server data changed, reload it".
 * Returning its promise from onSuccess makes the mutation stay `isPending` until the
 * refetch finishes, so the UI never shows the old list after a "successful" create.
 */
export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ProjectInput) => apiFetch<Project>('/projects', { method: 'POST', body: input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: projectKeys.all }),
  });
}

/**
 * Edits or archives a project.
 *
 * setQueryData(key, value)
 * ------------------------
 * Writes a value straight into the cache with no request. The server already returned
 * the updated project, so we put it in the detail cache, then invalidate the list
 * (counts and sort order may have changed).
 */
export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: ProjectPatch }) =>
      apiFetch<Project>(`/projects/${id}`, { method: 'PATCH', body: patch }),
    onSuccess: (project) => {
      qc.setQueryData(projectKeys.detail(project.id), project);
      return qc.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

/**
 * Deletes a project.
 *
 * removeQueries({ queryKey })
 * ---------------------------
 * Drops matching entries from the cache entirely. Unlike invalidate, nothing refetches, which is
 * what we want for something that no longer exists (a refetch would just return 404).
 * onSuccess's second argument is the variables passed to mutate(), here the project id.
 */
export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/projects/${id}`, { method: 'DELETE' }),
    onSuccess: (_void, id) => {
      qc.removeQueries({ queryKey: projectKeys.detail(id) });
      return qc.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}
