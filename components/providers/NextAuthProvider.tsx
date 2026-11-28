'use client';

import { SessionProvider, useSession } from 'next-auth/react';
import { Session } from 'next-auth';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClient } from '@/services/client';

export default function NextAuthProvider({
  children,
  session,
}: {
  children: React.ReactNode;
  session: Session | null;
}) {
  useEffect(() => {
    if (session?.authToken) {
      ApiClient.setGlobalAuthToken(session.authToken);
    }
  }, [session?.authToken]);

  return (
    <SessionProvider session={session} refetchOnWindowFocus={false}>
      <RefreshOnSignIn />
      {children}
    </SessionProvider>
  );
}

function RefreshOnSignIn() {
  const { status } = useSession();
  const router = useRouter();
  const previousStatus = useRef(status);

  useEffect(() => {
    if (previousStatus.current === 'unauthenticated' && status === 'authenticated') {
      router.refresh();
    }
    previousStatus.current = status;
  }, [status, router]);

  return null;
}
