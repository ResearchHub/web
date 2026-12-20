'use client';

import { EyeOff } from 'lucide-react';
import { useMoneyFormat } from '@/components/Funding/dashboard/lib/useMoneyFormat';
import type { AuthorProfileSummary } from '@/types/authorProfileSummary';
import { cn } from '@/utils/styles';
import { plural, type ProfileSection } from './profileSections';

interface NumberRow {
  readonly section: ProfileSection;
  readonly label: string;
  readonly sub?: string;
  readonly value: string;
  readonly isMoney?: boolean;
  /** Shown only to the author, who keeps it from visitors. */
  readonly isPrivate?: boolean;
}

/**
 * The person's numbers, each opening the tab that lists them: what they gave,
 * what their proposals raised, their RFPs' budget and their peer reviews. Numbers
 * with nothing in them are left out.
 *
 * Below 1024px they share one strip, each number over its name, so one to four
 * of them take a single line. In the left column from 1024px up each gets a row
 * with a line of detail under its name.
 *
 * Someone with none yet still gets the three a profile usually leads with, each
 * a dash, so a new member's page has the same shape as everyone else's.
 *
 * `isGivingPrivate` marks what they gave as theirs alone, on their own profile.
 */
export function ProfileNumbers({
  summary,
  isGivingPrivate = false,
  onOpen,
}: {
  readonly summary: AuthorProfileSummary;
  readonly isGivingPrivate?: boolean;
  readonly onOpen: (section: ProfileSection) => void;
}) {
  const formatMoney = useMoneyFormat();
  const rows: NumberRow[] = [];
  if (summary.fundedCount > 0) {
    rows.push({
      section: 'funding',
      label: 'Funded research',
      sub: `to ${plural(summary.fundedCount, 'project')}`,
      value: formatMoney(summary.given, { shorten: true }),
      isMoney: true,
      isPrivate: isGivingPrivate,
    });
  }
  if (summary.proposalsCount > 0) {
    rows.push({
      section: 'proposals',
      label: 'Received funding',
      sub: plural(summary.proposalsCount, 'proposal'),
      value: formatMoney(summary.raised, { shorten: true }),
      isMoney: true,
    });
  }
  if (summary.rfpsCount > 0) {
    rows.push({
      section: 'rfps',
      label: 'RFP budget',
      sub: `${plural(summary.rfpsCount, 'RFP')} posted`,
      value: formatMoney(summary.rfpBudget, { shorten: true }),
    });
  }
  if (summary.peerReviewsCount > 0) {
    rows.push({
      section: 'reviews',
      label: 'Peer-reviews',
      value: summary.peerReviewsCount.toLocaleString(),
    });
  }
  if (rows.length === 0) return <NoNumbersYet />;

  return (
    <ul className="flex border-y border-gray-100 py-2.5 lg:!flex-col lg:!border-y-0 lg:!py-0">
      {rows.map((row) => (
        <li
          key={row.section}
          className="min-w-0 flex-1 border-l border-gray-100 px-3 first:border-l-0 first:pl-0 last:pr-0 lg:!flex-none lg:!border-l-0 lg:!px-0"
        >
          <button
            type="button"
            onClick={() => onOpen(row.section)}
            className="group flex w-full flex-col-reverse items-start text-left lg:!flex-row lg:!items-center lg:!justify-between lg:!gap-3 lg:!border-b lg:!border-gray-100 lg:!py-2.5"
          >
            <span className="flex min-w-0 max-w-full flex-col">
              <span className="flex min-w-0 items-center gap-1 text-xs text-gray-500 lg:!text-[13.5px] lg:!font-semibold lg:!text-gray-900">
                <span className="truncate group-hover:underline">{row.label}</span>
                {row.isPrivate && (
                  <EyeOff
                    className="h-3 w-3 shrink-0 text-gray-400"
                    aria-label="Only you can see this"
                  />
                )}
              </span>
              {row.sub && <span className="hidden text-xs text-gray-500 lg:!block">{row.sub}</span>}
            </span>
            <span
              className={cn(
                'text-lg font-bold tabular-nums leading-6 tracking-tight',
                // Money in mono, as on the funding pages.
                row.isMoney ? 'font-mono tracking-normal text-emerald-700' : 'text-navy'
              )}
            >
              {row.value}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The numbers a profile usually leads with, shown as dashes until there are some. */
const EMPTY_LABELS = ['Funded research', 'Received funding', 'Peer-reviews'] as const;

function NoNumbersYet() {
  return (
    <ul className="flex border-y border-gray-100 py-2.5 lg:!flex-col lg:!border-y-0 lg:!py-0">
      {EMPTY_LABELS.map((label) => (
        <li
          key={label}
          className="flex min-w-0 flex-1 flex-col-reverse items-start border-l border-gray-100 px-3 first:border-l-0 first:pl-0 last:pr-0 lg:!flex-none lg:!flex-row lg:!items-center lg:!justify-between lg:!gap-3 lg:!border-b lg:!border-l-0 lg:!px-0 lg:!py-2.5"
        >
          <span className="truncate text-xs text-gray-500 lg:!text-[13.5px] lg:!font-semibold">
            {label}
          </span>
          <span className="text-lg font-bold leading-6 text-gray-300">
            <span aria-hidden="true">—</span>
            <span className="sr-only">none yet</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
