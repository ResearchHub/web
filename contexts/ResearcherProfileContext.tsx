'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useUser } from '@/contexts/UserContext';
import { useResearcherProfile } from '@/hooks/useResearcherProfile';

const ProfileContext = createContext<ReturnType<typeof useResearcherProfile> | null>(null);

/**
 * One account load and one write in flight for the composer and all suggestion
 * cards. Not keyed by the account: the user loads after the page does, and the
 * chat under this would be rebuilt then, moving the cursor of whoever is
 * already typing back to the start of the box.
 */
export function ResearcherProfileProvider({
  children,
  enabled,
}: {
  readonly children: ReactNode;
  readonly enabled: boolean;
}) {
  const { user } = useUser();
  const profile = useResearcherProfile(enabled && !!user, user?.id);
  return <ProfileContext.Provider value={profile}>{children}</ProfileContext.Provider>;
}

export function useSharedResearcherProfile() {
  const shared = useContext(ProfileContext);
  // A standalone chip can also appear outside the workspace.
  const local = useResearcherProfile(!shared);
  return shared ?? local;
}
