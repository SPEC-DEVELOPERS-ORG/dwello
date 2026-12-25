import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { getPageTitle } from '../../app/navigation.ts';
import { Header } from './Header.tsx';
import { Sidebar } from './Sidebar.tsx';
import { NotificationRegion } from './NotificationRegion.tsx';

export function AppLayout() {
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const location = useLocation();
  const title = getPageTitle(location.pathname);

  useEffect(() => {
    if (!mobileNavigationOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavigationOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [mobileNavigationOpen]);

  useEffect(() => {
    setMobileNavigationOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#17211D]">
      <div className="fixed inset-y-0 left-0 z-30 hidden lg:block">
        <Sidebar />
      </div>
      <NotificationRegion />

      {mobileNavigationOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[#17211D]/35"
            onClick={() => setMobileNavigationOpen(false)}
            aria-label="Close navigation overlay"
          />
          <div
            className="absolute inset-y-0 left-0 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <Sidebar
              mobile
              onNavigate={() => setMobileNavigationOpen(false)}
              onClose={() => setMobileNavigationOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="min-h-screen lg:pl-66">
        <Header
          title={title}
          onOpenNavigation={() => setMobileNavigationOpen(true)}
        />
        <main className="mx-auto w-full max-w-360 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
