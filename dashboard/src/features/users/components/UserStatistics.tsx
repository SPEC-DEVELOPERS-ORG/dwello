import { Building2, KeyRound, UserRound, Users } from 'lucide-react';
import type { UserStatistics as UserStatisticsData } from '../../../types/admin.ts';

interface UserStatisticsProps {
  statistics: UserStatisticsData;
}

const numberFormatter = new Intl.NumberFormat('en');

export function UserStatistics({ statistics }: UserStatisticsProps) {
  const cards = [
    { label: 'Total users', value: statistics.totalUsers, icon: Users, tone: 'green', detail: 'Registered accounts' },
    { label: 'Owners', value: statistics.owners, icon: Building2, tone: 'sand', detail: 'Property owners' },
    { label: 'Renters', value: statistics.renters, icon: KeyRound, tone: 'blue', detail: 'Registered renters' },
    { label: 'Removed accounts', value: statistics.removedAccounts, icon: UserRound, tone: 'rose', detail: 'Permanently removed accounts' },
  ] as const;

  return (
    <section aria-labelledby="user-statistics-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="user-statistics-heading" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#68736D]">
          Account overview
        </h2>
        <span className="inline-flex min-h-7 items-center gap-2 rounded-md border border-[#E3DED2] bg-[#F7F4EC] px-2.5 text-[11px] font-medium text-[#80623A]">
          <span className="size-1.5 rounded-full bg-[#B78A45]" aria-hidden="true" />
          Illustrative demo
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, tone, detail }) => (
          <article
            key={label}
            className="group min-h-28 rounded-lg border border-[#DDE3DD] bg-white p-4 shadow-[0_1px_0_rgba(23,33,29,.02)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#C7D2C8] hover:shadow-[0_10px_24px_-18px_rgba(24,58,45,.55)]"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold text-[#68736D]">{label}</p>
              <span
                className={`grid size-9 place-items-center rounded-md ${
                  tone === 'green' ? 'bg-[#EAF0E9] text-[#2F654D]'
                    : tone === 'sand' ? 'bg-[#F4F1E8] text-[#80623A]'
                      : tone === 'blue' ? 'bg-sky-50 text-sky-700'
                        : 'bg-rose-50 text-rose-700'
                }`}
              >
                <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
              </span>
            </div>
            <span
              className={`mt-3 block h-0.5 w-8 rounded-full ${
                tone === 'green' ? 'bg-[#77A78C]'
                  : tone === 'sand' ? 'bg-[#C6A66F]'
                    : tone === 'blue' ? 'bg-[#7DA2C4]'
                      : 'bg-[#C9959E]'
              }`}
              aria-hidden="true"
            />
            <p className="mt-2.5 font-serif text-[2.35rem] leading-none tracking-tighter tabular-nums text-[#17211D]">
              {numberFormatter.format(value)}
            </p>
            <p className="mt-2 text-[11px] text-[#68736D]">{detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
