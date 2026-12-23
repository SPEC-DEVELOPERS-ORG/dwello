import { AlertCircle, Inbox, LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center px-6 py-10 text-center">
      <div className="grid size-10 place-items-center rounded-full bg-[#F4F1E8] text-[#2F654D]">
        <Inbox size={19} strokeWidth={1.8} aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#17211D]">{title}</h3>
      <p className="mt-1 max-w-md text-sm leading-6 text-[#68736D]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading data' }: { label?: string }) {
  return (
    <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-[#68736D]" role="status">
      <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Unable to load this data',
  message = 'Please try again. Your current view has not been changed.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center px-6 py-10 text-center" role="alert">
      <div className="grid size-10 place-items-center rounded-full bg-red-50 text-red-700">
        <AlertCircle size={19} strokeWidth={1.8} aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[#17211D]">{title}</h3>
      <p className="mt-1 max-w-md text-sm leading-6 text-[#68736D]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 h-10 rounded-md border border-[#DDE3DD] bg-white px-4 text-sm font-semibold text-[#2F654D] outline-none hover:bg-[#F7F8F5] focus-visible:ring-2 focus-visible:ring-[#2F654D]"
        >
          Try again
        </button>
      )}
    </div>
  );
}
