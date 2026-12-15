'use client';

import { useState, type ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGoogleScholar, faOrcid } from '@fortawesome/free-brands-svg-icons';
import { Check, Plug, Plus, Target, X, type LucideIcon } from 'lucide-react';
import { AssistantProfileModal } from '@/components/modals/AssistantProfileModal';
import { useAssistantProfile } from '@/hooks/useAssistantProfile';
import { SelectFundingOpportunityModal } from '@/components/modals/SelectFundingOpportunityModal';
import { ProfileEditModal } from '@/components/profile/ProfileEditModal';
import { useUser } from '@/contexts/UserContext';
import type { SelectedGrantDetails } from '@/types/grant';
import { formatCompactAmount } from '@/utils/currency';
import { cn } from '@/utils/styles';

interface StartContextChipsProps {
  /** The RFP the user means to apply to, chosen before the draft exists. */
  readonly selectedGrant: SelectedGrantDetails | null;
  readonly showGrant?: boolean;
  readonly onSelectGrant: (grant: SelectedGrantDetails | null) => void;
}

/**
 * The two things that make the assistant's draft a researcher's own, seated
 * in the composer's toolbar like attachments: their profile and the RFP they
 * are answering. Each starts as a dashed "add" chip and fills in once set.
 */
export function StartContextChips({
  selectedGrant,
  onSelectGrant,
  showGrant = true,
}: StartContextChipsProps) {
  const { user } = useUser();
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {user && <ProfileChip key={user.id} />}
      {showGrant && <RfpChip selectedGrant={selectedGrant} onSelectGrant={onSelectGrant} />}
    </div>
  );
}

/** The services a profile can be connected to, in the order the chip names them. */
export const PROFILE_SOURCES = [
  { key: 'scholar', label: 'Scholar', icon: faGoogleScholar, colorClass: 'text-[#4285F4]' },
  { key: 'orcid', label: 'ORCID', icon: faOrcid, colorClass: 'text-orcid-500' },
] as const;

/** Opens the profile modal to connect Scholar and ORCID; filled once either is. Also on the homepage's Get funding prompt. */
export function ProfileChip() {
  const { user } = useUser();
  const [modal, setModal] = useState<'profile' | 'links' | null>(null);
  const assistant = useAssistantProfile();
  const profile = user?.authorProfile;
  const authorId = profile?.id;
  const connected = PROFILE_SOURCES.filter(({ key }) =>
    key === 'scholar' ? Boolean(profile?.googleScholar) : Boolean(profile?.isOrcidConnected)
  );

  return (
    <>
      <Chip
        set={Boolean(assistant.author) || connected.length > 0}
        leading={
          assistant.author ? (
            <Check className="h-3 w-3 shrink-0" aria-hidden />
          ) : connected.length > 0 ? (
            <SourceLogos sources={connected} />
          ) : (
            <Plug className="h-3 w-3 shrink-0 text-gray-500" aria-hidden="true" />
          )
        }
        label={assistant.author ? 'OpenAlex' : 'Researcher profile'}
        title={
          assistant.author
            ? 'OpenAlex · ' + assistant.author.name
            : connected.length
              ? 'Connected to ' +
                connected.map(({ label }) => label).join(', ') +
                ' · Manage researcher profile'
              : 'Connect your researcher profile'
        }
        onClick={() => setModal('profile')}
      />
      {modal === 'profile' && (
        <AssistantProfileModal
          profile={assistant}
          name={[profile?.firstName || user?.firstName, profile?.lastName || user?.lastName]
            .filter(Boolean)
            .join(' ')}
          university={profile?.universityName}
          orcidConnected={profile?.isOrcidConnected}
          onClose={() => setModal(null)}
          onEditLinks={authorId != null ? () => setModal('links') : undefined}
        />
      )}
      {authorId != null && (
        <ProfileEditModal
          isOpen={modal === 'links'}
          onClose={() => setModal(null)}
          authorId={authorId}
          fields={['social_links']}
          socialLinks={['orcid_id', 'google_scholar']}
          title="Connect your researcher profile"
          description="Connecting your profile will provide the AI model with more context about your expertise."
          showSectionTitles={false}
          maxWidth="max-w-lg"
        />
      )}
    </>
  );
}

/** The connected services' logos, overlapped like an avatar stack when there are two. */
export function SourceLogos({
  sources,
}: {
  readonly sources: readonly (typeof PROFILE_SOURCES)[number][];
}) {
  return (
    <span className="flex shrink-0 items-center" aria-hidden="true">
      {sources.map((source, index) => (
        <span
          key={source.key}
          className={cn(
            'flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white ring-1 ring-emerald-100',
            index > 0 && '-ml-1'
          )}
          style={{ zIndex: sources.length - index }}
        >
          <FontAwesomeIcon icon={source.icon} className={cn('h-3 w-3', source.colorClass)} />
        </span>
      ))}
    </span>
  );
}

/** Picks the open RFP a new proposal answers. Also on the homepage's Get funding prompt. */
export function RfpChip({ selectedGrant, onSelectGrant }: StartContextChipsProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {selectedGrant ? (
        <Chip
          icon={Target}
          set
          label={`${selectedGrant.shortTitle} · ${selectedGrant.organization} · ${formatCompactAmount(selectedGrant.fundingAmount)}`}
          title="Change the RFP"
          onClick={() => setOpen(true)}
          onRemove={() => onSelectGrant(null)}
          removeLabel="Remove RFP"
          testId="workspace-applying-to"
        />
      ) : (
        <Chip
          icon={Plus}
          label="Apply to RFP"
          title="Pick an open RFP to apply to"
          onClick={() => setOpen(true)}
        />
      )}
      <SelectFundingOpportunityModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onSelect={onSelectGrant}
      />
    </>
  );
}

export function Chip({
  icon: Icon,
  leading,
  label,
  title,
  set = false,
  onClick,
  onRemove,
  removeLabel,
  disabled = false,
  testId,
}: {
  /** A lucide glyph before the label, coloured with the chip. */
  readonly icon?: LucideIcon;
  /** Anything else before the label, drawn as given — the connected services' logos. */
  readonly leading?: ReactNode;
  readonly label: ReactNode;
  readonly title: string;
  /** Filled in, in the receiving money's colour, rather than an outlined "add". */
  readonly set?: boolean;
  readonly onClick: () => void;
  readonly onRemove?: () => void;
  readonly removeLabel?: string;
  readonly disabled?: boolean;
  readonly testId?: string;
}) {
  return (
    <span
      data-testid={testId}
      className={cn(
        // A long RFP title truncates rather than pushing the send button off the row.
        'inline-flex h-7 min-w-0 max-w-[min(100%,300px)] items-center rounded-full border text-xs font-medium transition-colors',
        set
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-dashed border-gray-300 bg-white text-gray-600 hover:border-gray-400 hover:bg-gray-50',
        disabled && 'opacity-60'
      )}
    >
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        title={title}
        className={cn(
          'flex h-full min-w-0 items-center gap-1 rounded-full pl-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 disabled:cursor-not-allowed',
          onRemove ? 'pr-0.5' : 'pr-2.5'
        )}
      >
        {leading}
        {Icon && (
          <Icon
            className={cn('h-3 w-3 shrink-0', set ? 'text-emerald-700' : 'text-gray-500')}
            aria-hidden="true"
          />
        )}
        <span className="truncate">{label}</span>
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel}
          className="mr-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-emerald-700 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
