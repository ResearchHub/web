'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { PROPOSAL_TABS_ID, useShowWorkTab } from '@/components/work/lib/workTabs';
import { useWorkTab } from '@/components/work/WorkHeader/WorkTabContext';
import type { Work } from '@/types/work';

/** What the Discussion tab shows: both, or reviews or comments alone. */
export type DiscussionFilter = 'all' | 'review' | 'comment';

/** The Discussion tab's reviews and comments, which the page scrolls to. */
export const DISCUSSION_REVIEWS_ID = 'proposal-reviews';
export const DISCUSSION_COMMENTS_ID = 'proposal-comments';

/** How long a comment the reader was taken to stays outlined. */
const FLASH_MS = 2000;
const FLASH = ['rounded-lg', 'outline', 'outline-2', 'outline-offset-4', 'outline-gray-900'];

interface DiscussionTarget {
  /** Which part to open on: its section, or the part the comment is in. */
  kind?: 'review' | 'comment';
  /** A comment or review to scroll to and outline. */
  commentId?: number;
  /** Open the review editor too: only Write a review and Review for $150 do. */
  write?: boolean;
}

interface DiscussionContextValue {
  filter: DiscussionFilter;
  setFilter: (filter: DiscussionFilter) => void;
  /** Opens the Discussion tab, at a comment, at its reviews or comments, or at its top. */
  openDiscussion: (target?: DiscussionTarget) => void;
  /**
   * Whether the review editor is open. It stays closed until asked for, so
   * the tab's one open editor is the comments', and a comment never ends up
   * a review by mistake.
   */
  isWritingReview: boolean;
  setIsWritingReview: (open: boolean) => void;
}

const DiscussionContext = createContext<DiscussionContextValue | null>(null);

export function useProposalDiscussion(): DiscussionContextValue {
  const value = useContext(DiscussionContext);
  if (!value) throw new Error('useProposalDiscussion must be used within ProposalDiscussion');
  return value;
}

/** The Discussion tab is the `conversation` route; `reviews` opens it on its reviews. */
export function isDiscussionTab(tab: string): boolean {
  return tab === 'conversation' || tab === 'reviews';
}

/** Scrolls to the element once the tab has rendered it, outlining a comment for a moment. */
function scrollWhenShown(id: string, flash: boolean, triesLeft = 20) {
  const target = document.getElementById(id);
  if (!target) {
    // The tab's feeds load their comments after it opens; the feed itself
    // scrolls to a `#comment-` address once they arrive.
    if (triesLeft > 0) window.setTimeout(() => scrollWhenShown(id, flash, triesLeft - 1), 100);
    return;
  }
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (!flash) return;
  target.classList.add(...FLASH);
  window.setTimeout(() => target.classList.remove(...FLASH), FLASH_MS);
}

/**
 * The proposal's Discussion tab state, shared by the tab, the activity beside
 * the page and the byline: which part it shows, and a way to open it at a
 * given review or comment.
 */
export function ProposalDiscussion({ work, children }: { work: Work; children: ReactNode }) {
  const { activeTab } = useWorkTab();
  const showTab = useShowWorkTab(work);
  const [filter, setFilter] = useState<DiscussionFilter>(() =>
    activeTab === 'reviews' ? 'review' : 'all'
  );
  const [isWritingReview, setIsWritingReview] = useState(false);

  const openDiscussion = useCallback(
    ({ kind, commentId, write }: DiscussionTarget = {}) => {
      if (write) setIsWritingReview(true);
      // A comment shows under its own part or under All; a part opens on itself.
      if (commentId != null) {
        setFilter((current) => (current === 'all' || current === kind ? current : 'all'));
      } else {
        setFilter(kind ?? 'all');
      }
      if (!isDiscussionTab(activeTab)) showTab('conversation');

      if (commentId != null) {
        // The address leads back to it, and the feed scrolls to it if it mounts now.
        const { pathname, search } = window.location;
        window.history.replaceState(null, '', `${pathname}${search}#comment-${commentId}`);
        scrollWhenShown(`comment-${commentId}`, true);
      } else if (kind) {
        scrollWhenShown(kind === 'review' ? DISCUSSION_REVIEWS_ID : DISCUSSION_COMMENTS_ID, false);
      } else {
        scrollWhenShown(PROPOSAL_TABS_ID, false);
      }
    },
    [activeTab, showTab]
  );

  const value = useMemo(
    () => ({ filter, setFilter, openDiscussion, isWritingReview, setIsWritingReview }),
    [filter, openDiscussion, isWritingReview]
  );

  return <DiscussionContext.Provider value={value}>{children}</DiscussionContext.Provider>;
}
