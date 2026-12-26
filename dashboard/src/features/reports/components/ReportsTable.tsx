import { MapPin } from 'lucide-react';
import { DataTable, TableBody, TableHeader, TableRow } from '../../../components/ui/DataTable.tsx';
import { StatusBadge } from '../../../components/ui/StatusBadge.tsx';
import type { AdminReport } from '../../../types/admin.ts';

interface ReportsTableProps {
  reports: AdminReport[];
  onReportClick: (report: AdminReport, opener: HTMLElement) => void;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date);
}

export function ReportsTable({ reports, onReportClick }: ReportsTableProps) {
  return (
    <DataTable label="Reports directory">
      <TableHeader>
        <tr className="text-[10px] tracking-[0.12em]">
          <th scope="col" className="min-w-82.5 px-5 py-3.5">Reported listing</th>
          <th scope="col" className="px-4 py-3.5">Reason</th>
          <th scope="col" className="min-w-38.75 px-4 py-3.5">Reporter</th>
          <th scope="col" className="whitespace-nowrap px-4 py-3.5">Submitted</th>
          <th scope="col" className="px-4 py-3.5">Status</th>
        </tr>
      </TableHeader>
      <TableBody>
        {reports.map((report) => (
          <TableRow
            key={report.id}
            onClick={(event) => onReportClick(report, event.currentTarget)}
          >
            <td className="max-w-105 px-5 py-4 align-middle">
              <p className="truncate text-sm font-semibold text-[#17211D]" title={report.property.title}>
                {report.property.title}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-[#68736D]">
                <MapPin size={12} className="shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {[report.property.subCity, report.property.city.name].filter(Boolean).join(', ')}
                </span>
              </p>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#727D76]">
                {report.details ?? 'No additional details provided.'}
              </p>
            </td>
            <td className="whitespace-nowrap px-4 py-4 align-middle">
              <StatusBadge status={report.reason} />
            </td>
            <td className="px-4 py-4 align-middle">
              <p className="text-sm font-medium text-[#17211D]">
                {report.reporter?.fullName ?? 'Anonymous reporter'}
              </p>
              <p className="mt-1 text-xs text-[#68736D]">
                Owner: {report.property.owner.fullName}
              </p>
            </td>
            <td className="whitespace-nowrap px-4 py-4 text-sm text-[#68736D] align-middle">
              {formatDate(report.createdAt)}
            </td>
            <td className="px-4 py-4 align-middle">
              <StatusBadge
                status={report.status}
                label={report.status === 'reviewing' ? 'Reviewing' : undefined}
              />
            </td>
          </TableRow>
        ))}
      </TableBody>
    </DataTable>
  );
}
