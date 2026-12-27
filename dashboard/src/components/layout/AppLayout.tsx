import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { getPageTitle } from '../../app/navigation.ts';
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog.tsx';
import { Header } from './Header.tsx';
import { Sidebar } from './Sidebar.tsx';
import { NotificationRegion } from './NotificationRegion.tsx';

export function AppLayout() {
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const mobileNavigationTriggerRef = useRef<HTMLButtonElement | null>(null);
  const location = useLocation();
  const title = getPageTitle(location.pathname);

  useEffect(() => {
    setMobileNavigationOpen(false);
  }, [location.pathname]);

  const openMobileNavigation = (trigger: HTMLButtonElement) => {
    mobileNavigationTriggerRef.current = trigger;
    setMobileNavigationOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#17211D]">
      <div className="fixed inset-y-0 left-0 z-30 hidden lg:block">
        <Sidebar />
      </div>
      <NotificationRegion />

      <Dialog open={mobileNavigationOpen} onOpenChange={setMobileNavigationOpen}>
        <DialogContent
          overlayClassName="bg-[#17211D]/35 lg:hidden"
          className="inset-y-0 left-0 z-50 flex h-full w-[264px] max-w-[85vw] translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-[#183A2D] p-0 shadow-2xl data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left data-[state=open]:duration-300 data-[state=closed]:duration-200 lg:hidden"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            mobileNavigationTriggerRef.current?.focus();
          }}
        >
          <DialogTitle className="sr-only">Mobile navigation</DialogTitle>
          <Sidebar
            mobile
            onNavigate={() => setMobileNavigationOpen(false)}
            onClose={() => setMobileNavigationOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <div className="min-h-screen lg:pl-66">
        <Header title={title} onOpenNavigation={openMobileNavigation} />
        <main className="mx-auto w-full max-w-360 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
