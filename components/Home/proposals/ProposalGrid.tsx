'use client';

import { type ReactNode, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import type { FeedEntry, FeedPostContent } from '@/types/feed';
import { cn } from '@/utils/styles';
import { buildWorkUrl } from '@/utils/url';
import { CARD_GRID, CardGridSkeleton } from '../OpenFundingCard';
import type { CardGridPage } from '../OpenFundingGrid';
import { useHomeAnalytics } from '../homeAnalytics';
import { PAGE_CARDS } from '../useFeedPages';
import { OpenProposalCard } from './OpenProposalCard';
import { type OpenProposals, PROPOSALS_SHOWN } from './useOpenProposals';

// The panel (Stripe and all) loads on the first Contribute, not with the page.
const ProposalContributePanel = dynamic(
  () => import('./ProposalContributePanel').then((m) => m.ProposalContributePanel),
  { ssr: false }
);

/**
 * The proposals section: scientists' own plans raising money now, funded
 * directly. While a new order loads, the last one stays, dimmed. Off the
 * homepage (`page`), it sends none of the homepage's events and leaves the
 * link to all proposals to the section around it.
 */
export function ProposalGrid({
  proposals,
  page = 'home',
  empty = 'No proposals raising money right now.',
  actions,
  gridClassName = CARD_GRID,
  skeletonCount,
}: {
  readonly proposals: OpenProposals;
  readonly page?: CardGridPage;
  /** What an empty grid says. */
  readonly empty?: ReactNode;
  readonly actions?: (entry: FeedEntry) => ReactNode;
  /** The grid's columns: two by default, as on the homepage. */
  readonly gridClassName?: string;
  /** How many placeholders show while it loads, when not the page's usual. */
  readonly skeletonCount?: number;
}) {
  const homeAnalytics = useHomeAnalytics();
  const analytics = page === 'home' ? homeAnalytics : null;
  // Kept after the panel closes, so it can animate out with its content.
  const [contributeTo, setContributeTo] = useState<FeedPostContent | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const openContribute = (entry: FeedEntry, position: number) => {
    analytics?.contributeClicked('proposal', entry.content.id, position);
    setContributeTo(entry.content as FeedPostContent);
    setIsPanelOpen(true);
  };

  return (
    <div>
      {proposals.isLoading ? (
        <CardGridSkeleton
          count={skeletonCount ?? (page === 'fund' ? PAGE_CARDS : PROPOSALS_SHOWN)}
          className={gridClassName}
        />
      ) : proposals.entries.length === 0 ? (
        <p className="rounded-[14px] border border-dashed border-gray-200 px-4 py-10 text-center text-sm text-gray-500">
          {empty}
        </p>
      ) : (
        <div
          aria-busy={proposals.isSorting}
          className={cn(
            gridClassName,
            'transition-opacity duration-150',
            proposals.isSorting && 'opacity-60'
          )}
        >
          {proposals.entries.map((entry, index) => (
            <OpenProposalCard
              key={entry.id}
              entry={entry}
              onOpen={() => analytics?.cardOpened('proposal', entry.content.id, index)}
              actions={actions?.(entry)}
              onContribute={
                (entry.content as FeedPostContent).fundraise?.status === 'OPEN'
                  ? () => openContribute(entry, index)
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {analytics && (
        <div className="mt-[18px] flex justify-center">
          <Link
            href="/proposals"
            onClick={() => analytics.ctaClicked('see_all_proposals')}
            className={cn(buttonVariants({ variant: 'ghost', size: 'md' }), 'gap-1.5')}
          >
            See all proposals
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      )}

      {contributeTo?.fundraise && (
        <ProposalContributePanel
          isOpen={isPanelOpen}
          onClose={() => setIsPanelOpen(false)}
          fundraise={contributeTo.fundraise}
          title={contributeTo.title}
          imageUrl={contributeTo.previewImage ?? undefined}
          author={contributeTo.authors[0]?.fullName}
          returnPath={buildWorkUrl({
            id: contributeTo.id,
            slug: contributeTo.slug,
            contentType: 'preregistration',
          })}
          onContributeSuccess={proposals.refresh}
        />
      )}
    </div>
  );
}
