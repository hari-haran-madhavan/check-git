import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { LoginPage } from '../features/auth/LoginPage';
import { RequireAuth } from '../features/auth/RequireAuth';
import { ProjectsPage } from '../features/projects/ProjectsPage';
import { ProjectDetailPage } from '../features/projects/ProjectDetailPage';
import { FullPageLoader } from '../components/FullPageLoader';
import { RouteError } from '../components/RouteError';
import { AppLayout } from './AppLayout';

// The configurator pulls in Konva; keep it out of the login/dashboard bundle.
const ConfiguratorPage = lazy(() => import('../features/configurator/ConfiguratorPage'));

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/projects', element: <ProjectsPage /> },
          { path: '/projects/:projectId', element: <ProjectDetailPage /> },
        ],
      },
      {
        path: '/designs/:designId',
        element: (
          <Suspense fallback={<FullPageLoader />}>
            <ConfiguratorPage />
          </Suspense>
        ),
      },
    ],
  },
  { path: '*', element: <Navigate to="/projects" replace /> },
]);
