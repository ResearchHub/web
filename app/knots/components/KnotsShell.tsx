'use client';

import type { ReactNode } from 'react';
import { PendingRfpActions } from '@/components/RfpLanding/LiveRfpActions';

/**
 * A full-screen page of its own, without the app's sidebar or top bar, as
 * /consciousness and /audit are. Until the RFP is loaded its button only
 * says that the call opens soon; the page then wires it to the live RFP
 * (`LiveRfpActions`).
 */
export function KnotsShell({
  children,
  fontClassName,
}: {
  children: ReactNode;
  fontClassName: string;
}) {
  return (
    <main className={`knots relative min-h-screen min-w-0 ${fontClassName}`}>
      <PendingRfpActions toastId="knots-action" applySoon="Letters open soon.">
        {children}
      </PendingRfpActions>
    </main>
  );
}
