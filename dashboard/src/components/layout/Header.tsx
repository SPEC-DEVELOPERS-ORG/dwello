import { LogOut, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth-store.ts';

interface HeaderProps {
  title: string;
  onOpenNavigation: (trigger: HTMLButtonElement) => void;
}

export function Header({ title, onOpenNavigation }: HeaderProps) {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#E4E8E3] bg-[#FCFCFA]/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={(event) => onOpenNavigation(event.currentTarget)}
          className="grid size-10 place-items-center rounded-md border border-[#DDE3DD] text-[#17211D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] lg:hidden"
          aria-label="Open navigation"
          aria-haspopup="dialog"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <h1 className="text-sm font-semibold tracking-tight text-[#68736D]">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        {user && (
          <span className="hidden max-w-40 truncate text-sm text-[#68736D] sm:block">
            {user.fullName}
          </span>
        )}
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex h-10 items-center gap-2 rounded-md border border-[#DDE3DD] bg-white px-3 text-sm font-semibold text-[#68736D] outline-none hover:bg-[#F7F8F5] hover:text-[#17211D] focus-visible:ring-2 focus-visible:ring-[#2F654D]"
        >
          <LogOut size={17} aria-hidden="true" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
