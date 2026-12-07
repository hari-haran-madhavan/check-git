import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSession } from './session-store';

/**
 * Route guard: renders child routes only when signed in.
 * Subscribing to `token` means that if apiFetch clears the session on a 401, this re-renders
 * and redirects to /login automatically.
 */
export function RequireAuth() {
  const token = useSession((s) => s.token);
  const location = useLocation();
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
