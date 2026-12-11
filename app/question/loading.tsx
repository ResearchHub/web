import { PageLayout } from '@/app/layouts/PageLayout';
import { WorkSkeleton, WorkHeaderSkeleton } from '@/components/work/WorkSkeleton';

export default function QuestionLoading() {
  return (
    <PageLayout contentWidth="narrow" topBanner={<WorkHeaderSkeleton tabCount={3} />}>
      <WorkSkeleton showPdf={false} />
    </PageLayout>
  );
}
