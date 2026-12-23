'use client';

import { useCallback } from 'react';
import { useShareModalContext } from '@/contexts/ShareContext';
import type { ShareAction } from '@/components/modals/ShareModal';
import { TopicPoolService } from '@/services/topicPool.service';
import type { PoolQuestion } from '@/types/topicPool';
import { questionHref } from './format';
import { usePoolCheckout } from './PoolCheckout';

/** Back a question and share it, from any card or page. */
export function usePoolQuestionActions() {
  const pay = usePoolCheckout();
  const { showShareModal } = useShareModalContext();

  const share = useCallback(
    (question: PoolQuestion, action: ShareAction = 'USER_SHARED_DOCUMENT') => {
      showShareModal({
        url: `${window.location.origin}${questionHref(question)}`,
        docTitle: question.title,
        action,
        shouldShowConfetti: action !== 'USER_SHARED_DOCUMENT',
        postText: question.shareText,
        previewImageUrl: question.shareImageUrl,
      });
    },
    [showShareModal]
  );

  /** Opens the checkout at `amountUsd`, then offers to share once it is paid. */
  const pledge = useCallback(
    (question: PoolQuestion, amountUsd: number) =>
      pay({
        fundingPoolId: question.fundingPoolId,
        amountUsd,
        heading: 'Back this question',
        title: question.title,
        note: 'All of it goes to this question. If it can’t be tested, it comes back to you as funding credits.',
        success: 'You’re in. Thank you for backing it.',
        onPaid: async () => {
          // Its post says how many more backers it needs, which just changed.
          const now = await TopicPoolService.getQuestion(question.slug).catch(() => question);
          share(now, 'USER_PLEDGED_QUESTION');
        },
      }),
    [pay, share]
  );

  return { pledge, share };
}
