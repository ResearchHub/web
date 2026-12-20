import { Metadata } from 'next';
import Link from 'next/link';
import { RfpsPage } from '@/components/Home/RfpsPage';
import { SHOW_ALL_RFPS_PARAM, isTrueParam } from '@/components/Funding/lib/adminFeedParams';
import { buildOpenGraphMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Request for Proposals',
  description:
    'Open requests for proposals (RFPs): fund a specific research question, or apply to answer one. Each call lists its scope, budget and deadline.',
  url: '/fund',
});

/**
 * Every RFP, where the homepage's See all RFPs leads: open ones, then closed
 * ones (RfpsPage). Off the site's menus. The switch a moderator sets in the
 * shield menu is read here, from the URL.
 */
export default async function FundPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const showAllRfps = isTrueParam((await searchParams)[SHOW_ALL_RFPS_PARAM]);
  return (
    <>
      <section className="sr-only">
        <p>
          ResearchHub provides direct funding pathways for scientific research. Browse open requests
          for proposals posted by the ResearchHub Foundation and community funders, or create a
          proposal to pitch your own research for funding consideration.
        </p>
        <p>
          Each request for proposal includes a defined scope of work, funding amount in USD, and a
          deadline for submissions. RFPs span a range of disciplines — biomedical sciences,
          computational biology, physics, economics, and beyond — so there is likely one relevant to
          your area of expertise. Researchers who find a match can apply directly, with all
          materials submitted and reviewed on-platform.
        </p>
        <p>
          Researchers can also create their own proposals to pursue original work. Each proposal
          undergoes open peer review where community members and domain experts evaluate the
          methodology, significance, and feasibility of the research. Funded projects receive RSC
          directly, with no intermediaries or extended application cycles.
        </p>
        <p>
          Traditional funding processes often involve months of preparation and long wait times.
          ResearchHub streamlines this with clear requirements, open peer review, and practical
          timelines. The entire process is visible on-platform from submission to funding decision.
          Browse the open RFPs below, or see the <Link href="/proposals">proposals</Link>{' '}
          researchers have submitted that are seeking support.
        </p>
        <p>
          Researchers at US-based institutions can attach their University nonprofit to their
          fundraise to enable tax deductible contributions from funders. Additionally, nonprofit
          attachment enables quick delivery of funds to the researcher's university bank account,
          typically landing as discretionary funds within 2-3 weeks from fundraise close. These
          funds are not typically subject to university indirects or overhead fees, and may only be
          subject to a gift fee as specified by the researcher's university.
        </p>
      </section>
      <RfpsPage showAllRfps={showAllRfps} />
    </>
  );
}
