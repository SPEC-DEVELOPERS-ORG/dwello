import { Navigate, Route, Routes, Outlet } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout.tsx';
import { OverviewPage } from '../features/overview/OverviewPage.tsx';
import { PropertiesPage } from '../features/properties/PropertiesPage.tsx';
import { UsersPage } from '../features/users/UsersPage.tsx';
import { ReportsPage } from '../features/reports/ReportsPage.tsx';
import { LoginPage } from '../features/auth/LoginPage.tsx';
import { useAuthStore } from '../stores/auth-store.ts';

function ProtectedRoutes() {
  useAuthStore((state) => state.status);
 /*  if (status !== 'authenticated') return <Navigate to="/login" replace />; */
  return <Outlet />;
}

function LoginRoute() {
  const status = useAuthStore((state) => state.status);
  if (status === 'authenticated') return <Navigate to="/overview" replace />;
  return <LoginPage />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      <Route element={<ProtectedRoutes />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/overview" replace />} />
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/properties" element={<PropertiesPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
