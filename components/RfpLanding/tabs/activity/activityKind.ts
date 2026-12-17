import {
  getActivityComment,
  getActivityHeaderMessage,
  isProposalSubmission,
} from '@/components/Activity/lib/activityDisplay.utils';
import {
  getActivityAmounts,
  hasActivityAmount,
} from '@/components/Activity/lib/activityAmounts.utils';
import type { FeedCommentContent, FeedEntry } from '@/types/feed';

/** What an entry is, for its mark and the panel's filters. */
export type ActivityKind = 'money' | 'proposal' | 'discussion' | 'other';
export type ActivityFilter = 'all' | Exclude<ActivityKind, 'other'>;

export function activityKind(entry: FeedEntry): ActivityKind {
  if (hasActivityAmount(getActivityAmounts(entry))) return 'money';
  if (isProposalSubmission(entry)) return 'proposal';
  if (entry.contentType === 'COMMENT') return 'discussion';
  return 'other';
}

/** Who did it and what kind of thing it was, for a face and its mark. */
export interface ActivityView {
  id: string;
  kind: ActivityKind;
  /** The entry is a peer review itself, so its mark is a star. */
  isReview: boolean;
  actorName: string;
  actorImage?: string;
}

/**
 * A comment on the RFP itself belongs to the page's discussion tab: how the
 * rows say so, and where it is (`discussionHref`, the tab's address). Null
 * for anything else, or when the page has no such tab.
 */
export function discussionActivity(
  entry: FeedEntry,
  rfpDocumentId: number | string | undefined,
  discussionHref: string | null
): { verb: string; href: string } | null {
  if (!discussionHref || entry.contentType !== 'COMMENT' || rfpDocumentId == null) return null;
  if (Number(entry.relatedWork?.id) !== Number(rfpDocumentId)) return null;
  const { comment, parentComment } = entry.content as FeedCommentContent;
  if (comment.commentType !== 'GENERIC_COMMENT') return null;
  return {
    verb: parentComment ? 'replied to' : 'posted',
    href: `${discussionHref}#comment-${comment.id}`,
  };
}

export function toActivityView(entry: FeedEntry): ActivityView {
  const { actor } = getActivityHeaderMessage(entry);
  const kind = activityKind(entry);
  return {
    id: String(entry.id),
    kind,
    isReview: kind === 'discussion' && getActivityComment(entry)?.kind === 'review',
    actorName: actor.fullName || 'Someone',
    actorImage: actor.profileImage,
  };
}
