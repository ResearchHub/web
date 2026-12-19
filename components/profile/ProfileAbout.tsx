'use client';

import { useState } from 'react';
import { useConnectOrcid } from '@/components/Orcid/lib/hooks/useConnectOrcid';
import type { AuthorProfile } from '@/types/authorProfile';
import { ProfileLinks, profileLinksOf } from './ProfileLinks';

/** Past this many characters the bio is cut short behind Show more. */
const BIO_SHOWN = 280;
/** The same in the compact header on narrower screens, where it is most of what a visitor reads first. */
const COMPACT_BIO_SHOWN = 360;

/**
 * The bio, cut short when it's long, then the author's links. With neither, a
 * line that says so, keeping About where every profile has it. `compact` is
 * the version under the name on narrower screens: no heading, a shorter cut,
 * and the links side by side.
 */
export function ProfileAbout({
  author,
  isOwnProfile,
  compact = false,
}: {
  readonly author: AuthorProfile;
  readonly isOwnProfile: boolean;
  readonly compact?: boolean;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { connect: connectOrcid, isConnecting: isConnectingOrcid } = useConnectOrcid();
  const bio = author.description?.trim() ?? '';
  const shown = compact ? COMPACT_BIO_SHOWN : BIO_SHOWN;
  const isLong = bio.length > shown;
  const hasLinks = profileLinksOf(author).length > 0 || (isOwnProfile && !author.isOrcidConnected);
  const heading = !compact && (
    <h2 id="profile-about" className="mb-2.5 text-[15px] font-semibold text-navy">
      About
    </h2>
  );

  if (!bio && !hasLinks) {
    return (
      <section
        aria-labelledby={compact ? undefined : 'profile-about'}
        aria-label={compact ? 'About' : undefined}
      >
        {heading}
        <p className="text-sm text-gray-400">No bio yet.</p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby={compact ? undefined : 'profile-about'}
      aria-label={compact ? 'About' : undefined}
    >
      {heading}
      {bio && (
        <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700">
          {isLong && !isExpanded ? `${bio.slice(0, shown).trimEnd()}…` : bio}
          {isLong && (
            <>
              {' '}
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="font-semibold text-primary-600 hover:underline"
              >
                {isExpanded ? 'Show less' : 'Show more'}
              </button>
            </>
          )}
        </p>
      )}
      <div className={bio ? (compact ? 'mt-2' : 'mt-3') : undefined}>
        <ProfileLinks
          author={author}
          isOwnProfile={isOwnProfile}
          onConnectOrcid={connectOrcid}
          isConnectingOrcid={isConnectingOrcid}
          layout={compact ? 'inline' : 'list'}
        />
      </div>
    </section>
  );
}
