import { CssBaseline, ThemeProvider } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { ApiError } from '../lib/api-client';
import { router } from './router';
import { theme } from './theme';

/**
 * TanStack Query — QueryClient
 * ----------------------------
 * The QueryClient is the cache for all server data (projects, designs, …).
 * Every `useQuery` call stores its result here under a "query key" (e.g. ['projects']).
 * Components that use the same key share one request and one cached result.
 *
 * `defaultOptions.queries` applies to every useQuery unless that call overrides it:
 *  - staleTime: how long cached data counts as "fresh". While fresh, mounting a component
 *    that needs it returns the cache instantly with no network request. After it goes stale,
 *    the cached data is still shown immediately, but a background refetch also runs.
 *  - retry: whether to retry a failed request. A function lets us decide per error.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // 30 seconds
      // Don't retry client errors (4xx: bad request, not found, unauthorised): retrying won't help.
      // Retry network/server errors (status 0 or 5xx) up to 2 times.
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 2,
    },
  },
});

export function App() {
  return (
    // QueryClientProvider makes the QueryClient available to every useQuery/useMutation below it.
    // Zustand stores need no provider: they are module-level singletons you import directly.
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
