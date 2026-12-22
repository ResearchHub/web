'use client';

import { useCallback, useState } from 'react';
import { usePathname } from 'next/navigation';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import { FeedbackService, type FeedbackInput } from '@/services/feedback.service';

/** Sends feedback about the page it's written on. `send` throws when it doesn't go through. */
export function useFeedback() {
  const pathname = usePathname();
  const [isSending, setIsSending] = useState(false);

  const send = useCallback(
    async (feedback: Pick<FeedbackInput, 'message' | 'email'>) => {
      setIsSending(true);
      try {
        await FeedbackService.send({ ...feedback, page: pathname });
        void AnalyticsService.logEvent(LogEvent.FEEDBACK_SENT, { page: pathname });
      } finally {
        setIsSending(false);
      }
    },
    [pathname]
  );

  return { send, isSending };
}
