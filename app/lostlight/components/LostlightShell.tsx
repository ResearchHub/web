'use client';

import type { ReactNode } from 'react';
import { PendingRfpActions } from '@/components/RfpLanding/LiveRfpActions';
import { KitDefs } from '../art/kit';
import { APPLY_SOON } from '../data/content';

/**
 * A full-screen page of its own, without the app's sidebar or top bar, as
 * the other RFP landing pages are. Until the RFP is loaded its buttons only
 * say that the call opens soon; the page then wires them to the live RFP
 * (`LiveRfpActions`). It mounts the glows every picture on the page shares.
 */
export function LostlightShell({
  children,
  fontClassName,
}: {
  children: ReactNode;
  fontClassName: string;
}) {
  return (
    <main className={`lostlight relative min-h-screen min-w-0 ${fontClassName}`}>
      <KitDefs />
      <PendingRfpActions toastId="lostlight-action" applySoon={APPLY_SOON}>
        {children}
      </PendingRfpActions>
    </main>
  );
}
