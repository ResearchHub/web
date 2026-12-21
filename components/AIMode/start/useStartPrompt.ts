'use client';

import { startTransition, useEffect, useRef, useState, type RefObject } from 'react';
import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { HOME_SIDES } from '@/components/Home/homeCopy';
import { PROMPT_BOX, PROMPT_BOX_GREEN } from '@/components/Home/promptBoxLook';
import { cn } from '@/utils/styles';
import { useAIMode } from '../AIModeContext';
import { clearHandedOffPrompt } from '../promptHandoff';
import type { AIModeChatState } from '../useAIModeChat';
import { newDraftTarget } from '../workspaceUrl';
import { typedAfterStem, withStem } from './startSentence';

interface UseStartPromptOptions {
  readonly state: AIModeChatState;
  /** The start screen is what shows. */
  readonly active: boolean;
  readonly composerRef: RefObject<HTMLTextAreaElement | null>;
}

/**
 * The start screen's prompt: the homepage's, on the chat's own composer. The
 * box starts the sentence for one side of the money, its button says what
 * will be drafted, and the headline above it switches sides. `composer` is
 * what the composer shows and does there, over what it does in a chat.
 */
export function useStartPrompt({ state, active, composerRef }: UseStartPromptOptions) {
  const { intent, draft, setDraft, clearNotice } = state;
  const { target, selectTarget } = useAIMode();
  const side = HOME_SIDES[intent];

  // ---- pressed with nothing typed ----
  // The button is always lit, and asks for words when there are none.
  const [askingForWords, setAskingForWords] = useState(false);

  // ---- sent, its draft on the way ----
  // The words stay in the box until the draft opens: the session clears its
  // own copy at once, which would show the example again in their place.
  const [sent, setSent] = useState('');
  const opening = active && state.messagePending;
  const message = opening ? sent : draft;
  const typed = typedAfterStem(message);

  // ---- switching sides ----
  // What was typed goes along, after the other side's words. A message of its
  // own (an RFP's starter, and what became of it) is no use there: it waits
  // here, and the two trade places on the way back.
  const waitingRef = useRef('');
  const locked = opening || state.startingBlank;
  const switchSide = (next: FundingIntent) => {
    if (next === intent || locked) return;
    const waiting = waitingRef.current;
    const carried = typed != null && waiting === '' ? withStem(next, typed) : null;
    waitingRef.current = carried == null ? draft : '';
    setAskingForWords(false);
    clearNotice();
    // A prompt that waited for a sign-in was for the side it was sent from:
    // it is only words in a box now, and a switch must never send one.
    clearHandedOffPrompt();
    // With the address, which the router changes in a transition too, so the
    // words and the headline change together. The RFP stays in the address:
    // it is still picked on the way back.
    startTransition(() => setDraft(carried ?? waiting));
    selectTarget(newDraftTarget(next, target.kind === 'new' ? target.grantId : undefined));
  };

  useEffect(() => {
    if (active) return;
    setAskingForWords(false);
    waitingRef.current = '';
  }, [active]);

  // A call may ask for something other than a proposal: "letter of intent".
  const documentName = state.rfpGuide?.documentName;
  const action = documentName ? `Draft ${documentName}` : side.action;

  return {
    composer: {
      value: typed ?? message,
      onChange: (text: string) => {
        if (opening) return;
        if (text.trim()) setAskingForWords(false);
        setDraft(typed == null ? text : withStem(intent, text));
      },
      onSendEmpty: () => {
        setAskingForWords(true);
        composerRef.current?.focus();
      },
      stem: typed == null ? undefined : side.stem,
      placeholder: side.examples[0],
      minRows: 2,
      sendLabel: opening ? 'Opening…' : action,
      sendClassName:
        intent === 'need_funding' ? 'bg-emerald-700 text-white hover:bg-emerald-800' : undefined,
      boxClassName: cn(PROMPT_BOX, 'p-2', intent === 'need_funding' && PROMPT_BOX_GREEN),
      // Room for an RFP's starter: the longest runs to 14 lines on a wide
      // screen. A phone stops at ten and a half, the half to say there is more,
      // and a short window sooner: the button stays above the page's foot.
      textClassName:
        'px-3 pt-2 text-[17px] leading-7 tablet:!text-lg tablet:!leading-7 [&_textarea]:max-h-[clamp(112px,100dvh_-_344px,294px)] tablet:[&_textarea]:!max-h-[clamp(112px,88dvh_-_290px,406px)]',
    },
    /** What the box asks for, while it was sent with nothing in it. */
    askFor: askingForWords ? side.empty : null,
    switchSide,
    /** A draft is on its way: the side is settled. */
    locked,
    /** Keeps what is being sent in the box until its draft opens. */
    hold: setSent,
  };
}
