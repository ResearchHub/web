'use client';

import { useEffect, useState } from 'react';
import { useSyncOrcid } from '@/components/Orcid/lib/hooks/useSyncOrcid';
import { useUser } from '@/contexts/UserContext';
import type { AuthorProfile } from '@/types/authorProfile';
import type { AuthorProfileSummary } from '@/types/authorProfileSummary';
import { cn } from '@/utils/styles';
import { ProfileAbout } from './ProfileAbout';
import { ProfileActions } from './ProfileActions';
import { ProfileEditModal } from './ProfileEditModal';
import { ProfileFundingPrivacy } from './ProfileFundingPrivacy';
import { ProfileIdentity } from './ProfileIdentity';
import { ProfileModerationScore } from './ProfileModerationScore';
import { ProfileNumbers } from './ProfileNumbers';
import type { ProfileSection } from './profileSections';

/**
 * The person, in the profile's left column: who they are, the author's own
 * and moderators' actions, their numbers (with, for the author, whether others
 * see what they gave), then their bio and links. Below
 * 1024px, where this column sits above the work, the bio and links come right
 * after who they are, and the numbers after them in one strip.
 */
export function ProfileRail({
  author,
  summary,
  isSummaryLoading,
  refetchAuthorInfo,
  onOpen,
  onFundingGivenPublicChange,
}: {
  readonly author: AuthorProfile;
  readonly summary: AuthorProfileSummary | null;
  readonly isSummaryLoading: boolean;
  readonly refetchAuthorInfo: () => Promise<void>;
  readonly onOpen: (section: ProfileSection) => void;
  readonly onFundingGivenPublicChange: (isPublic: boolean) => Promise<void>;
}) {
  const { user: currentUser } = useUser();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const isOwnProfile = currentUser?.authorProfile?.id === author.id;
  const isModerator = !!currentUser?.isModerator;
  const { sync: syncAuthorship, isSyncing } = useSyncOrcid({ onSuccess: refetchAuthorInfo });

  useEffect(() => {
    if (!isOwnProfile) setIsEditModalOpen(false);
  }, [isOwnProfile]);

  return (
    <>
      <ProfileIdentity author={author} summary={summary} />

      {(isOwnProfile || isModerator) && (
        <div className="mt-4 flex flex-col gap-2">
          <ProfileActions
            authorId={author.id}
            authorName={author.fullName}
            canEdit={isOwnProfile}
            canDelete={isModerator}
            isOrcidConnected={Boolean(author.isOrcidConnected)}
            onEditClick={() => setIsEditModalOpen(true)}
            onSyncClick={syncAuthorship}
            isSyncing={isSyncing}
          />
          {isModerator && author.userId && (
            <ProfileModerationScore userId={author.userId.toString()} />
          )}
        </div>
      )}

      <div className="mt-3 lg:!hidden">
        <ProfileAbout author={author} isOwnProfile={isOwnProfile} compact />
      </div>

      {summary ? (
        <div className="mt-4 lg:!mt-[18px]">
          <ProfileNumbers
            summary={summary}
            isGivingPrivate={isOwnProfile && !summary.isFundingGivenPublic}
            onOpen={onOpen}
          />
          {isOwnProfile && summary.fundedCount > 0 && (
            <ProfileFundingPrivacy
              isPublic={summary.isFundingGivenPublic}
              onChange={onFundingGivenPublicChange}
            />
          )}
        </div>
      ) : (
        isSummaryLoading && <ProfileNumbersSkeleton />
      )}

      <div className="mt-7 hidden lg:!block">
        <ProfileAbout author={author} isOwnProfile={isOwnProfile} />
      </div>

      {isOwnProfile && (
        <ProfileEditModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          authorId={author.id}
          refetchAuthorInfo={refetchAuthorInfo}
        />
      )}
    </>
  );
}

/** Two numbers' worth, in the strip or the rows the numbers take at this width. */
function ProfileNumbersSkeleton() {
  return (
    <div
      className="mt-4 flex animate-pulse gap-8 border-y border-gray-100 py-2.5 lg:!mt-[18px] lg:!flex-col lg:!gap-0 lg:!border-y-0 lg:!py-0"
      aria-hidden="true"
    >
      {[0, 1].map((row) => (
        <div
          key={row}
          className="flex flex-col-reverse gap-1.5 lg:!flex-row lg:!items-center lg:!justify-between lg:!border-b lg:!border-gray-100 lg:!py-3"
        >
          <span className="flex flex-col gap-1.5">
            <span className="h-3 w-16 rounded bg-gray-100" />
            <span className="hidden h-2.5 w-24 rounded bg-gray-100 lg:!block" />
          </span>
          <span className="h-5 w-14 rounded bg-gray-100" />
        </div>
      ))}
    </div>
  );
}

/** The left column while the author loads. */
export function ProfileRailSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="flex flex-col items-start gap-4">
        <div className="h-28 w-28 shrink-0 rounded-full bg-gray-100" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-6 w-44 rounded bg-gray-100" />
          <div className="h-4 w-56 rounded bg-gray-100" />
          <div className="h-3.5 w-40 rounded bg-gray-100" />
        </div>
      </div>
      <ProfileNumbersSkeleton />
    </div>
  );
}
