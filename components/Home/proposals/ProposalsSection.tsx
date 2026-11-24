'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import { CARD_GRID, CardGridSkeleton } from '../OpenFundingCard';
import { useHomeAnalytics } from '../homeAnalytics';
import { useSeenOnce } from '../useSeenOnce';
import { OpenProposalCard } from './OpenProposalCard';
import { type OpenProposals, PROPOSALS_SHOWN } from './useOpenProposals';

/**
 * Proposals raising now, under the open RFPs: scientists' own plans, funded
 * directly. Nothing when none are open, including when they failed to load.
 */
export function ProposalsSection({ proposals }: { readonly proposals: OpenProposals }) {
  const analytics = useHomeAnalytics();
  const headingRef = useSeenOnce<HTMLDivElement>(() => analytics.sectionViewed('proposals'));
  if (!proposals.isLoading && proposals.entries.length === 0) return null;

  return (
    <section aria-labelledby="home-proposals" className="mt-14">
      <div ref={headingRef} className="mb-3.5">
        <h2
          id="home-proposals"
          className="font-serif text-2xl font-medium leading-[1.1] tracking-tight text-gray-900 tablet:!text-[27px]"
        >
          Proposals raising now
        </h2>
        <p className="mt-[3px] text-[13.5px] text-gray-500">
          Scientists’ own plans, looking for funders. Give to one directly.
        </p>
      </div>

      {proposals.isLoading ? (
        <CardGridSkeleton count={PROPOSALS_SHOWN} />
      ) : (
        <div className={CARD_GRID}>
          {proposals.entries.map((entry, index) => (
            <OpenProposalCard
              key={entry.id}
              entry={entry}
              onOpen={() => analytics.cardOpened('proposal', entry.content.id, index)}
            />
          ))}
        </div>
      )}

      <div className="mt-[18px] flex justify-center">
        <Link
          href="/fund/proposals"
          onClick={() => analytics.ctaClicked('see_all_proposals')}
          className={cn(buttonVariants({ variant: 'outlined', size: 'md' }), 'gap-1.5')}
        >
          See all proposals
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
