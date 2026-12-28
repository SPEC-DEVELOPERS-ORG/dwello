import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, Outlet } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout.tsx';
import { useAuthStore } from '../stores/auth-store.ts';

const OverviewPage = lazy(() =>
  import('../features/overview/OverviewPage.tsx').then((m) => ({ default: m.OverviewPage })),
);
const PropertiesPage = lazy(() =>
  import('../features/properties/PropertiesPage.tsx').then((m) => ({ default: m.PropertiesPage })),
);
const UsersPage = lazy(() =>
  import('../features/users/UsersPage.tsx').then((m) => ({ default: m.UsersPage })),
);
const ReportsPage = lazy(() =>
  import('../features/reports/ReportsPage.tsx').then((m) => ({ default: m.ReportsPage })),
);
const LoginPage = lazy(() =>
  import('../features/auth/LoginPage.tsx').then((m) => ({ default: m.LoginPage })),
);

function RouteLoadingFallback() {
  return (
    <div
      className="grid min-h-[40vh] place-items-center text-sm text-[#68736D]"
      role="status"
      aria-live="polite"
    >
      Loading page...
    </div>
  );
}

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
    <Suspense fallback={<RouteLoadingFallback />}>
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
    </Suspense>
  );
}
