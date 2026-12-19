'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { PROPOSAL_TABS_ID, useShowWorkTab } from '@/components/work/lib/workTabs';
import { useWorkTab } from '@/components/work/WorkHeader/WorkTabContext';
import type { Work } from '@/types/work';

/** The Reviews tab's editor and list, where the Review buttons bring the reader. */
export const PROPOSAL_REVIEW_EDITOR_ID = 'proposal-reviews';

/** How long a comment the reader was taken to stays outlined. */
const FLASH_MS = 2000;
const FLASH = ['rounded-lg', 'outline', 'outline-2', 'outline-offset-4', 'outline-gray-900'];

interface DiscussionTarget {
  /** Which tab to open: Reviews for a review, Discussion for a comment. */
  kind?: 'review' | 'comment';
  /** A comment or review to scroll to and outline. */
  commentId?: number;
  /** Go to the review editor: the Review buttons beside the page do. */
  write?: boolean;
}

/** A face beside the Discussion tab. */
export interface CommenterFace {
  src: string;
  alt: string;
}

interface DiscussionContextValue {
  /** Opens the Reviews or Discussion tab, at a given review or comment, at the review editor, or at its top. */
  openDiscussion: (target?: DiscussionTarget) => void;
  /**
   * The commenters, newest first, as the activity beside the page found them:
   * the tabs show them without loading the comments.
   */
  commenters: CommenterFace[];
  setCommenters: (faces: CommenterFace[]) => void;
}

const DiscussionContext = createContext<DiscussionContextValue | null>(null);

export function useProposalDiscussion(): DiscussionContextValue {
  const value = useContext(DiscussionContext);
  if (!value) throw new Error('useProposalDiscussion must be used within ProposalDiscussion');
  return value;
}

/** Scrolls to the element once the tab has rendered it, outlining a comment for a moment. */
function scrollWhenShown(id: string, flash: boolean, triesLeft = 20) {
  const target = document.getElementById(id);
  if (!target) {
    // The tab's feed loads its comments after it opens; the feed itself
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
 * A way for the activity beside the page, the byline and the Review buttons
 * to open the proposal's Reviews or Discussion tab at a given review or
 * comment.
 */
export function ProposalDiscussion({ work, children }: { work: Work; children: ReactNode }) {
  const { activeTab } = useWorkTab();
  const showTab = useShowWorkTab(work);

  const openDiscussion = useCallback(
    ({ kind, commentId, write }: DiscussionTarget = {}) => {
      const tab = kind === 'review' || write ? 'reviews' : 'conversation';
      if (activeTab !== tab) showTab(tab);

      if (commentId != null) {
        // The address leads back to it, and the feed scrolls to it if it mounts now.
        const { pathname, search } = window.location;
        window.history.replaceState(null, '', `${pathname}${search}#comment-${commentId}`);
        scrollWhenShown(`comment-${commentId}`, true);
      } else if (write) {
        scrollWhenShown(PROPOSAL_REVIEW_EDITOR_ID, false);
      } else {
        scrollWhenShown(PROPOSAL_TABS_ID, false);
      }
    },
    [activeTab, showTab]
  );

  const [commenters, setCommenters] = useState<CommenterFace[]>([]);

  const value = useMemo(
    () => ({ openDiscussion, commenters, setCommenters }),
    [openDiscussion, commenters]
  );

  return <DiscussionContext.Provider value={value}>{children}</DiscussionContext.Provider>;
}
