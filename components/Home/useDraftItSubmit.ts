'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { handOffPrompt } from '@/components/AIMode/promptHandoff';
import { newDraftTarget, workspaceHref } from '@/components/AIMode/workspaceUrl';

/** If the workspace has not opened by then, Draft it can be pressed again. */
const RETRY_AFTER_MS = 6000;

/**
 * Draft it, for either of the homepage's prompts: opens the workspace's
 * new-RFP screen with the words handed over, where they go out as the first
 * message. The workspace creates the draft and its chat, exactly as if they
 * had been typed there; a signed-out visitor signs in there first and the
 * words wait for them.
 */
export function useDraftItSubmit() {
  const router = useRouter();
  const [sending, setSending] = useState(false);

  // Normally the page is gone long before this. A navigation that never
  // lands must not leave the button stuck; pressing again only navigates
  // again, since the workspace, not this page, sends the prompt.
  useEffect(() => {
    if (!sending) return;
    const timer = setTimeout(() => setSending(false), RETRY_AFTER_MS);
    return () => clearTimeout(timer);
  }, [sending]);

  const submit = (text: string) => {
    const prompt = text.trim();
    if (sending || !prompt) return;
    setSending(true);
    handOffPrompt(prompt);
    router.push(workspaceHref(newDraftTarget('fund')));
  };

  return { sending, submit };
}
