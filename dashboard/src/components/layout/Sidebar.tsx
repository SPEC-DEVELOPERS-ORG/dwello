import { Building2, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { navigationItems } from '../../app/navigation.ts';
import { selectOverviewSource, useOverviewStore } from '../../stores/overview-store.ts';

interface SidebarProps {
  mobile?: boolean;
  onNavigate?: () => void;
  onClose?: () => void;
}

export function Sidebar({ mobile = false, onNavigate, onClose }: SidebarProps) {
  const overviewSource = useOverviewStore(selectOverviewSource);
  const isMock = overviewSource === 'mock';

  return (
    <aside
      className="flex h-full w-[264px] flex-col bg-[#183A2D] px-4 py-5 text-white"
      aria-label="Dwello Admin navigation"
    >
      <div className="flex h-12 items-center justify-between px-2">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-lg bg-[#F4F1E8] text-[#183A2D]">
            <Building2 size={20} strokeWidth={1.8} aria-hidden="true" />
          </div>
          <div>
            <div className="text-[17px] font-semibold tracking-tight">Dwello</div>
            <div className="text-xs font-medium uppercase tracking-[0.16em] text-white/60">Admin</div>
          </div>
        </div>
        {mobile && (
          <button
            type="button"
            onClick={onClose}
            className="grid size-10 place-items-center rounded-md text-white/80 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Close navigation"
          >
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>

      <nav className="mt-8 flex-1" aria-label="Main navigation">
        <ul className="space-y-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#F4F1E8] ${
                      isActive
                        ? 'bg-[#2F654D] text-white'
                        : 'text-white/72 hover:bg-white/[0.08] hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`h-5 w-1 rounded-full ${
                          isActive ? 'bg-[#F4F1E8]' : 'bg-transparent'
                        }`}
                        aria-hidden="true"
                      />
                      <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                      <span>{item.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mx-2 border-t border-white/10 pt-4">
        <div className="rounded-lg bg-white/[0.07] px-3 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#F4F1E8]">
            <span className="size-2 rounded-full bg-[#C8D6AE]" aria-hidden="true" />
            {isMock ? 'Demo Data' : 'Live Data'}
          </div>
          <p className="mt-1.5 text-xs leading-5 text-white/55">
            {isMock
              ? 'Fictional overview records for development.'
              : 'Overview data comes from the Dwello API.'}
          </p>
        </div>
      </div>
    </aside>
  );
}
