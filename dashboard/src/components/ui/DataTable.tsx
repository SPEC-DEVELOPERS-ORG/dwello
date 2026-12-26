import type {
  KeyboardEvent,
  MouseEvent,
  ReactNode,
} from 'react';

interface DataTableProps {
  children: ReactNode;
  label?: string;
}

export function DataTable({ children, label }: DataTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#DDE3DD] bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-180 border-collapse text-left" aria-label={label}>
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

export function TableRow({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick?: (event: MouseEvent<HTMLTableRowElement> | KeyboardEvent<HTMLTableRowElement>) => void;
}) {
  return (
    <tr
      onClick={onClick}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick(event);
        }
      } : undefined}
      className={onClick
        ? 'group cursor-pointer outline-none transition-colors hover:bg-[#F7F9F6] focus-visible:bg-[#F2F5F1]'
        : 'transition-colors'}
    >
      {children}
    </tr>
  );
}
