interface StatusBadgeProps {
  status: string;
  label?: string;
  className?: string;
}

const styles: Record<string, string> = {
  draft: 'border-slate-200 bg-slate-50 text-slate-700',
  pending_review: 'border-amber-200 bg-amber-50 text-amber-800',
  active: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  removed: 'border-red-200 bg-red-50 text-red-800',
  rented: 'border-sky-200 bg-sky-50 text-sky-800',
  rejected: 'border-red-200 bg-red-50 text-red-800',
  archived: 'border-slate-200 bg-slate-100 text-slate-700',
  renter: 'border-slate-200 bg-slate-50 text-slate-700',
  owner: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  admin: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  open: 'border-red-200 bg-red-50 text-red-800',
  reviewing: 'border-amber-200 bg-amber-50 text-amber-800',
  resolved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  dismissed: 'border-slate-200 bg-slate-100 text-slate-700',
  verified: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  unverified: 'border-slate-200 bg-slate-100 text-slate-700',
  scam: 'border-red-200 bg-red-50 text-red-800',
  fake_photos: 'border-amber-200 bg-amber-50 text-amber-800',
  wrong_price: 'border-orange-200 bg-orange-50 text-orange-800',
  not_available: 'border-sky-200 bg-sky-50 text-sky-800',
  duplicate: 'border-violet-200 bg-violet-50 text-violet-800',
  other: 'border-slate-200 bg-slate-100 text-slate-700',
};

export function StatusBadge({ status, label, className = '' }: StatusBadgeProps) {
  const text = label ?? status.replaceAll('_', ' ');
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-1 text-xs font-semibold capitalize ${styles[status] ?? 'border-slate-200 bg-slate-50 text-slate-700'} ${className}`}
    >
      {text}
    </span>
  );
}
