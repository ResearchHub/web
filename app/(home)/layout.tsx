import { ReactNode } from 'react';
import { PageLayout } from '@/app/layouts/PageLayout';
import { ActivityPageHeader } from '@/components/Activity/ActivityPageHeader';
import { ActivityFeedProvider } from '@/contexts/ActivityFeedContext';

/**
 * /activity, where the homepage's See all activity leads: the feed under its name,
 * in a column about as wide as a photo feed's (700px) inside the narrow page.
 */
export default function HomeLayout({ children }: { children: ReactNode }) {
  return (
    <PageLayout contentWidth="narrow">
      <ActivityFeedProvider>
        <div className="mx-auto w-full max-w-[700px]">
          <ActivityPageHeader />
          {children}
        </div>
      </ActivityFeedProvider>
    </PageLayout>
  );
}
