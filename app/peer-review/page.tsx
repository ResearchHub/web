import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { PageLayout } from '@/app/layouts/PageLayout';
import { SplitHero } from '@/components/Home/SplitHero';
import { EditorialBoard } from '@/components/Journal/EditorialBoard';
import { PEER_REVIEW_LINKS, PeerReviewBlock, PeerReviewSteps } from './PeerReviewHero';
import { ReviewsPageContent } from './ReviewsPageContent';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Peer Review',
  description:
    'Browse open peer-review bounties and earn $150 for each accepted review of a scientific research proposal.',
  url: '/peer-review',
});

/**
 * Peer review, laid out as /journal: the headline beside where peer review
 * fits in funding and the program's blue block, which holds its terms and its
 * editors; right under them the open bounties as cards (ReviewsPageContent); then the editorial board in
 * full.
 */
export default function PeerReviewPage() {
  return (
    <PageLayout>
      <section className="sr-only">
        <p>
          ResearchHub compensates researchers for peer-reviewing scientific proposals. Unlike
          traditional academic peer review, which is typically unpaid and can take months, reviews
          on ResearchHub are paid $150 each after quality check from established researchers, with
          turn-around times of around 10 days.
        </p>
        <p>
          Browse open peer-review bounties below to find proposals in your field of expertise. Each
          listing includes the proposal, reward amount, and submission deadline. When you find a
          match, submit a structured review following our peer review guidelines. Reviews are
          evaluated by the requesting author or our editorial team, and approved submissions receive
          compensation promptly.
        </p>
        <p>
          Quality peer review is essential to the scientific process, and we believe reviewers
          deserve to be compensated accordingly. By attaching real compensation to reviews,
          ResearchHub incentivizes faster, more thorough feedback — feedback that helps authors
          strengthen their work and helps readers assess new research. Reviewers also build a public
          track record of contributions that strengthens their academic profile over time.
        </p>
        <p>
          Whether you are a graduate student engaging with the latest research, a postdoc building
          your review track record, or an experienced scientist who wants fair compensation for work
          you would do regardless, ResearchHub makes peer review worth your time. Browse the open
          bounties to get started. Researchers are not required to use any peer reviews and funding
          opportunities never use peer reviews to gatekeep. Instead, peer reviews on ResearchHub are
          to provide the audience of authors, funders, and users with context about the research and
          ways it can improve.
        </p>
      </section>

      <div className="text-navy">
        <SplitHero
          id="peer-review-title"
          title="Where peer review finally pays."
          lead="Expert, public reviews of submitted proposals."
          links={PEER_REVIEW_LINKS}
          aside={
            <div className="grid gap-3">
              <PeerReviewSteps />
              <PeerReviewBlock />
            </div>
          }
        />

        <div className="mt-10 tablet:!mt-12">
          <ReviewsPageContent />
        </div>

        <div className="mt-14 tablet:!mt-16">
          <EditorialBoard lead="The editors who decide which reviews are accepted." />
        </div>
      </div>
    </PageLayout>
  );
}
