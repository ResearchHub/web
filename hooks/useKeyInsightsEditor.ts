'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/contexts/UserContext';
import { isWorkAuthor } from '@/components/work/lib/workAuthors';
import {
  AiPeerReviewService,
  type KeyInsightMark,
  type KeyInsightPointChange,
} from '@/services/aiPeerReview.service';
import { ApiError } from '@/services/types/api';
import type { ProposalReview } from '@/types/aiPeerReview';
import type { Work } from '@/types/work';
import { isHubEditorOrModerator } from '@/utils/permissions';

export interface KeyInsightsEditor {
  canEditPoints: boolean;
  canEditFacts: boolean;
  /** The action running now, such as `point-12` or `fact-Runs`; one at a time. */
  pending: string | null;
  error: string | null;
  /** Points removed or restored here, shown at once while the page catches up. */
  pointStates: Record<number, KeyInsightMark>;
  changePoint: (itemId: number, change: KeyInsightPointChange) => void;
  editFact: (label: string, value: string) => void;
}

/** The API's own reason, from `detail` or the first field error. */
function errorMessage(err: unknown): string {
  if (err instanceof ApiError && err.errors) {
    for (const value of Object.values(err.errors)) {
      const first = Array.isArray(value) ? value[0] : value;
      if (typeof first === 'string' && first) return first;
    }
  }
  return err instanceof Error ? err.message : 'That did not work. Try again.';
}

/** The changes made here that the review from the server does not show yet. */
function pendingPointStates(
  review: ProposalReview | null | undefined,
  states: Record<number, KeyInsightMark>
): Record<number, KeyInsightMark> {
  const active = new Set(review?.keyInsight?.items.map((i) => i.id) ?? []);
  const pending: Record<number, KeyInsightMark> = {};
  for (const [id, state] of Object.entries(states)) {
    if (active.has(Number(id)) !== (state === 'clear')) pending[Number(id)] = state;
  }
  return pending;
}

/**
 * The review with the points removed or restored here moved to their new
 * group: removed points go to Removed, restored ones back to their list.
 */
export function withPointStates(
  review: ProposalReview | null | undefined,
  pointStates: Record<number, KeyInsightMark> | undefined,
  openBountyIds: ReadonlySet<number>
): ProposalReview | null | undefined {
  const keyInsight = review?.keyInsight;
  if (!review || !keyInsight || !pointStates || Object.keys(pointStates).length === 0) {
    return review;
  }
  const restored = keyInsight.inactiveItems
    .filter((i) => pointStates[i.id] === 'clear')
    .map((i) => ({
      ...i,
      // One removed while in review goes back to its bounty while that is open.
      state:
        i.bountyId !== null && openBountyIds.has(i.bountyId)
          ? ('in_review' as const)
          : ('clear' as const),
      inactiveReason: null,
      inactiveAt: null,
    }));
  const removed = keyInsight.items
    .filter((i) => pointStates[i.id] === 'removed')
    .map((i) => ({ ...i, state: 'removed' as const }));
  const items = [
    ...keyInsight.items.filter((i) => pointStates[i.id] !== 'removed'),
    ...restored,
  ].sort((a, b) => a.order - b.order || a.id - b.id);
  const inactiveItems = [
    ...removed,
    ...keyInsight.inactiveItems.filter((i) => pointStates[i.id] !== 'clear'),
  ];
  return { ...review, keyInsight: { ...keyInsight, items, inactiveItems } };
}

/**
 * The editor's actions on the key insights, with the editor flow on: hub
 * editors and moderators remove and restore points; they and the proposal's
 * authors edit the facts. Points for people to check are picked in the review
 * bounty form. A removed or restored point moves at once and moves back if the
 * save fails; after each save the page reloads its data in the background.
 */
export function useKeyInsightsEditor(work: Work): KeyInsightsEditor | null {
  const { user } = useUser();
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const review = work.aiPeerReview;
  const reviewId = review?.id ?? null;

  // Points removed or restored here. Each one counts until the page's data from
  // the server shows the same, then it is dropped.
  const [localStates, setLocalStates] = useState<Record<number, KeyInsightMark>>({});
  const pointStates = useMemo(() => pendingPointStates(review, localStates), [review, localStates]);
  useEffect(() => {
    if (Object.keys(pointStates).length < Object.keys(localStates).length) {
      setLocalStates(pointStates);
    }
  }, [pointStates, localStates]);
  const setPointState = (itemId: number, state: KeyInsightMark | null) =>
    setLocalStates((prev) => {
      const next = { ...prev };
      if (state) next[itemId] = state;
      else delete next[itemId];
      return next;
    });

  // One action at a time, also against two clicks in the same tick.
  const isRunning = useRef(false);
  const run = useCallback(
    async (key: string, action: () => Promise<void>) => {
      if (isRunning.current) return false;
      isRunning.current = true;
      setPending(key);
      setError(null);
      try {
        await action();
        router.refresh();
        return true;
      } catch (err) {
        setError(errorMessage(err));
        return false;
      } finally {
        isRunning.current = false;
        setPending(null);
      }
    },
    [router]
  );

  const isEditor = isHubEditorOrModerator(user);
  const isAuthor =
    !!user &&
    (isWorkAuthor(work.authors, user.authorProfile?.id) || work.createdByUserId === user.id);

  if (!review?.editorFlowEnabled || reviewId === null) return null;
  if (!isEditor && !isAuthor) return null;

  return {
    canEditPoints: isEditor,
    canEditFacts: isEditor || isAuthor,
    pending,
    error,
    pointStates,
    changePoint: (itemId, change) => {
      if (!('state' in change)) {
        run(`point-${itemId}`, () => AiPeerReviewService.updatePoint(itemId, change));
        return;
      }
      const before = pointStates[itemId] ?? null;
      run(`point-${itemId}`, async () => {
        setPointState(itemId, change.state);
        try {
          await AiPeerReviewService.updatePoint(itemId, change);
        } catch (err) {
          setPointState(itemId, before);
          throw err;
        }
      });
    },
    editFact: (label, value) =>
      run(`fact-${label}`, () => AiPeerReviewService.editFact(reviewId, label, value)),
  };
}
