'use client';

import { FC } from 'react';
import { ActivityRow } from './ActivityRow';
import { ActivityFundingPost } from './cards/ActivityFundingPost';
import { ActivityPost } from './cards/ActivityPost';
import type { ActivityRow as ActivityRowType } from './lib/activityGrouping.utils';

/**
 * A row of the compact activity feed: a single activity, or several contributions
 * to one fundraise. The feed folds nothing else, so other groups fall back to their
 * full cards.
 */
export const ActivityPostRow: FC<{ row: ActivityRowType }> = ({ row }) => {
  switch (row.kind) {
    case 'entry':
      return <ActivityPost entry={row.entry} />;
    case 'funding-group':
      return <ActivityFundingPost row={row} />;
    default:
      return <ActivityRow row={row} />;
  }
};
