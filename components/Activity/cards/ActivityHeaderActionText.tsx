'use client';

import { FC, ReactNode } from 'react';
import Link from 'next/link';
import { AuthorBadge } from '@/components/ui/AuthorBadge';
import { AuthorTooltip } from '@/components/ui/AuthorTooltip';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';
import { cn } from '@/utils/styles';
import { isVerifiedAuthor, type ActivityHeaderMessage } from '../lib/activityDisplay.utils';
import type { AuthorProfile } from '@/types/authorProfile';
import { ActivityAuthorSummary } from './ActivityAuthorSummary';

interface ActivityHeaderActionTextProps {
  message: ActivityHeaderMessage;
  authors?: AuthorProfile[];
  className?: string;
  /**
   * For one-sentence rows: the verb in gray so the names and amounts stand out, no
   * verified check, and a gray Author badge.
   */
  quiet?: boolean;
  /** Author on its own line; verb/target on the line below. */
  stacked?: boolean;
  /** Extra content (e.g. amount badges) rendered after the action text. */
  trailing?: ReactNode;
  /** Show AuthorBadge next to the actor when they authored the work. */
  isAuthor?: boolean;
  /** Stacked only: rendered at the right end of the author's line, e.g. the time. */
  aside?: ReactNode;
}

const QUIET_AUTHOR_BADGE = 'bg-gray-100 [&_*]:!text-gray-600';

function AuthorName({
  author,
  showAuthorBadge,
  truncate = false,
  quiet = false,
}: {
  author: AuthorProfile;
  showAuthorBadge?: boolean;
  quiet?: boolean;
  /**
   * On a line of its own with no room to wrap: the name gives way with an
   * ellipsis so the badge after it stays whole, instead of the badge being
   * cut off at the edge.
   */
  truncate?: boolean;
}) {
  const wrapperClass = cn('inline-flex items-center', truncate && 'min-w-0 max-w-full');
  const nameClass = cn('font-semibold text-gray-900', truncate && 'min-w-0 truncate');
  const { id, profileUrl, fullName } = author;
  const badges = (
    <>
      {!quiet && isVerifiedAuthor(author) && (
        <VerifiedBadge size="sm" showTooltip className="ml-1 shrink-0" />
      )}
      {showAuthorBadge && (
        <AuthorBadge size="sm" className={cn('ml-1 shrink-0', quiet && QUIET_AUTHOR_BADGE)} />
      )}
    </>
  );

  if (!id) {
    return (
      <span className={wrapperClass}>
        <span className={nameClass}>{fullName || 'Unknown'}</span>
        {badges}
      </span>
    );
  }

  return (
    <span className={wrapperClass}>
      <AuthorTooltip authorId={id} placement="bottom">
        <Link href={profileUrl} className={cn(nameClass, 'hover:text-primary-600')}>
          {fullName || 'Unknown'}
        </Link>
      </AuthorTooltip>
      {badges}
    </span>
  );
}

export const ActivityHeaderActionText: FC<ActivityHeaderActionTextProps> = ({
  message,
  authors,
  className,
  quiet = false,
  stacked = false,
  trailing,
  isAuthor = false,
  aside,
}) => {
  const { actor, verb, target } = message;
  const authorNames = authors ? (
    <ActivityAuthorSummary authors={authors} />
  ) : (
    <AuthorName author={actor} showAuthorBadge={isAuthor} truncate={stacked} quiet={quiet} />
  );

  const verbClass = quiet ? 'text-gray-500' : 'text-gray-900';
  const action = (
    <>
      <span className={verbClass}>{stacked ? verb : ` ${verb}`}</span>
      {target && (
        <>
          {' '}
          <AuthorName author={target.author} quiet={quiet} />
          {target.suffix && <span className={verbClass}>{target.suffix}</span>}
        </>
      )}
      {trailing}
    </>
  );

  if (stacked) {
    return (
      <span className={cn('block', className)}>
        {aside ? (
          <span className="flex items-baseline gap-2">
            <span className="block min-w-0 flex-1 truncate">{authorNames}</span>
            {aside}
          </span>
        ) : (
          <span className="block truncate">{authorNames}</span>
        )}
        <span className="block">{action}</span>
      </span>
    );
  }

  return (
    <span className={className}>
      {authorNames}
      {action}
    </span>
  );
};
