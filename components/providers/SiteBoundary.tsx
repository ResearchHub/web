'use client';

import type { ReactNode } from 'react';
import type { Session } from 'next-auth';
import dynamic from 'next/dynamic';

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
  return (
    <>
      <Providers session={session}>{children}</Providers>
      {extras}
    </>
  );
}
