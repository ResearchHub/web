'use client';

import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { ResearcherProfileModal } from '@/components/modals/ResearcherProfileModal';
import { Button } from '@/components/ui/Button';
import { useUser } from '@/contexts/UserContext';
import { useResearcherProfile } from '@/hooks/useResearcherProfile';

/** Private account setting, saved independently of the public author form. */
export function ResearcherProfileSettings() {
  const { user } = useUser();
  return user ? <AccountProfile key={user.id} /> : null;
}

function AccountProfile() {
  const profile = useResearcherProfile();
  const [open, setOpen] = useState(false);
  const { authors, failed } = profile;
  const primary = authors?.[0];
  const extra = (authors?.length ?? 1) - 1;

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
          <h3 className="font-semibold text-gray-900">OpenAlex</h3>
          {failed ? (
            <p role="alert" className="text-sm text-red-600">
              Couldn’t load your OpenAlex profile.
            </p>
          ) : authors === undefined ? (
            <p role="status" className="text-sm text-gray-500">
              Loading profile…
            </p>
          ) : (
            <p className="break-words text-sm text-gray-600">
              {primary
                ? [
                    primary.name,
                    primary.institutions[0],
                    primary.id,
                    extra > 0 && `${extra} more record${extra > 1 ? 's' : ''}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : 'Choose the author records that list your publications.'}
            </p>
          )}
          <p className="mt-1 text-xs text-gray-500">
            Private account setting · Changes save separately from your public profile.
          </p>
        </div>
        <Button
          type="button"
          variant="outlined"
          disabled={!failed && authors === undefined}
          onClick={failed ? profile.retry : () => setOpen(true)}
        >
          {failed ? 'Retry' : primary ? 'Manage OpenAlex' : 'Connect OpenAlex'}
        </Button>
      </div>
      {open && <ResearcherProfileModal profile={profile} onClose={() => setOpen(false)} />}
    </section>
  );
}
