import type { ReactNode, SelectHTMLAttributes } from 'react';

interface FilterRowProps {
  children: ReactNode;
}

export function FilterRow({ children }: FilterRowProps) {
  return (
    <div className="mb-4 flex flex-col gap-3 rounded-lg border border-[#DDE3DD] bg-white p-3 md:flex-row md:items-end">
      {children}
    </div>
  );
}

interface SelectFilterProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  id: string;
  children: ReactNode;
}

export function SelectFilter({ label, id, children, className = '', ...props }: SelectFilterProps) {
  return (
    <div className="min-w-40">
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-[#68736D]">
        {label}
      </label>
      <select
        {...props}
        id={id}
        className={`h-10 w-full rounded-md border border-[#DDE3DD] bg-white px-3 text-sm text-[#17211D] outline-none focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15 ${className}`}
      >
        {children}
      </select>
    </div>
  );
}
