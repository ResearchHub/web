import { Suspense } from 'react';
import { JsonLd } from '@/components/JsonLd';
import { buildWorkStructuredData } from '@/lib/metadata-helpers';
import { Metadata } from 'next';
import { CommentService } from '@/services/comment.service';
import { buildArticleMetadata } from '@/lib/metadata';
import { getShareToken } from '@/lib/shareToken/server';
import { stripHtml } from '@/utils/stringUtils';
import { PageLayout } from '@/app/layouts/PageLayout';
import { WorkHeaderProposal, WorkTabProvider } from '@/components/work/WorkHeader/index';
import { FundPanelProvider } from '@/components/Funding/FundPanelContext';
import { RecommendedDafGrants } from '@/components/Funding/RecommendedDafGrants';
import { ProposalByline } from '@/components/work/ProposalByline';
import { ProposalTabs } from '@/components/work/ProposalTabs';
import { ProposalActionBar } from '@/components/work/ProposalActionBar';
import { ProposalSidebar } from '@/components/work/ProposalSidebar';
import { getProposalMetadata, getProposalOrNotFound } from '@/components/work/proposalRouteServer';
import { RegisteredReportRouteTrackerLoader } from '@/components/work/RegisteredReportRouteTrackerLoader';
import type { RegisteredReportTrackerStep } from '@/types/registeredReport';

interface Props {
  params: Promise<{
    id: string;
    slug: string;
  }>;
  children: React.ReactNode;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, slug } = await params;
  try {
    const [work, shareToken] = await Promise.all([getProposalOrNotFound(id), getShareToken()]);
    const previewText = stripHtml(work.previewContent || '').substring(0, 155);
    const description =
      work.abstract || previewText || 'View this research proposal on ResearchHub.';
    return {
      ...buildArticleMetadata({
        title: work.title,
        description,
        url: `/proposal/${id}/${slug}`,
        image: work.image,
        publishedTime: work.publishedDate || work.createdDate,
        modifiedTime: work.updatedDate,
        authors: work.authors.map((a) => a.authorProfile.fullName),
      }),
      // Tokenized URL — private proposal, keep it out of search indexes.
      ...(shareToken ? { robots: { index: false, follow: false } } : {}),
    };
  } catch {
    return {};
  }
}

export default async function ProposalSlugLayout({ params, children }: Props) {
  const { id, slug } = await params;

  const work = await getProposalOrNotFound(id);

  const [metadata, authorPosts] = await Promise.all([
    getProposalMetadata(work.unifiedDocumentId?.toString() || ''),
    CommentService.fetchAuthorPosts({
      documentId: work.id,
      contentType: work.contentType,
    }),
  ]);
  const trackerWithoutReport: RegisteredReportTrackerStep[] | undefined =
    metadata.fundraising?.status === 'COMPLETED' && !work.registeredReportId
      ? [
          {
            stage: 'grant',
            label: 'Request for Proposal',
            exists: Boolean(work.linkedGrant?.postId),
            postId: work.linkedGrant?.postId ?? null,
            title: work.linkedGrant?.title ?? work.linkedGrant?.shortTitle ?? null,
          },
          {
            stage: 'proposal',
            label: 'Proposal',
            exists: true,
            postId: work.id,
            title: work.title,
          },
          {
            stage: 'registered_report',
            label: 'Registered Report',
            exists: false,
            postId: null,
            title: null,
          },
        ]
      : undefined;

  // A cover page, as the RFP page is: the cover with the tabs across the page
  // under it, then the byline over each tab's content, with the funding card
  // in the sidebar from 1024px up and a Fund bar along the bottom below that.
  return (
    <WorkTabProvider>
      <FundPanelProvider>
        <PageLayout
          contentWidth="cover"
          rightSidebarBare
          topBanner={
            <WorkHeaderProposal
              work={work}
              metadata={metadata}
              preTitle={
                <RegisteredReportRouteTrackerLoader
                  currentStage="proposal"
                  currentPostId={work.id}
                  registeredReportId={work.registeredReportId}
                  trackerWithoutReport={trackerWithoutReport}
                />
              }
            />
          }
          pageTabs={
            <ProposalTabs work={work} metadata={metadata} updatesCount={authorPosts.length} />
          }
          rightSidebar={
            <ProposalSidebar
              work={work}
              metadata={metadata}
              updatesCount={authorPosts.length}
              // Newest first, so the first is the latest.
              latestUpdateDate={authorPosts[0]?.createdDate}
            />
          }
        >
          <JsonLd data={buildWorkStructuredData(work, `/proposal/${id}/${slug}`)} />
          <ProposalByline work={work} metadata={metadata} />
          {metadata.fundraising && (
            <RecommendedDafGrants fundraiseId={metadata.fundraising.id} isOnPhone />
          )}
          <Suspense>{children}</Suspense>
          {metadata.fundraising && (
            <ProposalActionBar
              work={work}
              fundraise={metadata.fundraising}
              linkedGrant={work.linkedGrant}
            />
          )}
        </PageLayout>
      </FundPanelProvider>
    </WorkTabProvider>
  );
}
