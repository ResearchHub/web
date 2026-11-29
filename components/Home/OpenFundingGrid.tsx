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
import { CARD_GRID, CardGridSkeleton, OpenFundingCard } from './OpenFundingCard';
import { useHomeAnalytics } from './homeAnalytics';
import { isOpenRfp, type OpenFunding } from './useOpenFunding';

export type RfpSort = 'newest' | 'funding' | 'fewest';

export const RFP_SORTS: readonly { readonly key: RfpSort; readonly label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'funding', label: 'Most funding' },
  { key: 'fewest', label: 'Fewest applicants' },
];

const grantOf = (entry: FeedEntry) => (entry.content as FeedGrantContent).grant;
const amountOf = (entry: FeedEntry) => getGrantBadgeAmount(grantOf(entry)).usd;
const applicantsOf = (entry: FeedEntry) => grantOf(entry).applicants?.length ?? 0;

/**
 * Sorted here, over what was loaded: the RFPs are a short list, all on the
 * page. Open ones come first whatever the order; they came in newest first.
 */
function sortEntries(entries: readonly FeedEntry[], key: RfpSort): readonly FeedEntry[] {
  const sorted =
    key === 'funding'
      ? [...entries].sort((a, b) => amountOf(b) - amountOf(a))
      : key === 'fewest'
        ? [...entries].sort((a, b) => applicantsOf(a) - applicantsOf(b))
        : entries;
  return [...sorted.filter(isOpenRfp), ...sorted.filter((entry) => !isOpenRfp(entry))];
}

// Contribute's panel (Stripe and all) and Apply's hand-off load on the first
// click, not with the page: the grid shows every open RFP.
const RfpPoolContributePanel = dynamic(
  () => import('@/components/Funding/RfpPoolContributePanel').then((m) => m.RfpPoolContributePanel),
  { ssr: false }
);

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

/** The open RFPs tab: a grid of cards in the order picked above it. */
export function OpenFundingGrid({
  openFunding,
  sort,
}: {
  readonly openFunding: OpenFunding;
  readonly sort: RfpSort;
}) {
  const { entries, isLoading, hasMore } = openFunding;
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
  const analytics = useHomeAnalytics();
  // The card whose pool the Contribute panel is adding to. Kept after the
  // panel closes, so it can animate out with its content.
  const [contributeTo, setContributeTo] = useState<FeedEntry | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const contributing = contributeTo ? (contributeTo.content as FeedGrantContent) : null;
  const contributingFunder = contributeTo ? funderOf(contributeTo) : '';

  const openContribute = (entry: FeedEntry, position: number) => {
    analytics.contributeClicked('rfp', entry.content.id, position);
    AnalyticsService.logEvent(LogEvent.RFP_FUND_CLICKED, {
      page: 'home',
      grant_id: String(grantOf(entry).id),
      open: true,
    });
    setContributeTo(entry);
    setIsPanelOpen(true);
  };

  return (
    <div>
      {isLoading ? (
        <CardGridSkeleton />
      ) : shown.length === 0 ? (
        <p className="rounded-[14px] border border-dashed border-gray-200 px-4 py-10 text-center text-sm text-gray-500">
          No open RFPs right now.{' '}
          <Link href="/fund" className="font-medium text-primary-600 hover:underline">
            See all RFPs
          </Link>
        </p>
      ) : (
        <div className={CARD_GRID}>
          {shown.map((entry, index) => (
            <OpenFundingCard
              key={entry.id}
              entry={entry}
              priority={index < 3}
              onOpen={() => analytics.cardOpened('rfp', entry.content.id, index)}
              closed={!isOpenRfp(entry)}
              onContribute={
                isOpenRfp(entry) && grantOf(entry).fundingPool?.status === 'OPEN'
                  ? () => openContribute(entry, index)
                  : undefined
              }
              onApply={
                isOpenRfp(entry)
                  ? () => void applyFromCard(entry, (href) => router.push(href))
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {hasMore && !isLoading && (
        <div className="mt-[18px] flex justify-center">
          <Link
            href="/fund"
            onClick={() => analytics.ctaClicked('see_all_rfps')}
            className={cn(buttonVariants({ variant: 'outlined', size: 'md' }), 'gap-1.5')}
          >
            See all RFPs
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
    </div>
  );
}
