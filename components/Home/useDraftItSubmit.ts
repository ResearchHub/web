'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { handOffPrompt, type HandOffChoices } from '@/components/AIMode/promptHandoff';
import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { handOffRfp } from '@/components/AIMode/rfpHandoff';
import { newDraftTarget, workspaceHref } from '@/components/AIMode/workspaceUrl';
import type { SelectedGrantDetails } from '@/types/grant';

/** If the workspace has not opened by then, Draft it can be pressed again. */
const RETRY_AFTER_MS = 6000;

/**
 * Draft it, for any of the homepage's prompts: opens the workspace's
 * new-RFP screen (or, for a scientist, the new-proposal one) with the words
 * handed over, where they go out as the first message. The workspace creates
 * the draft and its chat, exactly as if they had been typed there; a
 * signed-out visitor signs in there first and the words wait for them.
 * `choices` (a scientist's ORCID and privacy) go with the words, and `grant`
 * (the RFP a proposal answers) opens the workspace with it already picked.
 */
export function useDraftItSubmit(intent: FundingIntent = 'fund') {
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

  const submit = (text: string, choices?: HandOffChoices, grant?: SelectedGrantDetails | null) => {
    const prompt = text.trim();
    if (sending || !prompt) return;
    setSending(true);
    handOffPrompt(prompt, intent, choices);
    if (grant) handOffRfp(grant);
    router.push(workspaceHref(newDraftTarget(intent, grant?.id)));
  };

  return { sending, submit };
}
