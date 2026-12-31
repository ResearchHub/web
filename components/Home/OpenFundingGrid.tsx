'use client';

import { type ReactNode, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { buttonVariants } from '@/components/ui/Button';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import { buildWorkUrl } from '@/utils/url';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { type FundingPool, isGrantActive } from '@/types/grant';
import { cn } from '@/utils/styles';
import { TOPIC_POOLS_ON } from '@/utils/topicPools';
import { CARD_GRID, CardGridSkeleton, OpenFundingCard, rfpAmount } from './OpenFundingCard';
import { useHomeAnalytics } from './homeAnalytics';
import type { OpenFunding } from './useOpenFunding';

export type RfpSort = 'newest' | 'funding' | 'fewest';

export const RFP_SORTS: readonly { readonly key: RfpSort; readonly label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'funding', label: 'Most funding' },
  { key: 'fewest', label: 'Fewest proposals' },
];

export type HomeRfpSort = 'featured' | RfpSort;

export const HOME_RFP_SORTS: readonly { readonly key: HomeRfpSort; readonly label: string }[] = [
  { key: 'featured', label: 'Featured' },
  ...RFP_SORTS,
];

const grantOf = (entry: FeedEntry) => (entry.content as FeedGrantContent).grant;
/** By the amount on each card, so Most funding orders what a visitor reads. */
const amountOf = (entry: FeedEntry) => rfpAmount(entry.content as FeedGrantContent).usd;
const proposalsOf = (entry: FeedEntry) => grantOf(entry).applicants?.length ?? 0;

/** Sorted here, over what was loaded: the open RFPs are a short list, all on the page, newest first. */
function sortEntries(entries: readonly FeedEntry[], key: RfpSort): readonly FeedEntry[] {
  if (key === 'funding') return [...entries].sort((a, b) => amountOf(b) - amountOf(a));
  if (key === 'fewest') return [...entries].sort((a, b) => proposalsOf(a) - proposalsOf(b));
  return entries;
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

/**
 * Where a grid of cards is: the homepage, My funding before the user has any,
 * /fund and /proposals, or an author's profile.
 */
export type CardGridPage = 'home' | 'my_funding' | 'fund' | 'profile';

/** Apply, as the RFP page's: a new proposal in the workspace with this RFP picked. */
async function applyFromCard(
  entry: FeedEntry,
  page: CardGridPage,
  navigate: (href: string) => void
) {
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
    page,
    open: true,
    navigate,
  });
}

/**
 * A grid of RFP cards in the order picked above it, then on the homepage a
 * link to all of them on /fund. Off the homepage (`page`), the grid sends
 * none of the homepage's events, only the RFP funnel's, and leaves links to
 * the section around it. Only an RFP still taking proposals gets Apply and
 * Contribute.
 */
export function OpenFundingGrid({
  openFunding,
  sort,
  page = 'home',
  empty = 'No open RFPs right now.',
  coversFirst = true,
  actions,
  gridClassName = CARD_GRID,
}: {
  readonly openFunding: OpenFunding;
  readonly sort: RfpSort;
  readonly page?: CardGridPage;
  /** What an empty grid says. */
  readonly empty?: ReactNode;
  /** Loads the first covers straight away: false for a grid below the fold. */
  readonly coversFirst?: boolean;
  readonly actions?: (entry: FeedEntry) => ReactNode;
  /** The grid's columns: two by default, as on the homepage. */
  readonly gridClassName?: string;
}) {
  const { entries, isLoading } = openFunding;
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
  const homeAnalytics = useHomeAnalytics();
  const analytics = page === 'home' ? homeAnalytics : null;
  // The card whose pool the Contribute panel is adding to. Kept after the
  // panel closes, so it can animate out with its content.
  const [contributeTo, setContributeTo] = useState<FeedEntry | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const contributing = contributeTo ? (contributeTo.content as FeedGrantContent) : null;
  const contributingFunder = contributeTo ? funderOf(contributeTo) : '';

  const openContribute = (entry: FeedEntry, position: number) => {
    analytics?.contributeClicked('rfp', entry.content.id, position);
    AnalyticsService.logEvent(LogEvent.RFP_FUND_CLICKED, {
      page,
      grant_id: String(grantOf(entry).id),
      open: true,
    });
    setContributeTo(entry);
    setIsPanelOpen(true);
  };

  return (
    <div>
      {isLoading ? (
        <CardGridSkeleton className={gridClassName} />
      ) : shown.length === 0 ? (
        <p className="rounded-[14px] border border-dashed border-gray-200 px-4 py-10 text-center text-sm text-gray-500">
          {empty}
          {page !== 'fund' && (
            <>
              {' '}
              <Link href="/fund" className="font-medium text-primary-600 hover:underline">
                {TOPIC_POOLS_ON ? 'See all open calls' : 'See all RFPs'}
              </Link>
            </>
          )}
        </p>
      ) : (
        <div className={gridClassName}>
          {shown.map((entry, index) => (
            <OpenFundingCard
              key={entry.id}
              entry={entry}
              priority={coversFirst && index < 3}
              onOpen={() => analytics?.cardOpened('rfp', entry.content.id, index)}
              actions={actions?.(entry)}
              onContribute={
                isGrantActive(grantOf(entry)) && grantOf(entry).fundingPool?.status === 'OPEN'
                  ? () => openContribute(entry, index)
                  : undefined
              }
              onApply={
                isGrantActive(grantOf(entry))
                  ? () => void applyFromCard(entry, page, (href) => router.push(href))
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {/* Always there: completed RFPs are one click away on /fund, never on the homepage. */}
      {analytics && !isLoading && shown.length > 0 && (
        <div className="mt-[18px] flex justify-center">
          <Link
            href="/fund"
            onClick={() => analytics.ctaClicked('see_all_rfps')}
            className={cn(buttonVariants({ variant: 'ghost', size: 'md' }), 'gap-1.5')}
          >
            {TOPIC_POOLS_ON ? 'See all open calls' : 'See all RFPs'}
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
          returnPath={buildWorkUrl({
            id: contributing.id,
            slug: contributing.slug,
            contentType: 'funding_request',
          })}
          onContributeSuccess={(pool) => {
            if (pool) setUpdatedPools((pools) => ({ ...pools, [contributing.grant.id]: pool }));
          }}
        />
      )}
    </div>
  );
}
