'use client';

import { Plug } from 'lucide-react';
import toast from 'react-hot-toast';
import { Chip, ProfileChip, RfpChip } from '@/components/AIMode/start/StartContextChips';
import { useUser } from '@/contexts/UserContext';
import type { SelectedGrantDetails } from '@/types/grant';

/**
 * The workspace's context chips, on the Get funding prompt. A member gets
 * the workspace's own: their researcher profile (it opens the profile modal)
 * and the RFP the proposal answers. A visitor sees only the "Connect ORCID"
 * chip; clicking it says to log in first.
 */
export function HomeContextChips({
  grant,
  onSelectGrant,
}: {
  readonly grant: SelectedGrantDetails | null;
  readonly onSelectGrant: (grant: SelectedGrantDetails | null) => void;
}) {
  const { user, isLoading } = useUser();
  if (isLoading) return null;
  if (user) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <ProfileChip />
        <RfpChip selectedGrant={grant} onSelectGrant={onSelectGrant} />
      </div>
    );
  }

  return (
    <Chip
      leading={<Plug className="h-3 w-3 shrink-0 text-gray-500" aria-hidden="true" />}
      label="Connect ORCID"
      title="Connect your ORCID"
      onClick={() => toast('Login first', { id: 'home-orcid-login' })}
    />
  );
}
