import { Navigate, Route, Routes, Outlet } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout.tsx';
import { OverviewPage } from '../features/overview/OverviewPage.tsx';
import { PropertiesPage } from '../features/properties/PropertiesPage.tsx';
import { UsersPage } from '../features/users/UsersPage.tsx';
import { ReportsPage } from '../features/reports/ReportsPage.tsx';
import { LoginPage } from '../features/auth/LoginPage.tsx';
import { useAuthStore } from '../stores/auth-store.ts';

function AuthLoadingScreen() {
  return (
    <main
      className="grid min-h-screen place-items-center bg-[#F7F8F5] px-4 text-sm text-[#68736D]"
      role="status"
      aria-live="polite"
    >
      Checking your session...
    </main>
  );
}

const DEV_AUTH_BYPASS = import.meta.env.DEV;

function ProtectedRoutes() {
  const status = useAuthStore((state) => state.status);
  // Temporary dev-only bypass until an admin account is provisioned in the database.
  // Vite statically sets import.meta.env.DEV to false in production builds.
  if (DEV_AUTH_BYPASS) return <Outlet />;
  if (status === 'initializing') return <AuthLoadingScreen />;
  if (status !== 'authenticated') return <Navigate to="/login" replace />;
  return <Outlet />;
}

function LoginRoute() {
  const status = useAuthStore((state) => state.status);
  if (status === 'initializing') return <AuthLoadingScreen />;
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
