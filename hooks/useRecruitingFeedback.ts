'use client';

import { useCallback, useState } from 'react';
import { RecruitingChatService } from '@/services/recruitingChat.service';

/**
 * Sends the ResearchHub team a note about Scientist Finder: about one search
 * (`chatId`), or about the tool as a whole.
 */
export function useRecruitingFeedback() {
  const [sending, setSending] = useState(false);

  /** Resolves false when it could not be sent. */
  const send = useCallback(async (comment: string, chatId: number | null): Promise<boolean> => {
    setSending(true);
    try {
      await RecruitingChatService.sendFeedback(comment, chatId);
      return true;
    } catch {
      return false;
    } finally {
      setSending(false);
    }
  }, []);

  return { sending, send };
}
