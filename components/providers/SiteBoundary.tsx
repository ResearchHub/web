'use client';

import type { ReactNode } from 'react';
import type { Session } from 'next-auth';
import dynamic from 'next/dynamic';
import { useSelectedLayoutSegment } from 'next/navigation';

const Providers = dynamic(() => import('./ClientProviders').then((mod) => mod.ClientProviders));

export default function SiteBoundary({
  children,
  session,
  extras,
}: {
  children: ReactNode;
  session: Session | null;
  extras: ReactNode;
}) {
  // An event QR opens a standalone experience. Don't start the account,
  // wallet, notification or session-replay clients around an anonymous note.
  const segment = useSelectedLayoutSegment();
  if (segment === 'future') return children;
  return (
    <>
      <Providers session={session}>{children}</Providers>
      {extras}
    </>
  );
}
