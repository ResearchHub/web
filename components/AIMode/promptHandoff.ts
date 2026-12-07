/**
 * A prompt typed somewhere else (the homepage) handed to the workspace's
 * start screen, which sends it as the first message of a new RFP draft:
 * the same send that creates the note and its chat when it is typed there.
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
}

export function handOffPrompt(text: string): void {
  try {
    const stored: StoredPrompt = { text, at: Date.now() };
    window.sessionStorage.setItem(KEY, JSON.stringify(stored));
  } catch {
    // Storage is unavailable: the start screen opens empty.
  }
}

/** The prompt handed over in this tab, if one is waiting and still fresh. */
export function readHandedOffPrompt(): string | null {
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
    return text;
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
