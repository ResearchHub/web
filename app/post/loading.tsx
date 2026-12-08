import { PageLayout } from '@/app/layouts/PageLayout';
import { WorkSkeleton, WorkHeaderSkeleton } from '@/components/work/WorkSkeleton';

export default function PostLoading() {
  return (
    <PageLayout contentWidth="narrow" topBanner={<WorkHeaderSkeleton tabCount={4} />}>
      <WorkSkeleton showPdf={false} />
    </PageLayout>
  );
}
