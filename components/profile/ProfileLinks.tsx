'use client';

import type { ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGoogle, faLinkedin, faOrcid, faXTwitter } from '@fortawesome/free-brands-svg-icons';
import type { AuthorProfile } from '@/types/authorProfile';

interface ProfileLink {
  readonly key: string;
  readonly icon: ReactNode;
  readonly label: string;
  readonly handle: string;
  readonly href: string;
}

const withProtocol = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

/** The last part of a profile URL's path, as its handle: `jeffreykoury` from `.../in/jeffreykoury/`. */
function lastPathPart(url: string): string {
  try {
    const parts = new URL(withProtocol(url)).pathname.split('/').filter(Boolean);
    return parts[parts.length - 1] ?? '';
  } catch {
    return '';
  }
}

/** The links an author filled in, and only those: ORCID and X once connected. */
export function profileLinksOf(author: AuthorProfile): ProfileLink[] {
  const links: ProfileLink[] = [];
  if (author.isOrcidConnected && author.orcidId) {
    links.push({
      key: 'orcid',
      icon: <FontAwesomeIcon icon={faOrcid} className="h-[18px] w-[18px] text-orcid-500" />,
      label: 'ORCID',
      handle: lastPathPart(author.orcidId) || author.orcidId,
      href: withProtocol(author.orcidId),
    });
  }
  if (author.googleScholar) {
    links.push({
      key: 'scholar',
      icon: <FontAwesomeIcon icon={faGoogle} className="h-[18px] w-[18px] text-[#4285F4]" />,
      label: 'Google Scholar',
      handle: author.fullName,
      href: withProtocol(author.googleScholar),
    });
  }
  if (author.linkedin) {
    links.push({
      key: 'linkedin',
      icon: <FontAwesomeIcon icon={faLinkedin} className="h-[18px] w-[18px] text-[#0077B5]" />,
      label: 'LinkedIn',
      handle: lastPathPart(author.linkedin),
      href: withProtocol(author.linkedin),
    });
  }
  if (author.isXConnected && author.twitter) {
    // The logo already says X, so the handle is the name.
    const handle = lastPathPart(author.twitter);
    links.push({
      key: 'x',
      icon: <FontAwesomeIcon icon={faXTwitter} className="h-[18px] w-[18px] text-black" />,
      label: handle ? `@${handle}` : 'X profile',
      handle: '',
      href: withProtocol(author.twitter),
    });
  }
  return links;
}

/**
 * The author's links elsewhere: one per line with its handle, or `inline`,
 * side by side by name only. The author themself also gets Connect ORCID until
 * they have.
 */
export function ProfileLinks({
  author,
  isOwnProfile,
  onConnectOrcid,
  isConnectingOrcid,
  layout = 'list',
}: {
  readonly author: AuthorProfile;
  readonly isOwnProfile: boolean;
  readonly onConnectOrcid: () => void;
  readonly isConnectingOrcid: boolean;
  readonly layout?: 'list' | 'inline';
}) {
  const isInline = layout === 'inline';
  const links = profileLinksOf(author);
  const canConnectOrcid = isOwnProfile && !author.isOrcidConnected;
  if (links.length === 0 && !canConnectOrcid) return null;

  return (
    <ul className={isInline ? 'flex flex-wrap gap-x-4' : 'flex flex-col gap-0.5'}>
      {links.map((link) => (
        <li key={link.key}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex min-w-0 items-center gap-2.5 py-1.5 text-[13.5px]"
          >
            <span className="flex w-[18px] shrink-0 justify-center">{link.icon}</span>
            <span className="font-semibold text-gray-900 group-hover:underline">{link.label}</span>
            {link.handle && !isInline && (
              <span className="min-w-0 truncate text-gray-500">{link.handle}</span>
            )}
          </a>
        </li>
      ))}
      {canConnectOrcid && (
        <li>
          <button
            type="button"
            onClick={onConnectOrcid}
            disabled={isConnectingOrcid}
            aria-busy={isConnectingOrcid}
            className="group flex items-center gap-2.5 py-1.5 text-[13.5px] disabled:cursor-wait"
          >
            <span className="flex w-[18px] shrink-0 justify-center">
              <FontAwesomeIcon icon={faOrcid} className="h-[18px] w-[18px] text-gray-300" />
            </span>
            <span className="font-semibold text-primary-600 group-hover:underline">
              {isConnectingOrcid ? 'Connecting ORCID…' : 'Connect ORCID'}
            </span>
          </button>
        </li>
      )}
    </ul>
  );
}
