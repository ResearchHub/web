import type { FundingIntent } from '@/components/Funding/fundingDirection';

/**
 * A prompt typed somewhere else (the homepage) handed to the workspace's
 * start screen for one side of the money, which sends it as the first
 * message of a new RFP or proposal draft: the same send that creates the
 * note and its chat when it is typed there.
 *
 * Kept in this browser's local storage, not the URL, so the words stay out of
 * links, history and logs, and so they survive the sign-in a signed-out
 * visitor goes through first: a provider's redirect comes back to this tab,
 * but a new email account signs in from its verification link, often in
 * another tab. Cleared once sent; one older than a day (as long as that link
 * brings the sign-up back, see `utils/authReturn.ts`) is ignored.
 */
const KEY = 'workspace:prompt';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** What a scientist chose beside the prompt, for the workspace to carry out with it. */
export interface HandOffChoices {
  /** The proposal's visibility once published; unset, the publishing form's own default. */
  readonly isPublic?: boolean;
  /** Connect their ORCID once they are signed in, before the draft starts. */
  readonly connectOrcid?: boolean;
}

interface StoredPrompt {
  readonly text: string;
  readonly at: number;
  /** The start screen it is for; one stored without it is for an RFP's. */
  readonly intent?: FundingIntent;
  readonly choices?: HandOffChoices;
}

export function handOffPrompt(
  text: string,
  intent: FundingIntent = 'fund',
  choices?: HandOffChoices
): void {
  try {
    const stored: StoredPrompt = { text, at: Date.now(), intent, choices };
    window.localStorage.setItem(KEY, JSON.stringify(stored));
  } catch {
    // Storage is unavailable: the start screen opens empty.
  }
}

/** The stored prompt as it was written, for a screen it was handed to. */
function readStored(intent: FundingIntent): StoredPrompt | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw) as StoredPrompt;
    return (stored.intent ?? 'fund') === intent ? stored : null;
  } catch {
    return null;
  }
}

/** The choices that came with the prompt waiting for `intent`'s start screen, if any. */
export function readHandedOffChoices(intent: FundingIntent = 'fund'): HandOffChoices {
  return readStored(intent)?.choices ?? {};
}

/**
 * ORCID has been asked for: the prompt waits on without that choice, so the
 * way back from ORCID's page sends it rather than asking again.
 */
export function forgetOrcidChoice(intent: FundingIntent = 'fund'): void {
  const stored = readStored(intent);
  if (!stored?.choices?.connectOrcid) return;
  try {
    const next: StoredPrompt = { ...stored, choices: { ...stored.choices, connectOrcid: false } };
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is unavailable: nothing waits to be sent.
  }
}

/**
 * The prompt handed over to the start screen for `intent`, if one
 * is waiting and still fresh. One for the other side's screen waits for it.
 */
export function readHandedOffPrompt(intent: FundingIntent = 'fund'): string | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw) as Partial<StoredPrompt>;
    const text = typeof stored.text === 'string' ? stored.text.trim() : '';
    const fresh = typeof stored.at === 'number' && Date.now() - stored.at < MAX_AGE_MS;
    if (!text || !fresh) {
      window.localStorage.removeItem(KEY);
      return null;
    }
    return (stored.intent ?? 'fund') === intent ? text : null;
  } catch {
    return null;
  }
}

export function clearHandedOffPrompt(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
