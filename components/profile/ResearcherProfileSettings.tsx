'use client';

import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { ConnectResearcherProfileModal } from './ProfileEditModal';
import { Button } from '@/components/ui/Button';
import { useUser } from '@/contexts/UserContext';
import { useResearcherProfile } from '@/hooks/useResearcherProfile';

/** The same profile connections that are available from the chat composer. */
export function ResearcherProfileSettings() {
  const { user } = useUser();
  return user ? <AccountProfile key={user.id} /> : null;
}

function AccountProfile() {
  const profile = useResearcherProfile();
  const [open, setOpen] = useState(false);
  const { user } = useUser();
  const linked = [
    user?.authorProfile?.googleScholar && 'Google Scholar',
    user?.authorProfile?.isOrcidConnected && 'ORCID',
    profile.authors?.length ? 'OpenAlex' : null,
  ].filter(Boolean);

  return (
    <section aria-label="Researcher profile" className="rounded-lg border border-gray-200 bg-white">
      <header className="rounded-t-lg border-b border-gray-200 bg-gray-50 px-6 py-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <BookOpen className="h-5 w-5" aria-hidden />
          Researcher profile
        </h2>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="min-w-0 flex-1 basis-48">
          <p className="text-sm text-gray-600">
            {linked.length
              ? `Connected to ${linked.join(', ')}`
              : 'Connect Google Scholar, ORCID and OpenAlex to personalize your research assistant.'}
          </p>
        </div>
        <Button type="button" variant="outlined" onClick={() => setOpen(true)}>
          {linked.length ? 'Manage profiles' : 'Connect profiles'}
        </Button>
      </div>
      {open && <ConnectResearcherProfileModal profile={profile} onClose={() => setOpen(false)} />}
    </section>
  );
}
