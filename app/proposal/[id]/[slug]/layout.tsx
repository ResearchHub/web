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
import { ProposalUpdates } from '@/components/work/ProposalUpdates/ProposalUpdates';
import { ProposalActionBar } from '@/components/work/ProposalActionBar';
import { ProposalCategory } from '@/components/work/ProposalCategory';
import { ProposalOutline } from '@/components/work/ProposalOutline';
import { ProposalSidebar } from '@/components/work/ProposalSidebar';
import { ProposalDiscussion } from '@/components/work/ProposalActivity/ProposalDiscussion';
import { hasInsightsTab } from '@/components/work/lib/insightsTab';
import { getProposalMetadata, getProposalOrNotFound } from '@/components/work/proposalRouteServer';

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

  // A document page: the title, byline and tabs at the top of the reading
  // column, the document with its contents beside it, and from 1024px up the
  // dock at the right edge: the funding card over everything that happened on
  // the proposal. Below that, Activity and Fund along the bottom.
  return (
    <WorkTabProvider hasInsights={hasInsightsTab(work.aiPeerReview)}>
      <FundPanelProvider>
        <ProposalDiscussion work={work}>
          <PageLayout
            contentWidth="document"
            // From tablet up, the hero across the page, over the column and
            // the funding card.
            topBanner={<WorkHeaderProposal work={work} metadata={metadata} placement="banner" />}
            rightSidebarBare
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
            <WorkHeaderProposal work={work} metadata={metadata} />
            <ProposalByline work={work} metadata={metadata} />
            <ProposalCategory work={work} />
            {metadata.fundraising && (
              <RecommendedDafGrants fundraiseId={metadata.fundraising.id} isOnPhone />
            )}
            <ProposalTabs work={work} metadata={metadata} updatesCount={authorPosts.length} />
            {/* The newest updates over the proposal, from the fetch above. */}
            <ProposalUpdates work={work} fundraise={metadata.fundraising} updates={authorPosts} />
            <Suspense>{children}</Suspense>
            {/* The contents, in the margin left of the text. */}
            <ProposalOutline />
            <ProposalActionBar
              work={work}
              metadata={metadata}
              fundraise={metadata.fundraising ?? null}
              linkedGrant={work.linkedGrant}
            />
          </PageLayout>
        </ProposalDiscussion>
      </FundPanelProvider>
    </WorkTabProvider>
  );
}
