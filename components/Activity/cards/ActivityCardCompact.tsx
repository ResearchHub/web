'use client';

import { FC, ReactNode } from 'react';
import Link from 'next/link';
import { Avatar } from '@/components/ui/Avatar';
import { ActivityHeaderActionText } from './ActivityHeaderActionText';
import { ActivityActionIcon } from '../lib/ActivityActionIcon';
import { BountyAmount } from '../amounts/BountyAmount';
import { ContributionAmount } from '../amounts/ContributionAmount';
import { GrantFundingAmount } from '../amounts/GrantFundingAmount';
import { ReviewScoreStars } from '../amounts/ReviewScoreStars';
import {
  getActionIcon,
  getActivityHeaderMessage,
  getEntryMeta,
  getReviewScore,
} from '../lib/activityDisplay.utils';
import { getActivityAmounts, hasActivityAmount } from '../lib/activityAmounts.utils';
import { getActivityWork, shouldShowAuthorBadge } from '../lib/activityWork.utils';
import { formatTimeAgo, formatTimeAgoShort } from '@/utils/date';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/styles';
import type { FeedEntry } from '@/types/feed';
import { ID } from '@/types/root';

interface ActivityCardCompactProps {
  entry: FeedEntry;
  currentDocumentId?: ID;
  /**
   * The whole row links to what the entry is about, with a hover state, in place
   * of the title link under the action. The author's name and photo keep their
   * own links.
   */
  rowLink?: boolean;
  /**
   * One sentence beside the photo: the name, the action in gray, then what it
   * is about in bold, with the time under it.
   */
  sentence?: boolean;
  /** Sentence only: how many back-to-back entries this row stands for. */
  repeatCount?: number;
  /** Sentence only: a small mark over the photo's corner, saying what kind of thing happened. */
  avatarMark?: ReactNode;
  /**
   * Sentence only: the page's own words for a comment on it, in place of
   * "commented on" and the title, such as "posted" + "a theory".
   */
  ownComment?: { verb: string; label: string; href: string } | null;
  /** Sentence only: the time, shortened, at the right of the line instead of under it. */
  timeAside?: boolean;
}

function isEntryAboutDocument(entry: FeedEntry, documentId: ID): boolean {
  const targetId = Number(documentId);
  if (!Number.isFinite(targetId)) return false;

  const work = getActivityWork(entry);
  if (work?.id != null && Number(work.id) === targetId) return true;

  if (entry.relatedWork?.id != null && Number(entry.relatedWork.id) === targetId) return true;

  const contentId = entry.content?.id;
  return contentId != null && Number(contentId) === targetId;
}

/** Compact activity row used in the activity sidebar. */
export const ActivityCardCompact: FC<ActivityCardCompactProps> = ({
  entry,
  currentDocumentId,
  rowLink = false,
  sentence = false,
  repeatCount = 1,
  avatarMark,
  ownComment,
  timeAside = false,
}) => {
  const { title, href } = getEntryMeta(entry);

  if (!title) return null;

  // The whole row links to the entry when asked and the entry has a page.
  const rowHref = rowLink ? href : undefined;
  const isRowLink = Boolean(rowHref);
  /** A linked row needs no title link, nor does an entry about this very page. */
  const isAboutThisPage =
    currentDocumentId != null && isEntryAboutDocument(entry, currentDocumentId);
  const hideTitle = isRowLink || isAboutThisPage;

  const message = getActivityHeaderMessage(entry);
  const actionIcon = getActionIcon(entry);
  const reviewScore = getReviewScore(entry);
  const activityAmounts = getActivityAmounts(entry);
  const { grantAmount, fullyFundedAmount, contribution, reviewEarning, bounty } = activityAmounts;
  const hasAmount = hasActivityAmount(activityAmounts) || reviewScore != null;
  // In a sentence the amount is the news, so it reads at full size rather than as a tag.
  const amountSize = sentence ? 'md' : 'sm';
  const amountClass = sentence
    ? 'whitespace-nowrap font-mono font-semibold tabular-nums'
    : 'align-middle';

  const titleEl = href ? (
    <Link href={href} className="text-primary-600 hover:text-primary-800">
      {title}
    </Link>
  ) : (
    <span className="text-gray-500">{title}</span>
  );

  const amounts = (
    <>
      {grantAmount && (
        <>
          {' '}
          <GrantFundingAmount amount={grantAmount} size={amountSize} className={amountClass} />
        </>
      )}
      {fullyFundedAmount && (
        <>
          {' '}
          <ContributionAmount
            contribution={fullyFundedAmount}
            showSign={false}
            size={amountSize}
            className={amountClass}
          />
        </>
      )}
      {contribution && (
        <>
          {' '}
          <ContributionAmount
            contribution={contribution}
            showSign={!message.isEarning}
            size={amountSize}
            className={amountClass}
          />
        </>
      )}
      {reviewEarning && (
        <>
          {' '}
          <ContributionAmount
            contribution={reviewEarning}
            showSign={false}
            size={amountSize}
            className={amountClass}
          />
        </>
      )}
      {bounty && (
        <>
          {' '}
          <BountyAmount bounty={bounty} size={amountSize} className={amountClass} />
        </>
      )}
      {reviewScore != null && reviewScore > 0 && (
        <>
          {' '}
          <ReviewScoreStars
            score={reviewScore}
            size="sm"
            compact={isRowLink || sentence}
            className="align-middle"
          />
        </>
      )}
    </>
  );

  const trailing = (
    <>
      {amounts}
      <ActivityActionIcon name={hasAmount ? null : actionIcon} />
    </>
  );

  if (sentence) {
    return (
      <div className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0">
        <div className="relative mt-0.5 flex-shrink-0 self-start">
          <Avatar
            src={message.actor.profileImage}
            alt={message.actor.fullName || 'User'}
            size={28}
            authorId={message.actor.id}
          />
          {avatarMark}
        </div>
        <div className="min-w-0 flex-1">
          <div className={cn('text-sm leading-5', timeAside ? 'line-clamp-2' : 'line-clamp-3')}>
            <ActivityHeaderActionText
              message={ownComment ? { ...message, verb: ownComment.verb } : message}
              trailing={amounts}
              isAuthor={shouldShowAuthorBadge(entry, message.actor.id)}
              quiet
            />
            {ownComment && (
              <>
                {' '}
                <Link
                  href={ownComment.href}
                  className="font-semibold text-gray-900 hover:underline"
                >
                  {ownComment.label}
                </Link>
              </>
            )}
            {!isAboutThisPage && !ownComment && (
              <>
                <span className="text-gray-500">: </span>
                {href ? (
                  <Link href={href} className="font-semibold text-gray-900 hover:underline">
                    {title}
                  </Link>
                ) : (
                  <span className="font-semibold text-gray-900">{title}</span>
                )}
              </>
            )}
          </div>
          {!timeAside && (
            <Tooltip content={new Date(entry.timestamp).toLocaleString()}>
              <span className="mt-0.5 block w-fit cursor-default text-xs text-gray-400">
                {formatTimeAgo(entry.timestamp)}
                {repeatCount > 1 && ` · ${repeatCount} times`}
              </span>
            </Tooltip>
          )}
        </div>
        {timeAside && (
          <span className="mt-0.5 shrink-0 text-xs leading-5 text-gray-400">
            {formatTimeAgoShort(entry.timestamp)}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        isRowLink
          ? 'group relative rounded-lg px-2 py-2 transition-colors hover:bg-gray-50'
          : 'py-3 first:pt-0 last:pb-0'
      )}
    >
      {/* A link laid over the whole row; the row's own links sit above it. */}
      {rowHref && (
        <Link href={rowHref} aria-label={title} className="absolute inset-0 rounded-lg" />
      )}
      <div
        className={cn(
          'flex gap-2.5 items-start',
          isRowLink && 'pointer-events-none relative [&_a]:pointer-events-auto'
        )}
      >
        <div className="flex-shrink-0 pt-0.5">
          <Avatar
            src={message.actor.profileImage}
            alt={message.actor.fullName || 'User'}
            size={isRowLink ? 28 : 32}
            authorId={message.actor.id}
          />
        </div>
        <div className="min-w-0 flex-1">
          <ActivityHeaderActionText
            message={message}
            stacked
            trailing={trailing}
            className={isRowLink ? 'text-[13px] leading-[18px]' : 'text-sm leading-5'}
            isAuthor={shouldShowAuthorBadge(entry, message.actor.id)}
            // A row link is one line shorter: its time sits at the right end of
            // the author's line.
            aside={
              isRowLink ? (
                <span
                  className="shrink-0 text-xs text-gray-400"
                  title={new Date(entry.timestamp).toLocaleString()}
                >
                  {formatTimeAgoShort(entry.timestamp)}
                </span>
              ) : undefined
            }
          />
          {!hideTitle && (
            <span className="mt-1 block text-sm leading-tight line-clamp-2">{titleEl}</span>
          )}
          {!isRowLink && (
            <Tooltip content={new Date(entry.timestamp).toLocaleString()}>
              <span className="mt-1 block w-fit cursor-default text-xs text-gray-400">
                {formatTimeAgo(entry.timestamp)}
              </span>
            </Tooltip>
          )}
        </div>
      </div>
    </div>
  );
};
