'use client';

import { useState, type ReactNode } from 'react';
import { Check, Plug, Plus, Target } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  ConnectResearcherProfileModal,
  SourceLogos,
  connectedSources,
} from '@/components/AIMode/start/StartContextChips';
import { SelectFundingOpportunityModal } from '@/components/modals/SelectFundingOpportunityModal';
import { BaseMenu, BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { useUser } from '@/contexts/UserContext';
import { useResearcherProfile } from '@/hooks/useResearcherProfile';
import type { SelectedGrantDetails } from '@/types/grant';

/**
 * The round + at the start of the Get funding prompt. It opens a menu of what
 * can go into the draft with the sentence: the researcher profile (OpenAlex,
 * ORCID, Google Scholar) and the RFP the proposal answers. A visitor sees the
 * same menu, and picking from it says to log in first. The picked RFP itself
 * is shown by the prompt, as a chip.
 */
export function HomeAddMenu({
  grant,
  onSelectGrant,
}: {
  readonly grant: SelectedGrantDetails | null;
  readonly onSelectGrant: (grant: SelectedGrantDetails | null) => void;
}) {
  const { user, isLoading } = useUser();
  // Only a member has OpenAlex records to load, and only the menu shows them.
  const [opened, setOpened] = useState(false);
  const researcher = useResearcherProfile(opened && !!user);
  const connected = user ? connectedSources(user.authorProfile, researcher.authors) : [];
  const names = connected.map(({ label }) => label).join(', ');
  const [modal, setModal] = useState<'profile' | 'rfp' | null>(null);
  const close = () => setModal(null);
  const open = (next: 'profile' | 'rfp') => {
    if (isLoading) return;
    if (!user) toast('Login first', { id: 'home-add-login' });
    else setModal(next);
  };

  return (
    <>
      <BaseMenu
        align="start"
        className="w-72 p-1.5"
        onOpenChange={() => setOpened(true)}
        trigger={
          <button
            type="button"
            aria-label="Add your profile or an RFP"
            title="Add your profile or an RFP"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 transition-colors hover:border-gray-400 hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 data-[state=open]:border-gray-400 data-[state=open]:bg-gray-50 data-[state=open]:text-gray-900"
          >
            <Plus className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          </button>
        }
      >
        <MenuRow
          icon={
            connected.length > 0 ? (
              <SourceLogos sources={connected} />
            ) : (
              <Plug className="h-4 w-4 text-gray-500" aria-hidden="true" />
            )
          }
          label="Researcher profile"
          detail={names ? `${names} connected` : 'Connect OpenAlex, ORCID or Scholar'}
          done={connected.length > 0}
          onSelect={() => open('profile')}
        />
        <MenuRow
          icon={<Target className="h-4 w-4 text-gray-500" aria-hidden="true" />}
          label={grant ? 'Change the RFP' : 'Apply to an RFP'}
          detail={grant ? grant.shortTitle : 'Answer an open call for proposals'}
          done={Boolean(grant)}
          onSelect={() => open('rfp')}
        />
      </BaseMenu>
      {user && modal === 'profile' && (
        <ConnectResearcherProfileModal profile={researcher} onClose={close} />
      )}
      <SelectFundingOpportunityModal
        isOpen={modal === 'rfp'}
        onClose={close}
        onSelect={onSelectGrant}
      />
    </>
  );
}

/** A row of the + menu: an icon, what it adds, and a grey line on what is set. */
function MenuRow({
  icon,
  label,
  detail,
  done,
  onSelect,
}: {
  readonly icon: ReactNode;
  readonly label: string;
  readonly detail: string;
  readonly done: boolean;
  readonly onSelect: () => void;
}) {
  return (
    <BaseMenuItem onSelect={onSelect} className="cursor-pointer gap-3 rounded-md px-2.5 py-2">
      <span className="flex h-5 min-w-5 shrink-0 items-center justify-center">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-gray-900">{label}</span>
        <span className="block truncate text-xs text-gray-500">{detail}</span>
      </span>
      {done && <Check className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />}
    </BaseMenuItem>
  );
}
