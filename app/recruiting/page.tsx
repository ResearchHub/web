import type { Metadata } from 'next';
import { RecruitingLanding } from '@/components/Recruiting/landing/RecruitingLanding';
import { buildOpenGraphMetadata } from '@/lib/metadata';

/**
 * LAUNCH SWITCH: whether search engines may index the landing page. Kept off
 * until Recruiting launches; set to true then. (The tool, start and
 * onboarding pages stay noindex regardless.)
 */
const RECRUITING_LANDING_INDEXABLE = false;

const TITLE = 'ResearchHub Recruiting';
const DESCRIPTION =
  'Describe a role in a chat and get one ranked list of researchers who fit it, each backed by their published papers.';

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({ title: TITLE, description: DESCRIPTION, url: '/recruiting' }),
  title: { absolute: TITLE },
  robots: RECRUITING_LANDING_INDEXABLE
    ? { index: true, follow: true }
    : { index: false, follow: false, nocache: true },
};

/** Public, bare (no `PageLayout`): the product's landing page. */
export default function RecruitingLandingPage() {
  return <RecruitingLanding />;
}
