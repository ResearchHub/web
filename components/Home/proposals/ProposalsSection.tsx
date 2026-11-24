'use client';

import { ProposalGrid } from './ProposalGrid';
import type { OpenProposals } from './useOpenProposals';

/** Proposals raising now, as their own section under the open RFPs. */
export function ProposalsSection({ proposals }: { readonly proposals: OpenProposals }) {
  return (
    <section aria-labelledby="home-proposals" className="mt-14">
      <div className="mb-3.5">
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
      <ProposalGrid proposals={proposals} limit={4} />
    </section>
  );
}
