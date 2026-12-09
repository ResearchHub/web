import { Metadata } from 'next';
import { buildOpenGraphMetadata } from '@/lib/metadata';
import { ActivityPageContent } from '@/components/Activity';
import { JoinResearchHubBanner } from '@/components/banners/JoinResearchHubBanner';

export const metadata: Metadata = buildOpenGraphMetadata({
  title: 'Activity',
  description:
    'The latest peer reviews, proposals, funding and discussion across ResearchHub, as it happens.',
  url: '/activity',
});

/**
 * The activity feed, at an address anyone can open. `/` is the homepage (the
 * landing page for visitors, the members' homepage for members), and its
 * "See all activity" leads here.
 */
export default function ActivityFeedPage() {
  return (
    <>
      <ActivityPageContent />
      <JoinResearchHubBanner />
    </>
  );
}
