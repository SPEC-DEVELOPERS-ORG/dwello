import { Search } from 'lucide-react';
import type { UserRole } from '../../../types/admin.ts';

interface UserFiltersProps {
  search: string;
  role: UserRole | 'all';
  verification: 'verified' | 'unverified' | 'all';
  account: 'active' | 'removed' | 'all';
  onSearchChange: (value: string) => void;
  onRoleChange: (value: UserRole | 'all') => void;
  onVerificationChange: (value: 'verified' | 'unverified' | 'all') => void;
  onAccountChange: (value: 'active' | 'removed' | 'all') => void;
}

export function UserFilters({
  search,
  role,
  verification,
  account,
  onSearchChange,
  onRoleChange,
  onVerificationChange,
  onAccountChange,
}: UserFiltersProps) {
  const verificationDisabled = role === 'renter' || role === 'admin';

  return (
    <div className="grid gap-2 rounded-lg border border-[#DDE3DD] bg-white p-2 shadow-[0_1px_0_rgba(23,33,29,.02)] md:grid-cols-2 lg:grid-cols-[minmax(220px,1fr)_150px_190px_170px]">
      <div className="relative min-w-0 md:col-span-2 lg:col-span-1">
        <label htmlFor="user-search" className="sr-only">Search users</label>
        <Search
          size={17}
          strokeWidth={1.8}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#68736D]"
          aria-hidden="true"
        />
        <input
          id="user-search"
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search name, email, or phone"
          className="h-11 w-full rounded-md border border-[#E3E8E3] bg-white pl-10 pr-3 text-sm text-[#17211D] outline-none placeholder:text-[#87908A] focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15"
        />
      </div>
      <div className="relative">
        <label htmlFor="user-role" className="sr-only">Role</label>
        <select
          id="user-role"
          value={role}
          onChange={(event) => onRoleChange(event.target.value as UserRole | 'all')}
          className="h-11 w-full rounded-md border border-[#E3E8E3] bg-white px-3 text-sm font-medium text-[#17211D] outline-none focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15"
        >
          <option value="all">All roles</option>
          <option value="renter">Renters</option>
          <option value="owner">Owners</option>
          <option value="admin">Admins</option>
        </select>
      </div>
      <div className="relative">
        <label htmlFor="user-verification" className="sr-only">Owner verification</label>
        <select
          id="user-verification"
          value={verificationDisabled ? 'all' : verification}
          disabled={verificationDisabled}
          onChange={(event) => onVerificationChange(event.target.value as 'verified' | 'unverified' | 'all')}
          className="h-11 w-full rounded-md border border-[#E3E8E3] bg-white px-3 text-sm font-medium text-[#17211D] outline-none focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15 disabled:cursor-not-allowed disabled:bg-[#F7F8F5] disabled:text-[#68736D]"
        >
          <option value="all">All verification</option>
          <option value="verified">Verified owners</option>
          <option value="unverified">Unverified owners</option>
        </select>
      </div>
      <div className="relative">
        <label htmlFor="user-account" className="sr-only">Account status</label>
        <select
          id="user-account"
          value={account}
          onChange={(event) => onAccountChange(event.target.value as 'active' | 'removed' | 'all')}
          className="h-11 w-full rounded-md border border-[#E3E8E3] bg-white px-3 text-sm font-medium text-[#17211D] outline-none focus:border-[#2F654D] focus:ring-2 focus:ring-[#2F654D]/15"
        >
          <option value="active">Active accounts</option>
          <option value="removed">Removed accounts</option>
          <option value="all">All accounts</option>
        </select>
      </div>
    </div>
  );
}
