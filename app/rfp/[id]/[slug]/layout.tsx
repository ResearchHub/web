import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostService } from '@/services/post.service';
import { MetadataService } from '@/services/metadata.service';
import { buildArticleMetadata } from '@/lib/metadata';
import { stripHtml } from '@/utils/stringUtils';
import { PageLayout } from '@/app/layouts/PageLayout';
import { GrantPageProvider } from '@/components/Funding/GrantPageContext';
import { FundPanelProvider } from '@/components/Funding/FundPanelContext';
import { WorkHeaderGrant } from '@/components/work/WorkHeader/index';
import { RegisteredReportRouteTrackerLoader } from '@/components/work/RegisteredReportRouteTrackerLoader';
import { SearchHistoryTracker } from '@/components/work/SearchHistoryTracker';
import { GrantByline } from '@/components/Funding/GrantByline';
import { GrantTabs } from '@/components/Funding/GrantTabs';
import { GrantActionBar } from '@/components/Funding/GrantActionBar';

interface Props {
  params: Promise<{
    id: string;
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
  const { id } = await params;

  if (!id.match(/^\d+$/)) {
    notFound();
  }

  let work;
  try {
    work = await PostService.get(id);
  } catch {
    notFound();
  }

  const grant = work.grant;
  const grantId = grant?.id ?? undefined;
  const grantTitle = grant?.shortTitle || work.title;

  const metadata = await MetadataService.get(work.unifiedDocumentId?.toString() || '');

  // Laid out as the proposal page is: the cover with the tabs across the
  // page under it, then the byline over each tab's content, and an Apply and
  // Fund bar along the bottom.
  return (
    <FundPanelProvider>
      <GrantPageProvider
        defaultTab="details"
        grant={grant}
        title={grantTitle}
        imageUrl={work.image}
      >
        <PageLayout
          contentWidth="narrow"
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
        >
          <GrantByline openedDate={grant?.startDate || work.publishedDate || work.createdDate} />
          {children}
          <GrantActionBar />
          <SearchHistoryTracker work={work} />
        </PageLayout>
      </GrantPageProvider>
    </FundPanelProvider>
  );
}
