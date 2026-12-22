import { Suspense } from 'react';
import { JsonLd } from '@/components/JsonLd';
import { buildWorkStructuredData } from '@/lib/metadata-helpers';
import { notFound } from 'next/navigation';
import { PostService } from '@/services/post.service';
import { MetadataService } from '@/services/metadata.service';
import { PageLayout } from '@/app/layouts/PageLayout';
import { WorkHeader, WorkTabProvider } from '@/components/work/WorkHeader/index';
import { WorkInsights } from '@/components/work/WorkInsights';
import { WorkInsightsDrawer } from '@/components/work/WorkInsightsDrawer';
import { hasWorkInsights } from '@/components/work/lib/workInsights';
import { notFoundOrThrow } from '@/utils/navigation';

interface Props {
  params: Promise<{
    id: string;
    slug: string;
  }>;
  children: React.ReactNode;
}

export default async function QuestionSlugLayout({ params, children }: Props) {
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

  const metadata = await MetadataService.get(work.unifiedDocumentId?.toString() || '');

  const showInsights = hasWorkInsights(work);

  return (
    <WorkTabProvider>
      <PageLayout
        contentWidth="narrow"
        topBanner={
          <WorkHeader work={work} metadata={metadata} hideInsightsButton={!showInsights} />
        }
      >
        <JsonLd data={buildWorkStructuredData(work, `/question/${id}/${slug}`)} />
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
