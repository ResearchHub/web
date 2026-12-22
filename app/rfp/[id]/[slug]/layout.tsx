import { Suspense } from 'react';
import { JsonLd } from '@/components/JsonLd';
import { buildWorkStructuredData } from '@/lib/metadata-helpers';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostService } from '@/services/post.service';
import { MetadataService } from '@/services/metadata.service';
import { buildArticleMetadata } from '@/lib/metadata';
import { stripHtml } from '@/utils/stringUtils';
import { PageLayout } from '@/app/layouts/PageLayout';
import { ActivitySidebarServer, ActivitySidebarSkeleton } from '@/components/Activity';
import { GrantPageProvider } from '@/components/Funding/GrantPageContext';
import { FundPanelProvider } from '@/components/Funding/FundPanelContext';
import { WorkHeaderGrant } from '@/components/work/WorkHeader/index';
import { RegisteredReportRouteTrackerLoader } from '@/components/work/RegisteredReportRouteTrackerLoader';
import { SearchHistoryTracker } from '@/components/work/SearchHistoryTracker';
import { GrantSidebar } from '@/components/Funding/GrantSidebar';
import { GrantByline } from '@/components/Funding/GrantByline';
import { GrantTabs } from '@/components/Funding/GrantTabs';
import { GrantActionBar } from '@/components/Funding/GrantActionBar';
import { notFoundOrThrow } from '@/utils/navigation';

interface Props {
  params: Promise<{
    id: string;
    slug: string;
  }>;
  children: React.ReactNode;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const work = await PostService.get(id);
    const previewText = stripHtml(work.previewContent || '').substring(0, 155);
    const description = work.abstract || previewText || 'View this research grant on ResearchHub.';
    return buildArticleMetadata({
      title: work.title,
      description,
      url: `/rfp/${id}/${work.slug}`,
      image: work.image,
      publishedTime: work.publishedDate || work.createdDate,
      modifiedTime: work.updatedDate,
      expirationTime: work.grant?.endDate,
      authors: work.authors.map((a) => a.authorProfile.fullName),
    });
  } catch {
    return {};
  }
}

export default async function GrantSlugLayout({ params, children }: Props) {
  const { id, slug } = await params;

  if (!id.match(/^\d+$/)) {
    notFound();
  }

  let work;
  try {
    work = await PostService.get(id);
  } catch (error) {
    notFoundOrThrow(error);
  }

  const grant = work.grant;
  const grantId = grant?.id ?? undefined;
  const grantTitle = grant?.shortTitle || work.title;

  const metadata = await MetadataService.get(work.unifiedDocumentId?.toString() || '');

  // A cover page: the cover with the tabs across the page under it, then the
  // byline over each tab's content, with the pool card in the sidebar and an
  // Apply and Fund bar where the sidebar is hidden.
  return (
    <FundPanelProvider>
      <GrantPageProvider
        defaultTab="details"
        grant={grant}
        title={grantTitle}
        imageUrl={work.image}
      >
        <PageLayout
          contentWidth="cover"
          fundraiseGrantId={grantId ? Number(grantId) : undefined}
          topBanner={
            <WorkHeaderGrant
              work={work}
              metadata={metadata}
              preTitle={
                <RegisteredReportRouteTrackerLoader
                  currentStage="grant"
                  currentPostId={work.id}
                  registeredReportId={work.registeredReportId}
                />
              }
            />
          }
          pageTabs={<GrantTabs />}
          // The sidebar brings its own cards: the pool over the activity. A post
          // without a grant keeps the plain activity list.
          rightSidebarBare={Boolean(grant)}
          rightSidebar={
            grant ? (
              <GrantSidebar currentDocumentId={work.id} />
            ) : (
              <Suspense fallback={<ActivitySidebarSkeleton />}>
                <ActivitySidebarServer
                  grantId={grantId}
                  grantTitle={grantTitle}
                  currentDocumentId={work.id}
                />
              </Suspense>
            )
          }
        >
          <JsonLd data={buildWorkStructuredData(work, `/rfp/${id}/${slug}`)} />
          <GrantByline openedDate={grant?.startDate || work.publishedDate || work.createdDate} />
          {children}
          <GrantActionBar />
          <SearchHistoryTracker work={work} />
        </PageLayout>
      </GrantPageProvider>
    </FundPanelProvider>
  );
}
