'use client';

import { FC } from 'react';
import { cn } from '@/utils/styles';
import { ActivityCtaButton } from './ActivityCtaButton';
import { ActivityWorkActions } from './ActivityWorkActions';
import type { ActivityCta, ActivityWork } from '../lib/activityWork.utils';
import type { FeedEntry } from '@/types/feed';

interface ActivityCardFooterProps {
  entry: FeedEntry;
  work: ActivityWork;
  cta: ActivityCta;
  /** Feed entries the card stands for, offered to moderators hiding it. */
  hideableEntries?: FeedEntry[];
  /** Opens the card's side panel, for a "Read review" or "Read update" button. */
  onOpenComment?: () => void;
  className?: string;
}

/**
 * Share on the left; the card's one button on the right. The ⋯ menu lives in the
 * card's header instead. Where the column is too narrow for both, as on the narrowest
 * phones, the button wraps onto a line of its own and stays on the right.
 */
export const ActivityCardFooter: FC<ActivityCardFooterProps> = ({
  entry,
  work,
  cta,
  hideableEntries,
  onOpenComment,
  className,
}) => (
  <div className={cn('flex flex-wrap items-center justify-between gap-2 pt-3', className)}>
    <div className="min-w-0">
      <ActivityWorkActions
        entry={entry}
        work={work}
        hideableEntries={hideableEntries}
        groupUtilityActions
        variant="card"
        hideMoreMenu
        // The share icon is pulled out to sit flush with the text above.
        className="-ml-1.5 gap-2"
      />
    </div>
    <div className="ml-auto">
      <ActivityCtaButton cta={cta} work={work} onOpenComment={onOpenComment} />
    </div>
  </div>
);
