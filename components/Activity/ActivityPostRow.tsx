'use client';

import { FC } from 'react';
import { ActivityRow } from './ActivityRow';
import { ActivityFundingPost } from './cards/ActivityFundingPost';
import { ActivityPost } from './cards/ActivityPost';
import type { ActivityRow as ActivityRowType } from './lib/activityGrouping.utils';
import type { AuthorProfile } from '@/types/authorProfile';

interface ActivityPostRowProps {
  row: ActivityRowType;
  /** Author whose profile the row sits on, credited ahead of a document's lead author. */
  profileAuthor?: AuthorProfile;
}

/**
 * A row of the compact activity feed: a single activity, or several contributions
 * to one fundraise. The feed folds nothing else, so other groups fall back to their
 * full cards.
 */
export const ActivityPostRow: FC<ActivityPostRowProps> = ({ row, profileAuthor }) => {
  switch (row.kind) {
    case 'entry':
      return <ActivityPost entry={row.entry} profileAuthor={profileAuthor} />;
    case 'funding-group':
      return <ActivityFundingPost row={row} />;
    default:
      return <ActivityRow row={row} profileAuthor={profileAuthor} />;
  }
};
