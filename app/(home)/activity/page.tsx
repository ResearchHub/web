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
 * The activity feed members get at `/`, at an address anyone can open:
 * visitors get the landing page at `/`, and its "See all activity" leads here.
 */
export default function ActivityFeedPage() {
  return (
    <>
      <ActivityPageContent />
      <JoinResearchHubBanner />
    </>
  );
}
