'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/contexts/UserContext';
import { canManageBounties } from '@/components/Bounty/lib/bountyUtil';
import { isWorkAuthor } from '@/components/work/lib/workAuthors';
import { AiPeerReviewService, type KeyInsightPointChange } from '@/services/aiPeerReview.service';
import type { Work } from '@/types/work';
import { isHubEditorOrModerator } from '@/utils/permissions';

export interface KeyInsightsEditor {
  canEditPoints: boolean;
  canEditFacts: boolean;
  canOpenBounty: boolean;
  /** The action running now, such as `point-12` or `finish`; one at a time. */
  pending: string | null;
  error: string | null;
  changePoint: (itemId: number, change: KeyInsightPointChange) => void;
  finish: () => void;
  reopen: () => void;
  editFact: (label: string, value: string) => void;
  rerun: () => void;
  rerunStarted: boolean;
}

/**
 * The editor's actions on the key insights, with the editor flow on: hub
 * editors and moderators mark points; they and the proposal's authors edit
 * the facts. After each action the page reloads its data from the server.
 */
export function useKeyInsightsEditor(work: Work): KeyInsightsEditor | null {
  const { user } = useUser();
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rerunStarted, setRerunStarted] = useState(false);
  const review = work.aiPeerReview;
  const reviewId = review?.id ?? null;
  const unifiedDocumentId = review?.unifiedDocumentId ?? work.unifiedDocumentId ?? null;

  const run = useCallback(
    async (key: string, action: () => Promise<void>) => {
      setPending(key);
      setError(null);
      try {
        await action();
        router.refresh();
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'That did not work. Try again.');
        return false;
      } finally {
        setPending(null);
      }
    },
    [router]
  );

  const isEditor = isHubEditorOrModerator(user);
  const isAuthor =
    !!user &&
    (isWorkAuthor(work.authors, user.authorProfile?.id) || work.createdByUserId === user.id);

  if (!review?.editorFlowEnabled || reviewId === null || unifiedDocumentId === null) return null;
  if (!isEditor && !isAuthor) return null;

  return {
    canEditPoints: isEditor,
    canEditFacts: isEditor || isAuthor,
    canOpenBounty: canManageBounties(user),
    pending,
    error,
    changePoint: (itemId, change) =>
      run(`point-${itemId}`, () => AiPeerReviewService.updatePoint(itemId, change)),
    finish: () => run('finish', () => AiPeerReviewService.finish(reviewId)),
    reopen: () => run('reopen', () => AiPeerReviewService.reopen(reviewId)),
    editFact: (label, value) =>
      run(`fact-${label}`, () => AiPeerReviewService.editFact(reviewId, label, value)),
    rerun: () =>
      run('rerun', () => AiPeerReviewService.rerun(unifiedDocumentId, review.grantId)).then(
        (ok) => ok && setRerunStarted(true)
      ),
    rerunStarted,
  };
}
