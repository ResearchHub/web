import { PageLayout } from '@/app/layouts/PageLayout';
import { PageHeader } from '@/components/ui/PageHeader';
import { NotificationSkeletonList } from '@/components/skeletons/NotificationSkeleton';

export default function NotificationsLoading() {
  return (
    <PageLayout contentWidth="narrow">
      <PageHeader title="Notifications" className="mb-6" />
      <NotificationSkeletonList />
    </PageLayout>
  );
}
