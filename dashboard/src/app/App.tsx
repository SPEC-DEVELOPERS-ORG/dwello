import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout.tsx';
import { OverviewPage } from '../features/overview/OverviewPage.tsx';
import { PropertiesPage } from '../features/properties/PropertiesPage.tsx';
import { UsersPage } from '../features/users/UsersPage.tsx';
import { ReportsPage } from '../features/reports/ReportsPage.tsx';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={<OverviewPage />} />
        <Route path="/properties" element={<PropertiesPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="*" element={<Navigate to="/overview" replace />} />
      </Route>
    </Routes>
  );
}
