import { Menu } from 'lucide-react';

interface HeaderProps {
  title: string;
  onOpenNavigation: () => void;
}

export function Header({ title, onOpenNavigation }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-[#DDE3DD] bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenNavigation}
          className="grid size-10 place-items-center rounded-md border border-[#DDE3DD] text-[#17211D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] lg:hidden"
          aria-label="Open navigation"
          aria-haspopup="dialog"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <h1 className="text-xl font-semibold tracking-tight text-[#17211D]">{title}</h1>
      </div>

      <div
        className="flex items-center gap-2 rounded-full border border-[#DDE3DD] bg-[#F7F8F5] px-3 py-1.5"
        aria-label="Demo mode is active"
      >
        <span className="size-2 rounded-full bg-[#B78A45]" aria-hidden="true" />
        <span className="text-xs font-semibold text-[#68736D]">Demo mode</span>
      </div>
    </header>
  );
}
