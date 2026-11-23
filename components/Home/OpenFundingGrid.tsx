'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { buttonVariants } from '@/components/ui/Button';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import { buildWorkUrl } from '@/utils/url';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { getGrantBadgeAmount, type FundingPool } from '@/types/grant';
import { cn } from '@/utils/styles';
import { CARD_COVER, OpenFundingCard } from './OpenFundingCard';
import type { OpenFunding } from './useOpenFunding';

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

// Contribute's panel (Stripe and all) and Apply's hand-off load on the first
// click, not with the page: the grid shows every open RFP.
const RfpPoolContributePanel = dynamic(
  () => import('@/components/Funding/RfpPoolContributePanel').then((m) => m.RfpPoolContributePanel),
  { ssr: false }
);

const GRID = 'grid grid-cols-1 gap-4 tablet:!grid-cols-2';

const funderOf = (entry: FeedEntry) => {
  const content = entry.content as FeedGrantContent;
  return content.grant.organization || content.organization || '';
};

/** Apply, as the RFP page's: a new proposal in the workspace with this RFP picked. */
async function applyFromCard(entry: FeedEntry, navigate: (href: string) => void) {
  const content = entry.content as FeedGrantContent;
  const { grant } = content;
  const { applyToRfp } = await import('@/components/Funding/lib/applyToRfp');
  applyToRfp({
    rfp: {
      id: String(grant.id),
      shortTitle: grant.shortTitle || content.title,
      imageUrl: content.previewImage ?? '',
      fundingAmount: grant.amount.usd ?? 0,
      organization: funderOf(entry),
      // The feed does not say whether proposals are private; the workspace
      // asks the server when it needs to know.
      fundingMechanism: grant.fundingMechanism ?? 'FUNDING',
      pageHref: buildWorkUrl({
        id: content.id,
        slug: content.slug,
        contentType: 'funding_request',
      }),
    },
    page: 'home',
    open: true,
    navigate,
  });
}

/** The open funding opportunities, as a grid of cards with a quiet sort above it. */
export function OpenFundingGrid({ openFunding }: { readonly openFunding: OpenFunding }) {
  const { entries, isLoading, hasMore } = openFunding;
  const [sort, setSort] = useState<SortKey>('newest');
  // Pools a contribution here just changed, by grant: the cards show the new
  // total at once, as the RFP page's pool card does, with no new request.
  const [updatedPools, setUpdatedPools] = useState<Record<number, FundingPool>>({});
  const withPools = useMemo(
    () =>
      entries.map((entry) => {
        const content = entry.content as FeedGrantContent;
        const pool = updatedPools[content.grant.id];
        return pool
          ? { ...entry, content: { ...content, grant: { ...content.grant, fundingPool: pool } } }
          : entry;
      }),
    [entries, updatedPools]
  );
  const shown = useMemo(() => sortEntries(withPools, sort), [withPools, sort]);
  const router = useRouter();
  // The card whose pool the Contribute panel is adding to. Kept after the
  // panel closes, so it can animate out with its content.
  const [contributeTo, setContributeTo] = useState<FeedEntry | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const contributing = contributeTo ? (contributeTo.content as FeedGrantContent) : null;
  const contributingFunder = contributeTo ? funderOf(contributeTo) : '';

  const openContribute = (entry: FeedEntry) => {
    AnalyticsService.logEvent(LogEvent.RFP_FUND_CLICKED, {
      page: 'home',
      grant_id: String(grantOf(entry).id),
      open: true,
    });
    setContributeTo(entry);
    setIsPanelOpen(true);
  };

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
              <div className={cn(CARD_COVER, 'animate-pulse bg-gray-100')} />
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
            <OpenFundingCard
              key={entry.id}
              entry={entry}
              priority={index < 3}
              onContribute={
                grantOf(entry).fundingPool?.status === 'OPEN'
                  ? () => openContribute(entry)
                  : undefined
              }
              onApply={() => void applyFromCard(entry, (href) => router.push(href))}
            />
          ))}
        </div>
      )}

      {hasMore && !isLoading && (
        <div className="mt-[18px] flex justify-center">
          <Link
            href="/fund"
            className={cn(buttonVariants({ variant: 'outlined', size: 'md' }), 'gap-1.5')}
          >
            See all on Fund
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      )}

      {contributing?.grant.fundingPool && (
        <RfpPoolContributePanel
          isOpen={isPanelOpen}
          onClose={() => setIsPanelOpen(false)}
          fundingPool={contributing.grant.fundingPool}
          title={contributing.title}
          imageUrl={contributing.previewImage}
          organization={contributingFunder || undefined}
          isPrize={isAwardMechanism(contributing.grant.fundingMechanism)}
          onContributeSuccess={(pool) => {
            if (pool) setUpdatedPools((pools) => ({ ...pools, [contributing.grant.id]: pool }));
          }}
        />
      )}
    </section>
  );
}
