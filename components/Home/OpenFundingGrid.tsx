'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { getGrantBadgeAmount } from '@/types/grant';
import { cn } from '@/utils/styles';
import { OpenFundingCard } from './OpenFundingCard';
import { useOpenFunding } from './useOpenFunding';

/** The rest are on the Fund page. */
const CARDS_SHOWN = 9;

type SortKey = 'newest' | 'funding' | 'fewest';

const SORTS: readonly { readonly key: SortKey; readonly label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'funding', label: 'Most funding' },
  { key: 'fewest', label: 'Fewest applicants' },
];

const grantOf = (entry: FeedEntry) => (entry.content as FeedGrantContent).grant;
const amountOf = (entry: FeedEntry) => getGrantBadgeAmount(grantOf(entry)).usd;
const applicantsOf = (entry: FeedEntry) => grantOf(entry).applicants?.length ?? 0;

/**
 * Sorted here, over what was loaded: the open RFPs are a short list, all on
 * the page. The order they came in is newest first.
 */
function sortEntries(entries: readonly FeedEntry[], key: SortKey): readonly FeedEntry[] {
  if (key === 'funding') return [...entries].sort((a, b) => amountOf(b) - amountOf(a));
  if (key === 'fewest') return [...entries].sort((a, b) => applicantsOf(a) - applicantsOf(b));
  return entries;
}

const GRID = 'grid grid-cols-1 gap-4 tablet:!grid-cols-2 wide:!grid-cols-3';

/** The open funding opportunities, as a grid of cards with a quiet sort above it. */
export function OpenFundingGrid() {
  const { entries, isLoading, hasMore } = useOpenFunding();
  const [sort, setSort] = useState<SortKey>('newest');
  const shown = useMemo(() => sortEntries(entries, sort).slice(0, CARDS_SHOWN), [entries, sort]);
  const hasMoreThanShown = hasMore || entries.length > CARDS_SHOWN;

  const summary = isLoading
    ? 'Give to one, or apply if you’re a scientist.'
    : `${entries.length} open now. Give to one, or apply if you’re a scientist.`;

  return (
    <section aria-labelledby="home-open" id="open">
      <div className="mb-3.5 flex flex-wrap items-end gap-x-5 gap-y-2">
        <div className="mr-auto">
          <h2
            id="home-open"
            className="font-serif text-2xl font-medium leading-[1.1] tracking-tight text-gray-900 tablet:!text-[27px]"
          >
            Open funding opportunities
          </h2>
          <p className="mt-[3px] text-[13.5px] text-gray-500">{summary}</p>
        </div>
        <div
          role="group"
          aria-label="Sort opportunities"
          className="flex items-center gap-0.5 text-[13px] text-gray-400"
        >
          <span className="mr-1.5">Sort</span>
          {SORTS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={sort === key}
              onClick={() => setSort(key)}
              className={cn(
                'rounded-md px-2 py-1 text-[13px] font-medium transition-colors',
                sort === key ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-900'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className={GRID} aria-busy>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="overflow-hidden rounded-[14px] border border-gray-200 bg-white">
              <div className="aspect-[1.91/1] animate-pulse bg-gray-100" />
              <div className="space-y-2.5 p-4">
                <div className="h-3 w-1/3 animate-pulse rounded bg-gray-100" />
                <div className="h-4 w-4/5 animate-pulse rounded bg-gray-100" />
                <div className="h-6 w-1/4 animate-pulse rounded bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-[14px] border border-dashed border-gray-200 px-4 py-10 text-center text-sm text-gray-500">
          No open funding right now.{' '}
          <Link href="/fund" className="font-medium text-primary-600 hover:underline">
            See all RFPs
          </Link>
        </p>
      ) : (
        <div className={GRID}>
          {shown.map((entry, index) => (
            <OpenFundingCard key={entry.id} entry={entry} priority={index < 3} />
          ))}
        </div>
      )}

      {hasMoreThanShown && !isLoading && (
        <div className="mt-[18px] flex justify-center">
          <Link
            href="/fund"
            className={cn(buttonVariants({ variant: 'outlined', size: 'md' }), 'gap-1.5')}
          >
            {/* Past one page the total is not known here. */}
            {hasMore ? 'Show all' : `Show all ${entries.length}`}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      )}
    </section>
  );
}
