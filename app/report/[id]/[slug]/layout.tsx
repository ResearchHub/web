import { Metadata } from 'next';
import { buildArticleMetadata } from '@/lib/metadata';
import { stripHtml } from '@/utils/stringUtils';
import { PageLayout } from '@/app/layouts/PageLayout';
import { RegisteredReportHero } from '@/components/work/RegisteredReportHero';
import { RegisteredReportSidebar } from '@/components/work/RegisteredReportSidebar';
import { RegisteredReportTabs } from '@/components/work/RegisteredReportTabs';
import { WorkTabProvider } from '@/components/work/WorkHeader';
import { splitReportStage } from '@/components/work/lib/reportStage';
import { CommentService } from '@/services/comment.service';
import {
  buildRegisteredReportTrackerHref,
  buildRegisteredReportUrl,
  getAccessibleRegisteredReportTracker,
  hasRegisteredReportSourceProposal,
} from '@/utils/registeredReportRoute';
import {
  getRegisteredReportMetadata,
  getRegisteredReportWorkOrNotFound,
} from '@/components/work/registeredReportRouteServer';

interface Props {
  params: Promise<{
    id: string;
    slug: string;
  }>;
  children: React.ReactNode;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, slug } = await params;
  const payload = await getRegisteredReportWorkOrNotFound(id);
  const work = payload.work;
  const previewText = stripHtml(work.previewContent || work.abstract || '').substring(0, 155);

  return buildArticleMetadata({
    title: work.title,
    description: previewText || 'View this registered report on ResearchHub.',
    url: buildRegisteredReportUrl(work.id, slug),
    image: work.image,
    publishedTime: work.publishedDate || work.createdDate,
    modifiedTime: work.updatedDate,
    authors: work.authors.map((author) => author.authorProfile.fullName),
  });
}

export default async function RegisteredReportLayout({ params, children }: Readonly<Props>) {
  const { id, slug } = await params;
  const payload = await getRegisteredReportWorkOrNotFound(id);
  const hasSourceProposal = hasRegisteredReportSourceProposal(payload);
  const sourceProposalPostId = payload.tracker.find((step) => step.stage === 'proposal')?.postId;
  const [metadata, authorUpdates] = await Promise.all([
    getRegisteredReportMetadata(payload.work),
    hasSourceProposal && sourceProposalPostId
      ? CommentService.fetchAuthorPosts({
          documentId: sourceProposalPostId,
          contentType: 'preregistration',
        })
      : [],
  ]);
  const tracker = getAccessibleRegisteredReportTracker(payload);
  const reviewsTabUrl = hasSourceProposal
    ? `${buildRegisteredReportUrl(payload.work.id, slug)}/reviews`
    : undefined;
  const proposalStep = tracker.find((step) => step.stage === 'proposal');
  const proposalUrl =
    hasSourceProposal && proposalStep
      ? buildRegisteredReportTrackerHref(proposalStep, payload.work.id)
      : null;
  const peerReviews = payload.proposal?.peerReviews ?? [];

  const details = (className?: string) => (
    <RegisteredReportSidebar
      reportId={payload.work.id}
      stage={splitReportStage(payload.work.title).stage}
      proposal={payload.proposal}
      tracker={tracker}
      reportDoi={payload.work.doi}
      reviewsUrl={reviewsTabUrl}
      proposalUrl={proposalUrl}
      className={className}
    />
  );

  // A document page, as a proposal's: the hero across the top, then the tabs
  // and the report in the column, and from 1024px up the journal's card and
  // the report's path and reviews beside it. Below that they close the page.
  return (
    <WorkTabProvider>
      <PageLayout
        contentWidth="document"
        topBanner={
          <RegisteredReportHero
            work={payload.work}
            metadata={metadata}
            peerReviews={peerReviews}
            reviewsUrl={reviewsTabUrl}
            proposalUrl={proposalUrl}
          />
        }
        rightSidebarBare
        rightSidebar={details()}
      >
        <RegisteredReportTabs
          reportId={payload.work.id}
          slug={slug}
          hasSourceProposal={hasSourceProposal}
          peerReviews={peerReviews}
          updateCount={authorUpdates.length}
        />
        {children}
        {details('mt-12 border-t border-gray-200 pt-8 lg:hidden')}
      </PageLayout>
    </WorkTabProvider>
  );
}
