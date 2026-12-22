'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { GiveCall } from '@/app/give/components/GiveCall';
import { IncludePrivateProposalsControl } from '@/components/Funding/IncludePrivateProposalsControl';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { isUnderfundedFoundationRfp } from '@/components/Funding/lib/underfundedFoundationRfp';
import { useUser } from '@/contexts/UserContext';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import type { FeedEntry, FeedGrantContent, FeedPostContent } from '@/types/feed';
import type { FundingPool } from '@/types/grant';
import { isHubEditorOrModerator } from '@/utils/permissions';
import { buildWorkUrl } from '@/utils/url';
import { ListHeading, ShowMoreButton, SortButtons } from '../ListControls';
import { CARD_GRID_WIDE } from '../OpenFundingCard';
import { OpenFundingGrid, RFP_SORTS, type RfpSort } from '../OpenFundingGrid';
import { ProposalGrid } from '../proposals/ProposalGrid';
import { PROPOSAL_SORTS, type ProposalSort } from '../proposals/useOpenProposals';
import { type FeedQuery, useFeedPages } from '../useFeedPages';
import { useOpenFunding } from '../useOpenFunding';
import { useSeenOnce } from '../useSeenOnce';
import { FeaturedRfp } from './FeaturedRfp';
import { FUND_HERO, FUND_SECTIONS } from './fundCopy';
import { WhyGive } from './WhyGive';

/** The proposal sorts, Most raised first: what a funder browsing wants to see moving. */
const FUND_PROPOSAL_SORTS = [
  ...PROPOSAL_SORTS.filter((option) => option.key === 'amount_raised'),
  ...PROPOSAL_SORTS.filter((option) => option.key !== 'amount_raised'),
];

/** Proposals shown at first, and added by each Show more: two rows of three. */
const PROPOSALS_PAGE = 6;

/** Proposals raising now: open and not past their deadline, which the API leaves out itself. */
const raisingQuery = (ordering: ProposalSort): FeedQuery => ({
  endpoint: 'funding_feed',
  contentType: 'PREREGISTRATION',
  fundraiseStatus: 'OPEN',
  includeEnded: false,
  ordering,
});

/** RFPs no longer taking proposals, closed or past their deadline, newest first. */
const CLOSED_RFPS: FeedQuery = {
  endpoint: 'grant_feed',
  contentType: 'GRANT',
  status: 'CLOSED',
  ordering: 'newest',
};

const grantOf = (entry: FeedEntry) => (entry.content as FeedGrantContent).grant;
const raisedOf = (entry: FeedEntry) => grantOf(entry).fundingPool?.amountRaised.usd ?? 0;

/** The open RFP the hero leads with: the one with an open pool that has raised the most. */
function pickFeatured(entries: readonly FeedEntry[]): FeedEntry | null {
  const withPool = entries.filter((entry) => grantOf(entry).fundingPool?.status === 'OPEN');
  if (withPool.length === 0) return entries[0] ?? null;
  return withPool.reduce((best, entry) => (raisedOf(entry) > raisedOf(best) ? entry : best));
}

/** A proposal still raising: its deadline, when it has one, not passed since the API answered. */
function isStillRaising(entry: FeedEntry, now: number): boolean {
  const end = (entry.content as FeedPostContent).fundraise?.endDate;
  return !end || new Date(end).getTime() >= now;
}

// The pool's Fund panel (Stripe and all) loads on the first click, not with the page.
const RfpPoolContributePanel = dynamic(
  () => import('@/components/Funding/RfpPoolContributePanel').then((m) => m.RfpPoolContributePanel),
  { ssr: false }
);

/**
 * /fund, in /start's look: a headline beside the open RFP that has raised
 * the most (FeaturedRfp), why giving here is worth it (WhyGive), the other
 * open RFPs, scientists raising money for their own proposals now, the
 * RFPs that have closed, and /give's call with our chief of staff. The open
 * RFPs are the homepage's request (useOpenFunding); the proposals, still
 * before their deadline, load once their section comes near the screen. A moderator who asked to (`showAllRfps`, from the shield menu)
 * also sees the Foundation's unfunded placeholders.
 */
export function FundPage({ showAllRfps = false }: { readonly showAllRfps?: boolean }) {
  const { user } = useUser();
  const isModerator = isHubEditorOrModerator(user);
  const showAll = isModerator && showAllRfps;
  const openFunding = useOpenFunding({ showAll });

  // A contribution in the hero's panel moves its total at once, with no new request.
  const [updatedPools, setUpdatedPools] = useState<Record<number, FundingPool>>({});
  const entries = useMemo(
    () =>
      openFunding.entries.map((entry) => {
        const content = entry.content as FeedGrantContent;
        const pool = updatedPools[content.grant.id];
        return pool
          ? { ...entry, content: { ...content, grant: { ...content.grant, fundingPool: pool } } }
          : entry;
      }),
    [openFunding.entries, updatedPools]
  );
  const featured = useMemo(() => pickFeatured(entries), [entries]);
  const others = useMemo(
    () => entries.filter((entry) => entry.id !== featured?.id),
    [entries, featured]
  );
  const [panelOpen, setPanelOpen] = useState(false);
  const featuredContent = featured ? (featured.content as FeedGrantContent) : null;
  const featuredPool = featuredContent?.grant.fundingPool;
  const openFeatured = () => {
    if (!featuredContent) return;
    AnalyticsService.logEvent(LogEvent.RFP_FUND_CLICKED, {
      page: 'fund',
      grant_id: String(featuredContent.grant.id),
      open: true,
      placement: 'featured',
    });
    setPanelOpen(true);
  };

  const [rfpSort, setRfpSort] = useState<RfpSort>('funding');

  const [proposalSort, setProposalSort] = useState<ProposalSort>('amount_raised');
  const [proposalsNear, setProposalsNear] = useState(false);
  const proposalsRef = useSeenOnce<HTMLElement>(() => setProposalsNear(true), '600px 0px');
  const proposals = useFeedPages(raisingQuery(proposalSort), proposalsNear, PROPOSALS_PAGE);
  const raisingNow = useMemo(() => {
    const now = Date.now();
    return {
      ...proposals,
      entries: proposals.entries.filter((entry) => isStillRaising(entry, now)),
    };
  }, [proposals]);

  const [closedNear, setClosedNear] = useState(false);
  const closedRef = useSeenOnce<HTMLElement>(() => setClosedNear(true), '400px 0px');
  const closed = useFeedPages(CLOSED_RFPS, closedNear);
  const closedShown = useMemo(
    () =>
      showAll
        ? closed.entries
        : closed.entries.filter((entry) => !isUnderfundedFoundationRfp(entry)),
    [closed.entries, showAll]
  );

  return (
    <div className="text-navy">
      <section
        aria-labelledby="fund-title"
        className="grid gap-8 lg:items-center lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-10 wide:grid-cols-[minmax(0,410px)_minmax(0,1fr)] wide:gap-12"
      >
        <div className="flex flex-col">
          <h1
            id="fund-title"
            className="text-[38px] font-semibold leading-[1.02] tracking-[-0.05em] tablet:!text-[56px] lg:!text-[48px] wide:!text-[56px]"
          >
            {FUND_HERO.title}
          </h1>
          <p className="mt-5 text-[17px] leading-relaxed text-navy/70">{FUND_HERO.lead}</p>
        </div>
        {featured ? (
          <FeaturedRfp
            entry={featured}
            onFund={featuredPool?.status === 'OPEN' ? openFeatured : undefined}
          />
        ) : (
          openFunding.isLoading && <div className="h-[420px] animate-pulse bg-primary-100" />
        )}
      </section>

      <div className="mt-14 tablet:!mt-16">
        <WhyGive />
      </div>

      {(openFunding.isLoading || others.length > 0) && (
        <section aria-labelledby="fund-open-rfps" className="mt-14 tablet:!mt-16">
          <ListHeading
            id="fund-open-rfps"
            title={FUND_SECTIONS.rfps}
            sorts={
              <div className="flex items-center gap-2">
                <SortButtons
                  label="Sort open RFPs"
                  options={RFP_SORTS}
                  value={rfpSort}
                  onChange={setRfpSort}
                />
                {isModerator && <IncludePrivateProposalsControl locked showAllRfpsToggle />}
              </div>
            }
          />
          <OpenFundingGrid
            openFunding={{ entries: others, isLoading: openFunding.isLoading }}
            sort={rfpSort}
            page="fund"
            gridClassName={CARD_GRID_WIDE}
            coversFirst={false}
          />
        </section>
      )}

      <section ref={proposalsRef} aria-labelledby="fund-proposals" className="mt-14 tablet:!mt-16">
        <ListHeading
          id="fund-proposals"
          title={FUND_SECTIONS.proposals}
          sorts={
            <SortButtons
              label="Sort proposals"
              options={FUND_PROPOSAL_SORTS}
              value={proposalSort}
              onChange={setProposalSort}
            />
          }
        />
        <p className="-mt-3 mb-5 text-[14.5px] text-navy/60">{FUND_SECTIONS.proposalsLead}</p>
        <ProposalGrid
          proposals={raisingNow}
          page="fund"
          gridClassName={CARD_GRID_WIDE}
          skeletonCount={PROPOSALS_PAGE}
        />
        <ShowMoreButton
          hasMore={proposals.hasMore}
          isLoadingMore={proposals.isLoadingMore}
          onClick={proposals.loadMore}
        />
      </section>

      <section ref={closedRef} aria-labelledby="fund-closed-rfps" className="mt-14 tablet:!mt-16">
        <ListHeading id="fund-closed-rfps" title={FUND_SECTIONS.past} />
        <OpenFundingGrid
          openFunding={{ entries: closedShown, isLoading: closed.isLoading }}
          sort="newest"
          page="fund"
          empty="No closed RFPs yet."
          coversFirst={false}
          gridClassName={CARD_GRID_WIDE}
        />
        <ShowMoreButton
          hasMore={closed.hasMore}
          isLoadingMore={closed.isLoadingMore}
          onClick={closed.loadMore}
        />
      </section>

      <div className="mt-14 tablet:!mt-16">
        <GiveCall />
      </div>

      {featuredContent && featuredPool && (
        <RfpPoolContributePanel
          isOpen={panelOpen}
          onClose={() => setPanelOpen(false)}
          fundingPool={featuredPool}
          title={featuredContent.title}
          imageUrl={featuredContent.previewImage}
          organization={featuredContent.grant.organization || featuredContent.organization}
          isPrize={isAwardMechanism(featuredContent.grant.fundingMechanism)}
          returnPath={buildWorkUrl({
            id: featuredContent.id,
            slug: featuredContent.slug,
            contentType: 'funding_request',
          })}
          onContributeSuccess={(pool) => {
            if (pool) setUpdatedPools((pools) => ({ ...pools, [featuredContent.grant.id]: pool }));
          }}
        />
      )}
    </div>
  );
}
