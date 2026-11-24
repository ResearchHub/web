'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import { CARD_GRID, CardGridSkeleton } from '../OpenFundingCard';
import { OpenProposalCard } from './OpenProposalCard';
import type { OpenProposals } from './useOpenProposals';

/** Proposals raising now as cards, with a way to all of them. */
export function ProposalGrid({
  proposals,
  limit,
}: {
  readonly proposals: OpenProposals;
  readonly limit: number;
}) {
  if (proposals.isLoading) return <CardGridSkeleton count={limit} />;
  if (proposals.entries.length === 0) {
    return (
      <p className="rounded-[14px] border border-dashed border-gray-200 px-4 py-10 text-center text-sm text-gray-500">
        No proposals raising right now.
      </p>
    );
  }
  return (
    <>
      <div className={CARD_GRID}>
        {proposals.entries.slice(0, limit).map((entry) => (
          <OpenProposalCard key={entry.id} entry={entry} />
        ))}
      </div>
      <div className="mt-[18px] flex justify-center">
        <Link
          href="/fund/proposals"
          className={cn(buttonVariants({ variant: 'outlined', size: 'md' }), 'gap-1.5')}
        >
          See all proposals
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </>
  );
}
