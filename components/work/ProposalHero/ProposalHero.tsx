'use client';

import type { ReactNode } from 'react';
import { WorkHeader } from '@/components/work/WorkHeader/WorkHeader';
import { ProposalByline } from '@/components/work/ProposalByline';
import { WorkHero } from '@/components/work/WorkHero';
import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';

interface ProposalHeroProps {
  work: Work;
  metadata: WorkMetadata;
  /** The proposal's own menu items (share link, make public). */
  additionalMenuItems?: ReactNode;
  /** Beside the RFP line, e.g. "Fundraise closed". */
  badges?: ReactNode;
  /** The RFP it answers, the line over the title. */
  lead: ReactNode;
}

/**
 * A proposal's hero across the page, from tablet up, over the reading column
 * and the funding card (WorkHero): the RFP it answers over the title, the
 * byline under it, the cover picture beside them. Phones keep the cover at
 * the top of the column.
 */
export function ProposalHero({
  work,
  metadata,
  additionalMenuItems,
  badges,
  lead,
}: ProposalHeroProps) {
  return (
    <section aria-label="Proposal" className="hidden tablet:block">
      <WorkHeader
        work={work}
        metadata={metadata}
        additionalMenuItems={additionalMenuItems}
        inline={{ badges }}
        hideInsightsButton
        renderHeader={({ actions, badges: resolvedBadges }) => (
          <WorkHero
            lead={lead}
            badges={resolvedBadges}
            actions={actions}
            title={work.title}
            byline={<ProposalByline work={work} metadata={metadata} inHero className="mt-3" />}
            image={work.image}
            imageAlt={work.title}
          />
        )}
      />
    </section>
  );
}
