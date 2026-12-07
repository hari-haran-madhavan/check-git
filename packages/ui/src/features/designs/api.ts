import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  Design,
  DesignDocument,
  DesignInput,
  DesignSummary,
  SaveDesignDocumentRequest,
} from '@configurator/shared';
import { apiFetch } from '../../lib/api-client';
import { projectKeys } from '../projects/api';

/**
 * Cache keys for designs. Lists of designs live under the project key
 * (['projects', id, 'designs']); a single full design lives under ['designs', id].
 * See projects/api.ts for how query keys and invalidation work.
 */
export const designKeys = {
  detail: (id: string) => ['designs', id] as const,
};

/** Design summaries (no geometry) for one project's dashboard cards. */
export function useDesigns(projectId: string) {
  return useQuery({
    queryKey: projectKeys.designs(projectId),
    queryFn: ({ signal }) => apiFetch<DesignSummary[]>(`/projects/${projectId}/designs`, { signal }),
  });
}

/**
 * One full design, including its document, for the configurator.
 *
 * refetchOnWindowFocus: false — by default TanStack refetches stale queries when the tab
 * regains focus. The configurator copies the document into the Zustand editor store once
 * and edits it there, so a silent refetch is pointless and could confuse the "loaded" check.
 */
export function useDesign(id: string) {
  return useQuery({
    queryKey: designKeys.detail(id),
    queryFn: ({ signal }) => apiFetch<Design>(`/designs/${id}`, { signal }),
    refetchOnWindowFocus: false,
  });
}

/**
 * After any design change, refresh what depends on it:
 *  - the project's design list (names, counts, updated time)
 *  - the project detail and the project list (designCount, updatedAt)
 *
 * `exact: true` matches ONLY that exact key, not its children. Without it,
 * invalidating ['projects'] would also refetch every project's design list.
 */
function useInvalidateProject() {
  const qc = useQueryClient();
  return (projectId: string) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: projectKeys.designs(projectId) }),
      qc.invalidateQueries({ queryKey: projectKeys.detail(projectId), exact: true }),
      qc.invalidateQueries({ queryKey: projectKeys.all, exact: true }),
    ]);
}

/** Creates an empty design. The caller navigates to it in mutate()'s own onSuccess. */
export function useCreateDesign(projectId: string) {
  const invalidate = useInvalidateProject();
  return useMutation({
    mutationFn: (input: DesignInput) =>
      apiFetch<Design>(`/projects/${projectId}/designs`, { method: 'POST', body: input }),
    onSuccess: () => invalidate(projectId),
  });
}

/** Renames a design: puts the returned design in the cache (setQueryData), then refreshes the lists. */
export function useRenameDesign() {
  const qc = useQueryClient();
  const invalidate = useInvalidateProject();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      apiFetch<Design>(`/designs/${id}`, { method: 'PATCH', body: { name } satisfies DesignInput }),
    onSuccess: (design) => {
      qc.setQueryData(designKeys.detail(design.id), design);
      return invalidate(design.projectId);
    },
  });
}

/** The server copies the design ("Copy of …"); we only need to refresh the list. */
export function useDuplicateDesign() {
  const invalidate = useInvalidateProject();
  return useMutation({
    mutationFn: (id: string) => apiFetch<Design>(`/designs/${id}/duplicate`, { method: 'POST' }),
    onSuccess: (design) => invalidate(design.projectId),
  });
}

/**
 * Deletes a design. The variables include projectId (unused by the request) so onSuccess
 * knows which project's lists to refresh. removeQueries drops the deleted design's cache entry.
 */
export function useDeleteDesign() {
  const qc = useQueryClient();
  const invalidate = useInvalidateProject();
  return useMutation({
    mutationFn: ({ id }: { id: string; projectId: string }) =>
      apiFetch<void>(`/designs/${id}`, { method: 'DELETE' }),
    onSuccess: (_void, { id, projectId }) => {
      qc.removeQueries({ queryKey: designKeys.detail(id) });
      return invalidate(projectId);
    },
  });
}

/**
 * Saves the editor's document.
 * Hook-level onSuccess (here) updates the cache. The component also passes its own onSuccess
 * to mutate() to mark the editor clean. Both run: the hook's first, then the component's.
 */
export function useSaveDesignDocument(id: string) {
  const qc = useQueryClient();
  const invalidate = useInvalidateProject();
  return useMutation({
    mutationFn: (document: DesignDocument) =>
      apiFetch<Design>(`/designs/${id}/document`, {
        method: 'PUT',
        body: { document } satisfies SaveDesignDocumentRequest,
      }),
    onSuccess: (design) => {
      qc.setQueryData(designKeys.detail(design.id), design);
      return invalidate(design.projectId);
    },
  });
}
