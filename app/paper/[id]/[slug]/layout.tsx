import { Suspense } from 'react';
import { JsonLd } from '@/components/JsonLd';
import { buildWorkStructuredData } from '@/lib/metadata-helpers';
import { MetadataService } from '@/services/metadata.service';
import { PageLayout } from '@/app/layouts/PageLayout';
import { WorkHeader, WorkTabProvider } from '@/components/work/WorkHeader/index';
import { WorkInsights } from '@/components/work/WorkInsights';
import { WorkInsightsDrawer } from '@/components/work/WorkInsightsDrawer';
import { hasWorkInsights } from '@/components/work/lib/workInsights';
import { getPaper } from '@/app/paper/getPaper';

interface Props {
  params: Promise<{
    id: string;
    slug: string;
  }>;
  children: React.ReactNode;
}

export default async function PaperSlugLayout({ params, children }: Props) {
  const { id, slug } = await params;
  const work = await getPaper(id);
  const metadata = await MetadataService.get(work.unifiedDocumentId?.toString() || '');

  const showInsights = hasWorkInsights(work);

  return (
    <WorkTabProvider>
      {/* The details in the sidebar from 1024px up, in a sheet from the
          header's Insights button below that. */}
      <PageLayout
        contentWidth="narrow"
        topBanner={
          <WorkHeader
            work={work}
            metadata={metadata}
            hideInsightsButton={!showInsights}
            insightsInSidebar
          />
        }
        rightSidebar={showInsights ? <WorkInsights work={work} metadata={metadata} /> : undefined}
      >
        <JsonLd data={buildWorkStructuredData(work, `/paper/${id}/${slug}`)} />
        <Suspense>{children}</Suspense>
        {showInsights && (
          <WorkInsightsDrawer>
            <WorkInsights work={work} metadata={metadata} />
          </WorkInsightsDrawer>
        )}
      </PageLayout>
    </WorkTabProvider>
  );
}
