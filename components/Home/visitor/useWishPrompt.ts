'use client';

import { useId, useRef, useState, type RefObject } from 'react';
import type { HandOffChoices } from '@/components/AIMode/promptHandoff';
import { useHomeAnalytics } from '../homeAnalytics';
import { useDraftItSubmit } from '../useDraftItSubmit';
import { useRotatingExample } from '../useRotatingExample';
import { LONGEST, PROMPT, type Side } from './content';

export interface WishPrompt {
  readonly id: string;
  readonly field: RefObject<HTMLTextAreaElement | null>;
  /** An example, typed out where the visitor's words go. */
  readonly placeholder: string;
  /** Whether the button was pressed before anything was written. */
  readonly asking: boolean;
  /** Whether the field has the focus. */
  readonly writing: boolean;
  /** Whether the workspace is opening. */
  readonly sending: boolean;
  readonly write: (text: string) => void;
  readonly submit: () => void;
  readonly onFocus: () => void;
  readonly onBlur: () => void;
}

/**
 * How the prompt behaves: typing, sending, and sending too early. Sending opens
 * the workspace, where the whole sentence goes out as the first message of a new
 * RFP draft, or for a scientist a proposal; a visitor signs in there first.
 */
export function useWishPrompt({
  side,
  wish,
  onWish,
  choices,
}: {
  readonly side: Side;
  readonly wish: string;
  readonly onWish: (wish: string) => void;
  /** A scientist's ORCID and privacy, sent with the words. */
  readonly choices?: HandOffChoices;
}): WishPrompt {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const started = useRef(false);
  const [asking, setAsking] = useState(false);
  const [writing, setWriting] = useState(false);
  const { placeholder, stop } = useRotatingExample(PROMPT[side].ideas);
  const { sending, submit } = useDraftItSubmit(side);
  const analytics = useHomeAnalytics();

  return {
    id,
    field,
    placeholder: placeholder.replace('▍', ''),
    asking,
    writing,
    sending,
    write: (text) => {
      onWish(text.replace(/\s+/g, ' ').slice(0, LONGEST));
      if (!text.trim()) return;
      setAsking(false);
      if (started.current) return;
      started.current = true;
      analytics.promptStarted();
    },
    submit: () => {
      if (sending) return;
      const typed = wish.trim();
      if (!typed) {
        setAsking(true);
        analytics.promptEmpty();
        field.current?.focus({ preventScroll: true });
        return;
      }
      analytics.promptSubmitted(typed, side === 'fund' ? 'funders' : 'scientists');
      submit(`${PROMPT[side].start} ${typed}`, side === 'need_funding' ? choices : undefined);
    },
    onFocus: () => {
      stop();
      setWriting(true);
    },
    onBlur: () => setWriting(false),
  };
}
