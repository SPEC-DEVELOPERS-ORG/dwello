import { Search } from 'lucide-react';
import type { InputHTMLAttributes } from 'react';

interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  id: string;
}

export function SearchInput({ label, id, className = '', ...props }: SearchInputProps) {
  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-[#68736D]">
        {label}
      </label>
      <div className="relative">
        <Search
          size={17}
          strokeWidth={1.8}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#68736D]"
          aria-hidden="true"
        />
        <input
          {...props}
          id={id}
          type="search"
          className={`h-10 w-full rounded-md border border-[#DDE3DD] bg-white pl-9 pr-3 text-sm text-[#17211D] outline-none placeholder:text-[#68736D]/75 focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15 ${className}`}
        />
      </div>
    </div>
  );
}
