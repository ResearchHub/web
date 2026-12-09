import { ReactNode } from 'react';
import { PageLayout } from '@/app/layouts/PageLayout';
import { ActivityPageHeader } from '@/components/Activity/ActivityPageHeader';
import { ActivityFeedProvider } from '@/contexts/ActivityFeedContext';

/** /activity, where the homepage's See all activity leads: the feed under its name. */
export default function HomeLayout({ children }: { children: ReactNode }) {
  return (
    <PageLayout contentWidth="narrow">
      <ActivityFeedProvider>
        <ActivityPageHeader />
        {children}
      </ActivityFeedProvider>
    </PageLayout>
  );
}
