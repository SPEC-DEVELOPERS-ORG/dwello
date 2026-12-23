import type { ReactNode } from 'react';

interface DataTableProps {
  children: ReactNode;
  label?: string;
}

export function DataTable({ children, label }: DataTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#DDE3DD] bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left" aria-label={label}>
          {children}
        </table>
      </div>
    </div>
  );
}

export function TableHeader({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-[#DDE3DD] bg-[#F7F8F5] text-xs font-semibold uppercase tracking-[0.08em] text-[#68736D]">
      {children}
    </thead>
  );
}

export function TableBody({ children }: { children: ReactNode }) {
  return (
    <tbody className="divide-y divide-[#E7ECE7] text-sm text-[#17211D]">
      {children}
    </tbody>
  );
}

export function TableRow({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <tr
      onClick={onClick}
      className={onClick ? 'cursor-pointer transition-colors hover:bg-[#F7F8F5]' : 'transition-colors'}
    >
      {children}
    </tr>
  );
}
