import { ChevronRight } from 'lucide-react';
import { DataTable, TableBody, TableHeader, TableRow } from '../../../components/ui/DataTable.tsx';
import { StatusBadge } from '../../../components/ui/StatusBadge.tsx';
import type { AdministrativeUser } from '../../../types/admin.ts';

interface UserTableProps {
  users: AdministrativeUser[];
  onUserClick: (user: AdministrativeUser, opener: HTMLElement) => void;
}

function formatRegistrationDate(value: string): string {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(value));
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
}

function getAvatarTone(name: string): string {
  const tones = [
    'bg-[#EAF0E9] text-[#2F654D]',
    'bg-[#F4F1E8] text-[#80623A]',
    'bg-sky-50 text-sky-700',
    'bg-violet-50 text-violet-700',
  ];
  const hash = Array.from(name).reduce((total, character) => total + character.charCodeAt(0), 0);
  return tones[hash % tones.length];
}

export function UserTable({ users, onUserClick }: UserTableProps) {
  return (
    <DataTable label="User directory">
      <TableHeader>
        <tr>
          <th scope="col" className="px-5 py-3.5">User</th>
          <th scope="col" className="px-4 py-3.5">Phone</th>
          <th scope="col" className="px-4 py-3.5">Role</th>
          <th scope="col" className="px-4 py-3.5">Verification</th>
          <th scope="col" className="px-4 py-3.5">Registered</th>
          <th scope="col" className="px-4 py-3.5">Account status</th>
          <th scope="col" className="w-12 px-2 py-3.5"><span className="sr-only">Open details</span></th>
        </tr>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow
            key={user.id}
            onClick={(event) => onUserClick(
              user,
              event.currentTarget,
            )}
          >
            <td className="px-5 py-4">
              <div className="flex items-center gap-3">
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-full text-xs font-bold tracking-wide ${getAvatarTone(user.fullName)}`}
                  aria-hidden="true"
                >
                  {getInitials(user.fullName)}
                </span>
                <div className="min-w-32">
                  <p className="font-semibold text-[#17211D]">{user.fullName}</p>
                  <p className="mt-1 max-w-56 truncate text-xs text-[#68736D]">
                    {user.email ?? 'No email provided'}
                  </p>
                </div>
              </div>
            </td>
            <td className="whitespace-nowrap px-4 py-4 text-sm text-[#68736D]">
              {user.phone ?? 'Not provided'}
            </td>
            <td className="px-4 py-4">
              <StatusBadge status={user.role} />
            </td>
            <td className="px-4 py-4">
              {user.role === 'owner' ? (
                <StatusBadge status={user.isVerified ? 'verified' : 'unverified'} />
              ) : (
                <span className="text-xs text-[#8B948F]">—</span>
              )}
            </td>
            <td className="whitespace-nowrap px-4 py-4 text-sm text-[#68736D]">
              {formatRegistrationDate(user.createdAt)}
            </td>
            <td className="px-4 py-4">
              <StatusBadge
                status={user.removedAt ? 'removed' : 'active'}
                label={user.removedAt ? 'Removed' : 'Active'}
              />
            </td>
            <td className="px-2 py-4 text-right">
              <ChevronRight size={16} className="ml-auto text-[#A2AAA5] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#2F654D]" aria-hidden="true" />
            </td>
          </TableRow>
        ))}
      </TableBody>
    </DataTable>
  );
}
