import type { Metadata } from 'next';
import { RecruitingLanding } from '@/components/Recruiting/landing/RecruitingLanding';
import { PRODUCT_NAME } from '@/components/Recruiting/productName';
import { buildOpenGraphMetadata } from '@/lib/metadata';

/**
 * LAUNCH SWITCH: whether search engines may index the landing page. Kept off
 * until Scientist Finder launches; set to true then. (The tool, start and
 * onboarding pages stay noindex regardless.)
 */
const RECRUITING_LANDING_INDEXABLE = false;

const DESCRIPTION =
  'Find scientists by the methods they’ve published. Describe a role in plain words and get a ranked list, with the papers behind each person.';

export const metadata: Metadata = {
  ...buildOpenGraphMetadata({ title: PRODUCT_NAME, description: DESCRIPTION, url: '/recruiting' }),
  title: { absolute: PRODUCT_NAME },
  robots: RECRUITING_LANDING_INDEXABLE
    ? { index: true, follow: true }
    : { index: false, follow: false, nocache: true },
};

/** Public, bare (no `PageLayout`): the product's landing page. */
export default function RecruitingLandingPage() {
  return <RecruitingLanding />;
}
