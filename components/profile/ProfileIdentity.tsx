'use client';

import type { ReactNode } from 'react';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';
import type { AuthorProfile, Education } from '@/types/authorProfile';
import type { AuthorProfileSummary } from '@/types/authorProfileSummary';
import { formatDate } from '@/utils/date';
import { ProfilePhoto } from './ProfilePhoto';
import { ProfileRoleChips } from './ProfileRoleChips';

/** The education a profile leads with: the one marked public, else the first. */
function primaryEducation(educations: readonly Education[] = []): string {
  const education = educations.find((entry) => entry.is_public) ?? educations[0];
  if (!education) return '';
  if (education.summary) return education.summary;
  const degree = [education.degree?.label, education.major && `in ${education.major}`]
    .filter(Boolean)
    .join(' ');
  return [degree, education.name].filter(Boolean).join(', ');
}

/**
 * Who the person is: a large photo, which opens bigger, with the viewer's
 * `actions` (Edit profile, moderators' tools) level with its foot on the
 * right; then the name with its tick, their roles side by side on the line
 * under it, their headline, and one line with their degree and when they
 * joined.
 */
export function ProfileIdentity({
  author,
  summary,
  actions,
}: {
  readonly author: AuthorProfile;
  readonly summary: AuthorProfileSummary | null;
  readonly actions?: ReactNode;
}) {
  const facts = [
    primaryEducation(author.education),
    author.createdDate && `Joined ${formatDate(author.createdDate, 'MMM YYYY')}`,
  ].filter(Boolean);

  return (
    <div className="flex flex-col items-start gap-4">
      <div className="flex w-full items-end justify-between gap-3">
        <ProfilePhoto src={author.profileImage} name={author.fullName} />
        {actions}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="inline-flex items-center gap-1.5 text-[22px] font-bold leading-tight tracking-tight text-navy lg:!text-2xl">
          {author.fullName}
          {author.isVerified && <VerifiedBadge size="md" showTooltip />}
        </h1>
        <ProfileRoleChips author={author} summary={summary} />
        {author.headline && (
          <p className="mt-0.5 text-[14.5px] leading-snug text-gray-700 lg:!text-[15px]">
            {author.headline}
          </p>
        )}
        {facts.length > 0 && (
          <p className="text-[13.5px] leading-snug text-gray-500">{facts.join(' · ')}</p>
        )}
      </div>
    </div>
  );
}
