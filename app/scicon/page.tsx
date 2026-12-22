import { Suspense } from 'react';
import { SiteFooter } from '@/app/layouts/components/SiteFooter';
import { SciconLanding } from './components/SciconLanding';

/** The recorded talks from SciCon, ResearchHub's conference. */
export default function SciconPage() {
  return (
    <>
      {/* The talk in the player is read from ?talk=, which needs a boundary. */}
      <Suspense>
        <SciconLanding />
      </Suspense>
      <SiteFooter />
    </>
  );
}
