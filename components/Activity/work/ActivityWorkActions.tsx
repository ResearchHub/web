'use client';

import { FC } from 'react';
import { FeedItemActions } from '@/components/Feed/FeedItemActions';
import type { ActivityWork } from '../lib/activityWork.utils';
import type { FeedContentType, FeedEntry } from '@/types/feed';
import { getPublicShareBlockReason } from '@/utils/share';

interface ActivityWorkActionsProps {
  entry: FeedEntry;
  work: ActivityWork;
  hideableEntries?: FeedEntry[];
  /** Share and the menu on the left, rather than on the right. */
  groupUtilityActions?: boolean;
  /** Classes for the left-hand group of actions. */
  className?: string;
  /** See `FeedItemActions`; activity cards use `card`. */
  variant?: 'default' | 'card';
  /** Leave the ⋯ menu out, when the card shows its own. */
  hideMoreMenu?: boolean;
}

function getFeedContentTypeForWork(work: ActivityWork): FeedContentType {
  if (work.documentType === 'paper') return 'PAPER';
  if (work.documentType === 'preregistration') return 'PREREGISTRATION';
  if (work.documentType === 'funding_request') return 'GRANT';
  return 'POST';
}

/**
 * Footer actions for an activity work card: share and the flag menu, matching the
 * action bar on the rest of the feed cards. Works carry no votes or Save.
 */
export const ActivityWorkActions: FC<ActivityWorkActionsProps> = ({
  entry,
  work,
  hideableEntries,
  groupUtilityActions,
  className,
  variant,
  hideMoreMenu,
}) => {
  const shareBlockReason = getPublicShareBlockReason({ grantSummary: work.grant });

  return (
    <FeedItemActions
      feedContentType={getFeedContentTypeForWork(work)}
      votableEntityId={work.id}
      relatedDocumentId={work.id.toString()}
      relatedDocumentContentType={work.documentType}
      hideableEntries={hideableEntries ?? [entry]}
      href={work.href}
      shareBlockReason={shareBlockReason}
      actionLabels={{ report: 'Flag Content' }}
      hideCommentButton
      groupUtilityActions={groupUtilityActions}
      className={className}
      variant={variant}
      hideMoreMenu={hideMoreMenu}
    />
  );
};
