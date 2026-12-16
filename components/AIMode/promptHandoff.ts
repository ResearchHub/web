import type { FundingIntent } from '@/components/Funding/fundingDirection';

/**
 * A prompt typed somewhere else (the homepage) handed to the workspace's
 * start screen for one side of the money, which sends it as the first
 * message of a new RFP or proposal draft: the same send that creates the
 * note and its chat when it is typed there.
 *
 * Kept in the tab's session storage, not the URL, so the words stay out of
 * links, history and logs, and so they survive the sign-in a signed-out
 * visitor goes through first (a provider's redirect comes back to this tab).
 * Cleared once sent; an old one that was never sent is ignored.
 */
const KEY = 'workspace:prompt';
const MAX_AGE_MS = 30 * 60 * 1000;

interface StoredPrompt {
  readonly text: string;
  readonly at: number;
  /** The start screen it is for; one stored without it is for an RFP's. */
  readonly intent?: FundingIntent;
}

export function handOffPrompt(text: string, intent: FundingIntent = 'fund'): void {
  try {
    const stored: StoredPrompt = { text, at: Date.now(), intent };
    window.sessionStorage.setItem(KEY, JSON.stringify(stored));
  } catch {
    // Storage is unavailable: the start screen opens empty.
  }
}

/**
 * The prompt handed over in this tab to the start screen for `intent`, if one
 * is waiting and still fresh. One for the other side's screen waits for it.
 */
export function readHandedOffPrompt(intent: FundingIntent = 'fund'): string | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw) as Partial<StoredPrompt>;
    const text = typeof stored.text === 'string' ? stored.text.trim() : '';
    const fresh = typeof stored.at === 'number' && Date.now() - stored.at < MAX_AGE_MS;
    if (!text || !fresh) {
      window.sessionStorage.removeItem(KEY);
      return null;
    }
    return (stored.intent ?? 'fund') === intent ? text : null;
  } catch {
    return null;
  }
}

export function clearHandedOffPrompt(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
