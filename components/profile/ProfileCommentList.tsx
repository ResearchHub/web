'use client';

import { ActivityPostSkeleton } from '@/components/Activity';
import { ActivityPost } from '@/components/Activity/cards/ActivityPost';
import type { AuthorProfile } from '@/types/authorProfile';
import type { FeedEntry } from '@/types/feed';

/**
 * Someone's reviews, or their comments, replies and updates, newest first, each
 * as the activity feed shows it: their photo and what they did, the start of
 * their words (a review's with its stars), and the proposal or RFP it's about
 * in a small box with its thumbnail beside the title.
 */
export function ProfileCommentList({
  author,
  entries,
  isLoading,
  limit,
  skeletonRows = 3,
}: {
  readonly author: AuthorProfile;
  readonly entries: readonly FeedEntry[];
  readonly isLoading: boolean;
  readonly limit?: number;
  readonly skeletonRows?: number;
}) {
  if (isLoading) {
    return (
      <div>
        {Array.from({ length: skeletonRows }, (_, index) => (
          <ActivityPostSkeleton key={index} />
        ))}
      </div>
    );
  }

  return (
    <div>
      {entries.slice(0, limit).map((entry) => (
        <ActivityPost key={entry.id} entry={entry} profileAuthor={author} workLayout="thumbnail" />
      ))}
    </div>
  );
}
