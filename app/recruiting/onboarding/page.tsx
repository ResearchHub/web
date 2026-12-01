import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RecruitingOnboarding } from '@/components/Recruiting/RecruitingOnboarding';
import { RecruitingOnboardingSkeleton } from '@/components/Recruiting/RecruitingStates';
import { PRODUCT_NAME } from '@/components/Recruiting/productName';

export const metadata: Metadata = {
  title: { absolute: `Set up ${PRODUCT_NAME}` },
  robots: { index: false, follow: false, nocache: true },
};

/** Signed in only (see `proxy.ts`): the one-screen onboarding before the tool opens. */
export default function RecruitingOnboardingPage() {
  return (
    // The screen reads `?next=`, which needs a Suspense boundary to prerender.
    <Suspense fallback={<RecruitingOnboardingSkeleton />}>
      <RecruitingOnboarding />
    </Suspense>
  );
}
