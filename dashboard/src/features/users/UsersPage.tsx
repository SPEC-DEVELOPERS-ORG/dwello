import { BarChart3, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/DataStates.tsx';
import { useNotificationStore } from '../../stores/notification-store.ts';
import {
  selectOwnerProperties,
  selectSelectedUser,
  selectSelectedUserError,
  selectSelectedUserLoading,
  selectUserMutationError,
  selectUserMutationInProgress,
  selectUserStatistics,
  selectUserStatisticsError,
  selectUserStatisticsLoading,
  selectUsers,
  selectUsersError,
  selectUsersPagination,
  selectUsersSource,
  selectUsersStatus,
  useUsersStore,
} from '../../stores/users-store.ts';
import type { AdministrativeUser, UserRole } from '../../types/admin.ts';
import { UserFilters } from './components/UserFilters.tsx';
import { UserStatistics } from './components/UserStatistics.tsx';
import { UserTable } from './components/UserTable.tsx';
import { UserDetailsDrawer } from './components/UserDetailsDrawer.tsx';

const validRoles: UserRole[] = ['renter', 'owner', 'admin'];
const validVerifications = ['verified', 'unverified'] as const;
const validAccounts = ['active', 'removed', 'all'] as const;
const allowedPageSizes = [10, 20, 50] as const;

export function UsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const verificationParam = searchParams.get('verification');
  const accountParam = searchParams.get('account');
  const rawPage = searchParams.get('page');
  const rawPageSize = searchParams.get('pageSize');

  const parsedPage = rawPage === null ? 1 : Number(rawPage);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const role: UserRole | 'all' = validRoles.includes(roleParam as UserRole)
    ? roleParam as UserRole
    : 'all';
  const rawVerification: 'verified' | 'unverified' | 'all' = validVerifications.includes(
    verificationParam as (typeof validVerifications)[number],
  ) ? verificationParam as (typeof validVerifications)[number] : 'all';
  const verification: 'verified' | 'unverified' | 'all' =
    role === 'renter' || role === 'admin' ? 'all' : rawVerification;
  const account: 'active' | 'removed' | 'all' = validAccounts.includes(
    accountParam as (typeof validAccounts)[number],
  ) ? accountParam as (typeof validAccounts)[number] : 'active';
  const parsedPageSize = rawPageSize === null ? 20 : Number(rawPageSize);
  const pageSize = allowedPageSizes.includes(parsedPageSize as (typeof allowedPageSizes)[number])
    ? parsedPageSize
    : 20;

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const users = useUsersStore(selectUsers);
  const pagination = useUsersStore(selectUsersPagination);
  const listStatus = useUsersStore(selectUsersStatus);
  const listError = useUsersStore(selectUsersError);
  const source = useUsersStore(selectUsersSource);
  const statistics = useUsersStore(selectUserStatistics);
  const statisticsLoading = useUsersStore(selectUserStatisticsLoading);
  const statisticsError = useUsersStore(selectUserStatisticsError);
  const selectedUser = useUsersStore(selectSelectedUser);
  const selectedLoading = useUsersStore(selectSelectedUserLoading);
  const selectedError = useUsersStore(selectSelectedUserError);
  const mutationInProgress = useUsersStore(selectUserMutationInProgress);
  const mutationError = useUsersStore(selectUserMutationError);
  const fetchUsers = useUsersStore((state) => state.fetchUsers);
  const fetchStatistics = useUsersStore((state) => state.fetchStatistics);
  const fetchUser = useUsersStore((state) => state.fetchUser);
  const fetchOwnerProperties = useUsersStore((state) => state.fetchOwnerProperties);
  const setVerification = useUsersStore((state) => state.setVerification);
  const removeUser = useUsersStore((state) => state.removeUser);
  const clearMutationError = useUsersStore((state) => state.clearMutationError);
  const clearSelected = useUsersStore((state) => state.clearSelected);
  const addNotification = useNotificationStore((state) => state.addNotification);
  const ownerProperties = useUsersStore((state) =>
    selectedUser ? selectOwnerProperties(state, selectedUser.id) : null,
  );
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === debouncedSearch) return;

    const timer = globalThis.setTimeout(() => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        if (next.get('page') === null || next.get('page') === '1') return current;
        next.set('page', '1');
        return next;
      }, { replace: true });
      setDebouncedSearch(trimmed);
    }, 250);
    return () => globalThis.clearTimeout(timer);
  }, [debouncedSearch, search, setSearchParams]);

  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    let changed = false;

    if (rawPage !== null && (!Number.isInteger(parsedPage) || parsedPage < 1)) {
      next.set('page', '1');
      changed = true;
    }
    if (roleParam !== null && role === 'all') {
      next.delete('role');
      changed = true;
    }
    if (verificationParam !== null && verification === 'all') {
      next.delete('verification');
      changed = true;
    }
    if (accountParam !== null && !validAccounts.includes(accountParam as (typeof validAccounts)[number])) {
      next.delete('account');
      changed = true;
    }
    if (
      rawPageSize !== null &&
      !allowedPageSizes.includes(parsedPageSize as (typeof allowedPageSizes)[number])
    ) {
      next.set('pageSize', '20');
      changed = true;
    }

    if (changed) setSearchParams(next, { replace: true });
  }, [
    accountParam,
    page,
    parsedPage,
    parsedPageSize,
    rawPage,
    rawPageSize,
    role,
    roleParam,
    searchParams,
    setSearchParams,
    verification,
    verificationParam,
  ]);

  useEffect(() => {
    void fetchUsers({
      search: debouncedSearch || undefined,
      role: role === 'all' ? undefined : role,
      verification: verification === 'all' ? undefined : verification,
      account,
      page,
      pageSize,
    });
  }, [account, debouncedSearch, fetchUsers, page, pageSize, role, verification]);

  useEffect(() => {
    if (source === 'mock') void fetchStatistics();
  }, [fetchStatistics, source]);

  useEffect(() => {
    if (selectedUserId) void fetchUser(selectedUserId);
    else clearSelected();
  }, [selectedUserId, fetchUser, clearSelected]);

  useEffect(() => {
    if (selectedUser?.role === 'owner') {
      void fetchOwnerProperties(selectedUser.id);
    }
  }, [selectedUser, fetchOwnerProperties]);

  useEffect(() => {
    if (listStatus !== 'loaded' || page <= Math.max(1, pagination.totalPages)) return;
    const next = new URLSearchParams(searchParams);
    next.set('page', String(Math.max(1, pagination.totalPages)));
    setSearchParams(next, { replace: true });
  }, [listStatus, page, pagination.totalPages, searchParams, setSearchParams]);

  const updateParam = (key: string, value: string | null, push = false) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === 'role' && (value === 'renter' || value === 'admin')) {
      next.delete('verification');
    }
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next, { replace: !push });
  };

  const clearFilters = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('role');
    next.delete('verification');
    next.delete('account');
    next.delete('page');
    setSearchParams(next, { replace: true });
    setSearch('');
    setDebouncedSearch('');
  };

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (role !== 'all' ? 1 : 0) +
    (verification !== 'all' ? 1 : 0) +
    (account !== 'active' ? 1 : 0);

  const retryList = () => {
    void fetchUsers({
      search: debouncedSearch || undefined,
      role: role === 'all' ? undefined : role,
      verification: verification === 'all' ? undefined : verification,
      account,
      page,
      pageSize,
    });
  };

  const openUser = (user: AdministrativeUser, opener: HTMLElement) => {
    openerRef.current = opener;
    setSelectedUserId(user.id);
  };

  const closeUser = () => {
    setSelectedUserId(null);
    clearSelected();
    globalThis.setTimeout(() => openerRef.current?.focus(), 0);
  };

  const handleVerification = async (isVerified: boolean) => {
    if (!selectedUser) return false;
    const succeeded = await setVerification(selectedUser.id, isVerified);
    if (succeeded) {
      addNotification({
        tone: 'success',
        title: isVerified ? 'Owner verified' : 'Verification revoked',
        message: isVerified
          ? `${selectedUser.fullName} is now marked as a verified owner.`
          : `${selectedUser.fullName} is no longer marked as a verified owner.`,
      });
    } else {
      addNotification({
        tone: 'error',
        title: 'Verification update failed',
        message: useUsersStore.getState().mutationError?.message
          ?? 'Unable to update owner verification. Please try again.',
      });
    }
    return succeeded;
  };

  const handleRemove = async (reason: string) => {
    if (!selectedUser) return false;
    const removedId = selectedUser.id;
    const removedName = selectedUser.fullName;
    const removedRole = selectedUser.role;
    const succeeded = await removeUser(removedId, reason);
    if (succeeded) {
      addNotification({
        tone: 'success',
        title: 'Account removed',
        message: `${removedName} has been permanently removed.`,
      });
      retryList();
      if (removedRole === 'owner') void fetchOwnerProperties(removedId, true);
    } else {
      addNotification({
        tone: 'error',
        title: 'Account removal failed',
        message: useUsersStore.getState().mutationError?.message
          ?? 'Unable to remove this user account. Please try again.',
      });
    }
    return succeeded;
  };

  return (
    <section className="space-y-5 pb-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8B6742]">
            Account administration
          </p>
          <h1 className="mt-2 font-serif text-[2.35rem] leading-[1.08] tracking-[-0.045em] text-[#17211D]">
            Users
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#68736D]">
            Manage registered accounts, review owner verification, and keep the directory current.
          </p>
        </div>
        {source === 'mock' ? (
          <span className="inline-flex min-h-8 items-center gap-2 self-start rounded-md border border-[#E3DED2] bg-[#F7F4EC] px-2.5 text-[11px] font-semibold text-[#80623A] sm:self-auto">
            <span className="size-1.5 rounded-full bg-[#B78A45]" aria-hidden="true" />
            Demo directory
          </span>
        ) : (
          <span className="inline-flex min-h-8 items-center gap-2 self-start rounded-md border border-[#C9DED0] bg-[#EAF0E9] px-2.5 text-[11px] font-semibold text-[#2F654D] sm:self-auto">
            <span className="size-1.5 rounded-full bg-[#2F654D]" aria-hidden="true" />
            Live directory
          </span>
        )}
      </div>

      {source === 'api' ? (
        <section
          aria-labelledby="user-statistics-unavailable-heading"
          className="rounded-lg border border-[#DDE3DD] bg-white px-5 py-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-[#F4F1E8] text-[#68736D]">
                <BarChart3 size={18} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div>
                <h2 id="user-statistics-unavailable-heading" className="text-sm font-semibold text-[#17211D]">
                  Detailed user statistics unavailable
                </h2>
                <p className="mt-1 max-w-2xl text-xs leading-5 text-[#68736D]">
                  Role and account-status breakdowns are not provided by the current API. Use the filters below to inspect users by role, verification, or account status.
                </p>
              </div>
            </div>
            <span className="inline-flex min-h-7 shrink-0 items-center self-start rounded-md border border-[#DDE3DD] bg-[#F7F8F5] px-2.5 text-[11px] font-medium text-[#68736D] sm:self-center">
              Not available in API mode
            </span>
          </div>
        </section>
      ) : statisticsLoading ? (
        <LoadingState label="Loading user statistics" />
      ) : statisticsError ? (
        <ErrorState
          title="Unable to load user statistics"
          message={statisticsError.message}
          onRetry={() => void fetchStatistics()}
        />
      ) : statistics ? (
        <UserStatistics statistics={statistics} />
      ) : null}

      <section aria-labelledby="user-directory-heading" className="space-y-4">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 id="user-directory-heading" className="text-sm font-semibold text-[#17211D]">
              User directory
            </h2>
            <p className="mt-1 text-xs text-[#68736D]">Search and filter account records</p>
          </div>
          {listStatus === 'loaded' && (
            <div className="flex items-center gap-2 self-end">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-[#68736D] outline-none hover:bg-white hover:text-[#17211D] focus-visible:ring-2 focus-visible:ring-[#2F654D]"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  Clear filters
                </button>
              )}
              <p className="text-xs text-[#68736D]">
                <span className="font-semibold text-[#17211D]">{pagination.total}</span>{' '}
                {pagination.total === 1 ? 'user' : 'users'}
                {activeFilterCount > 0 ? ' match the active filters' : ''}
              </p>
            </div>
          )}
        </div>

        <UserFilters
          search={search}
          role={role}
          verification={verification}
          account={account}
          onSearchChange={setSearch}
          onRoleChange={(value) => updateParam('role', value === 'all' ? null : value)}
          onVerificationChange={(value) => updateParam('verification', value === 'all' ? null : value)}
          onAccountChange={(value) => updateParam('account', value)}
        />

        {listStatus === 'loading' ? (
          <LoadingState label="Loading users" />
        ) : listStatus === 'error' ? (
          <ErrorState
            title="Unable to load users"
            message={listError?.message ?? 'Please try again.'}
            onRetry={retryList}
          />
        ) : users.length === 0 ? (
          <div className="rounded-lg border border-[#DDE3DD] bg-white">
            <EmptyState
              title={activeFilterCount > 0 ? 'No users match these filters' : 'No active users'}
              description={
                activeFilterCount > 0
                  ? 'Clear or adjust the search and filters to see more users.'
                  : 'There are no active user accounts to display.'
              }
              action={activeFilterCount > 0 ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-10 rounded-md border border-[#DDE3DD] bg-white px-4 text-sm font-semibold text-[#2F654D] outline-none focus-visible:ring-2 focus-visible:ring-[#2F654D]"
                >
                  Clear filters
                </button>
              ) : undefined}
            />
          </div>
        ) : (
          <UserTable users={users} onUserClick={openUser} />
        )}

        {listStatus === 'loaded' && pagination.total > 0 && (
          <div className="flex flex-col gap-3 rounded-lg border border-[#DDE3DD] bg-white px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center justify-between gap-3 sm:justify-start">
              <p className="text-xs text-[#68736D]">
                <span className="font-semibold text-[#17211D]">{pagination.total}</span>{' '}
                {pagination.total === 1 ? 'record' : 'records'}
              </p>
              <span className="hidden h-4 w-px bg-[#E1E6E1] sm:block" aria-hidden="true" />
              <label htmlFor="user-page-size" className="flex items-center gap-2 text-xs font-semibold text-[#68736D]">
                Rows
                <select
                  id="user-page-size"
                  value={pageSize}
                  onChange={(event) => updateParam('pageSize', event.target.value)}
                  className="h-8 rounded-md border border-[#DDE3DD] bg-[#F9FAF8] px-2 text-xs text-[#17211D] outline-none focus:border-[#2F654D] focus-visible:ring-2 focus-visible:ring-[#2F654D]/15"
                >
                  {allowedPageSizes.map((size) => <option key={size} value={size}>{size}</option>)}
                </select>
              </label>
            </div>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <p className="mr-1 hidden text-xs text-[#68736D] md:block">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateParam('page', String(Math.max(1, page - 1)), true)}
                  disabled={page <= 1}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-[#DDE3DD] bg-white px-2.5 text-xs font-semibold text-[#68736D] outline-none transition-colors hover:border-[#C7D2C8] hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={15} aria-hidden="true" /> Previous
                </button>
                <span className="grid size-8 place-items-center rounded-md bg-[#183A2D] text-xs font-semibold text-white" aria-label={`Page ${pagination.page}`}>
                  {pagination.page}
                </span>
                <button
                  type="button"
                  onClick={() => updateParam('page', String(Math.min(pagination.totalPages, page + 1)), true)}
                  disabled={page >= pagination.totalPages}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-[#DDE3DD] bg-white px-2.5 text-xs font-semibold text-[#68736D] outline-none transition-colors hover:border-[#C7D2C8] hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next <ChevronRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
      {selectedUserId && (
        <UserDetailsDrawer
          user={selectedUser}
          loading={selectedLoading}
          errorMessage={selectedError?.message ?? null}
          mutationErrorMessage={mutationError?.message ?? null}
          ownerProperties={ownerProperties}
          mutationInProgress={mutationInProgress}
          onClose={closeUser}
          onVerify={handleVerification}
          onRemove={handleRemove}
          onClearMutationError={clearMutationError}
          onRetryUser={() => selectedUserId && void fetchUser(selectedUserId)}
          onRetryProperties={() => selectedUserId && void fetchOwnerProperties(selectedUserId, true)}
          onCopied={(succeeded) => addNotification({
            tone: succeeded ? 'success' : 'error',
            title: succeeded ? 'User ID copied' : 'Copy failed',
            message: succeeded
              ? 'The user ID has been copied to the clipboard.'
              : 'The browser could not access the clipboard.',
          })}
        />
      )}
    </section>
  );
}
