import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { LoginPage } from '../../pages/LoginPage';
import { AppShell } from '../../pages/AppShell';
import { GroupsListPage } from '../../features/groups/pages/GroupsListPage';
import { ProtectedRoute } from '../providers/AuthProvider';

const router = createBrowserRouter([
  { path: '/', element: <LoginPage /> },
  {
    path: '/app',
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { path: 'groups', element: <GroupsListPage /> },
    ],
  },
  { path: '*', element: <div>Not Found</div> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}


