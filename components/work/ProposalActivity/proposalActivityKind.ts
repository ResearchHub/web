import { getActivityComment } from '@/components/Activity/lib/activityDisplay.utils';
import {
  getActivityAmounts,
  hasActivityAmount,
} from '@/components/Activity/lib/activityAmounts.utils';
import { getActivityWork } from '@/components/Activity/lib/activityWork.utils';
import type { FeedEntry } from '@/types/feed';
import type { ID } from '@/types/root';

/** What happened on a proposal, for its row, its mark and the filters. */
export type ProposalActivityKind = 'money' | 'review' | 'comment' | 'update' | 'other';
export type ProposalActivityFilter = 'all' | 'money' | 'review' | 'comment';

export function proposalActivityKind(entry: FeedEntry): ProposalActivityKind {
  if (hasActivityAmount(getActivityAmounts(entry))) return 'money';
  const comment = getActivityComment(entry);
  if (comment?.kind === 'review') return 'review';
  if (comment?.kind === 'update') return 'update';
  if (comment) return 'comment';
  return 'other';
}

export function matchesFilter(kind: ProposalActivityKind, filter: ProposalActivityFilter) {
  return filter === 'all' || kind === filter;
}

/**
 * Whether an entry is about this proposal. The grant's feed carries every
 * proposal sent to it, so the page keeps its own; once the backend filters
 * by document as well, this keeps everything it sends.
 */
export function isAboutProposal(entry: FeedEntry, postId: ID): boolean {
  const id = Number(postId);
  const work = getActivityWork(entry);
  if (work?.id != null && Number(work.id) === id) return true;
  return entry.relatedWork?.id != null && Number(entry.relatedWork.id) === id;
}
