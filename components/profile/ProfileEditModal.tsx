'use client';

import { useId, useState } from 'react';
import { toast } from 'react-hot-toast';
import Image from 'next/image';
import { OpenAlexPickerModal } from '@/components/modals/OpenAlexPickerModal';
import { useResearcherProfile } from '@/hooks/useResearcherProfile';
import type { OpenAlexAuthor } from '@/types/researcherProfile';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import {
  ProfileInformationForm,
  type SocialLinkKey,
} from '@/components/profile/About/ProfileInformationForm';
import {
  ALL_PROFILE_FIELDS,
  type FormField,
  type ProfileInformationFormValues,
} from '@/components/profile/About/ProfileInformationForm/schema';
import { useUpdateAuthorProfileData } from '@/hooks/useAuthor';
import { useUser } from '@/contexts/UserContext';

interface ProfileEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  authorId: number | undefined;
  researcher?: ReturnType<typeof useResearcherProfile>;
  /** Reload whatever the host shows of the profile; the signed-in user is refreshed regardless. */
  refetchAuthorInfo?: () => Promise<void>;
  /** A subset of the profile to edit; the whole profile by default. */
  fields?: FormField[];
  socialLinks?: readonly SocialLinkKey[];
  title?: string;
  description?: string;
  /** Section headings inside the form; off when the modal's title and description cover it. */
  showSectionTitles?: boolean;
  maxWidth?: string;
}

/** Edits the signed-in user's author profile, or the part of it the host names. */
export function ProfileEditModal({ isOpen, ...props }: ProfileEditModalProps) {
  // A dismissed form must not carry unsaved changes into the next session.
  return isOpen ? <ProfileEditor {...props} /> : null;
}

function ProfileEditor({
  researcher,
  onClose,
  authorId,
  refetchAuthorInfo,
  fields = ALL_PROFILE_FIELDS,
  socialLinks,
  title = 'Edit Profile',
  description,
  showSectionTitles = true,
  maxWidth = 'max-w-5xl',
}: Omit<ProfileEditModalProps, 'isOpen'>) {
  const formId = useId();
  const { user, refreshUser } = useUser();
  const [{ isLoading }, updateAuthorProfileData] = useUpdateAuthorProfileData();
  const wholeProfile = fields === ALL_PROFILE_FIELDS;

  const ownProfile = !!user && user.authorProfile?.id === authorId;
  const local = useResearcherProfile(!researcher && ownProfile && fields.includes('social_links'));
  const profile = researcher ?? local;
  const [picking, setPicking] = useState(false);
  const [draft, setDraft] = useState<{ base: OpenAlexAuthor[]; records: OpenAlexAuthor[] }>();
  // A conflict reloads the server selection. Never retry an old draft against that new list.
  const pending = draft && draft.base === profile.authors ? draft.records : undefined;
  const records = pending ?? profile.authors;
  const saving = isLoading || profile.saving;

  const handleSubmit = async (data: ProfileInformationFormValues, publicChanged: boolean) => {
    if (saving) return;
    const openAlexChanged =
      pending &&
      (pending.length !== profile.authors?.length ||
        pending.some((record, i) => record.id !== profile.authors?.[i]?.id));
    if (openAlexChanged && !(await profile.save(pending.map((record) => record.id)))) return;

    // Scholar is the only public field edited in the compact form. ORCID
    // connects through its own OAuth flow.
    const saveAuthor = wholeProfile
      ? publicChanged
      : (data.google_scholar ?? '') !== (user?.authorProfile?.googleScholar ?? '');
    if (!saveAuthor) {
      onClose();
      return;
    }
    if (!authorId) {
      toast.error('User information not available. Cannot save profile.');
      return;
    }
    try {
      await updateAuthorProfileData(
        authorId,
        wholeProfile ? data : { google_scholar: data.google_scholar }
      );
      await refetchAuthorInfo?.();
      toast.success('Profile updated successfully');
      onClose();
      await refreshUser();
    } catch {
      toast.error(
        openAlexChanged
          ? 'OpenAlex was saved, but the public profile update failed.'
          : 'Failed to save profile.'
      );
    }
  };

  return (
    <BaseModal
      isOpen
      onClose={() => {
        if (!saving) onClose();
      }}
      title={title}
      maxWidth={maxWidth}
      footer={
        <Button type="submit" form={formId} disabled={saving} className="w-full">
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      }
    >
      {description && <p className="mb-4 text-sm text-gray-600">{description}</p>}
      <ProfileInformationForm
        onSubmit={handleSubmit}
        formId={formId}
        fields={fields}
        socialLinks={socialLinks}
        openAlexRow={
          ownProfile && (
            <OpenAlexRow
              records={records}
              failed={profile.failed}
              disabled={saving}
              onEdit={() => setPicking(true)}
              onRetry={profile.retry}
            />
          )
        }
        showAvatar={wholeProfile}
        useAccordion={wholeProfile}
        showSectionTitles={showSectionTitles}
      />
      {picking && records && (
        <OpenAlexPickerModal
          selection={records}
          onClose={() => setPicking(false)}
          onApply={(next) => {
            if (profile.authors) setDraft({ base: profile.authors, records: next });
            setPicking(false);
          }}
        />
      )}
    </BaseModal>
  );
}

// The homepage, workspace and account settings share this compact version of Edit Profile.
export function ConnectResearcherProfileModal({
  profile,
  onClose,
}: {
  readonly profile: ReturnType<typeof useResearcherProfile>;
  readonly onClose: () => void;
}) {
  const { user } = useUser();
  return (
    <ProfileEditModal
      isOpen
      onClose={onClose}
      authorId={user?.authorProfile?.id}
      researcher={profile}
      fields={['social_links']}
      socialLinks={['orcid_id', 'google_scholar']}
      title="Connect your researcher profile"
      description="Connecting your profile will provide the AI model with more context about your expertise."
      showSectionTitles={false}
      maxWidth="max-w-lg"
    />
  );
}

function OpenAlexRow({
  records,
  failed,
  disabled,
  onEdit,
  onRetry,
}: {
  readonly records: OpenAlexAuthor[] | undefined;
  readonly failed: boolean;
  readonly disabled: boolean;
  readonly onEdit: () => void;
  readonly onRetry: () => void;
}) {
  const primary = records?.[0];
  const extra = (records?.length ?? 1) - 1;
  return (
    <div className="flex items-center gap-3">
      <div className="shrink-0 p-1" title="OpenAlex">
        <Image src="/logos/openalex.png" width={24} height={24} unoptimized alt="" />
      </div>
      {primary ? (
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-gray-200 bg-white py-1.5 pl-4 pr-2">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-gray-900">{primary.name}</div>
            <div className="truncate text-xs text-gray-500">
              OpenAlex · {primary.id}
              {extra > 0 && ` + ${extra} more`}
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-sm text-primary-600"
            disabled={disabled}
            onClick={onEdit}
            aria-label="Edit OpenAlex records"
          >
            Edit
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outlined"
          className="flex-1 border-primary-300 bg-primary-50 text-gray-900 hover:bg-primary-100"
          disabled={disabled || (!failed && !records)}
          onClick={failed ? onRetry : onEdit}
        >
          {failed ? 'Retry OpenAlex' : records ? 'Connect OpenAlex' : 'Loading OpenAlex…'}
        </Button>
      )}
    </div>
  );
}
