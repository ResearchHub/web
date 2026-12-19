'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useUser } from '@/contexts/UserContext';
import { useResearcherProfile } from '@/hooks/useResearcherProfile';

const ProfileContext = createContext<ReturnType<typeof useResearcherProfile> | null>(null);

/** One account load and one write in flight for the composer and all suggestion cards. */
export function ResearcherProfileProvider({
  children,
  enabled,
}: {
  readonly children: ReactNode;
  readonly enabled: boolean;
}) {
  const { user } = useUser();
  return (
    <AccountProvider key={user?.id} enabled={enabled && !!user}>
      {children}
    </AccountProvider>
  );
}

function AccountProvider({
  children,
  enabled,
}: {
  readonly children: ReactNode;
  readonly enabled: boolean;
}) {
  const profile = useResearcherProfile(enabled);
  return <ProfileContext.Provider value={profile}>{children}</ProfileContext.Provider>;
}

export function useSharedResearcherProfile() {
  const shared = useContext(ProfileContext);
  // A standalone chip can also appear outside the workspace.
  const local = useResearcherProfile(!shared);
  return shared ?? local;
}
