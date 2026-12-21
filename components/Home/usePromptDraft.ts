'use client';

import { useState } from 'react';
import type { SelectedGrantDetails } from '@/types/grant';

/** What a prompt box holds before it is sent: the words, and the RFP a proposal answers. */
export interface PromptDraft {
  readonly text: string;
  readonly setText: (text: string) => void;
  readonly grant: SelectedGrantDetails | null;
  readonly setGrant: (grant: SelectedGrantDetails | null) => void;
}

/** Kept by whatever shows the box, so closing the box, or switching sides, loses nothing. */
export function usePromptDraft(): PromptDraft {
  const [text, setText] = useState('');
  const [grant, setGrant] = useState<SelectedGrantDetails | null>(null);
  return { text, setText, grant, setGrant };
}
