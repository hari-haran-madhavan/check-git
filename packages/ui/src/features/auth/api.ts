import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { LoginRequest, LoginResponse } from '@configurator/shared';
import { apiFetch } from '../../lib/api-client';
import { useSession } from './session-store';

/**
 * Login request.
 *
 * TanStack Query — useMutation
 * ----------------------------
 * Use useQuery to READ data and useMutation to CHANGE data (POST/PUT/PATCH/DELETE) or for
 * one-off actions like login. A mutation does nothing until you call `mutate(variables)`.
 *
 *  - mutationFn: the async function that performs the request. It receives the variables
 *    passed to mutate().
 *  - onSuccess: runs after mutationFn resolves. It receives (data, variables).
 *
 * The returned object gives the component:
 *   login.mutate({ email, password })  // start the request
 *   login.isPending                    // true while in flight (e.g. to disable the button)
 *   login.error                        // the thrown ApiError, or null
 *   login.reset()                      // clear error/data back to the initial state
 */
export function useLogin() {
  // Select only the action we need from the Zustand store.
  const setSession = useSession((s) => s.setSession);
  return useMutation({
    mutationFn: (input: LoginRequest) =>
      apiFetch<LoginResponse>('/auth/login', { method: 'POST', body: input }),
    // Save the token and user. LoginPage then sees `token` is set and redirects.
    onSuccess: ({ token, user }) => setSession(token, user),
  });
}

/**
 * Returns a logout function that clears the session AND the query cache,
 * so the next user can't briefly see the previous user's cached projects.
 */
export function useLogout() {
  // useQueryClient(): gets the QueryClient created in App.tsx so we can work with the cache directly.
  const queryClient = useQueryClient();
  const clear = useSession((s) => s.clear);
  return useCallback(() => {
    clear();
    queryClient.clear(); // removes every cached query and mutation
  }, [clear, queryClient]);
}
