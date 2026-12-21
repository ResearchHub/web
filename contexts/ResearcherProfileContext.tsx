'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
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
  const accountKey = useAccountKey(user?.id);
  return (
    <AccountProvider key={accountKey} enabled={enabled && !!user}>
      {children}
    </AccountProvider>
  );
}

/**
 * Changes when an account signs out or another takes its place: all under it
 * starts over, and a write still on its way ends with it. Not when the first
 * account loads, which is after the page does: the chat would be rebuilt then,
 * moving the cursor of whoever is already typing to the start of the box.
 */
function useAccountKey(accountId?: number): number {
  const [account, setAccount] = useState({ id: accountId, key: 0 });
  if (account.id === accountId) return account.key;
  const next = { id: accountId, key: account.id == null ? account.key : account.key + 1 };
  setAccount(next);
  return next.key;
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
