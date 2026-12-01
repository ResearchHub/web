/**
 * The brief typed on the landing page, kept until the tool's new-search box
 * takes it. Signing up can pass through an email link in another tab and then
 * onboarding, so it waits in this browser's localStorage, for a day at most.
 */

const STORAGE_KEY = 'rh.recruiting.brief';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** The longest brief the landing page's box takes. */
export const LANDING_BRIEF_MAX_LENGTH = 4000;

interface StoredBrief {
  readonly text: string;
  readonly savedAt: number;
}

/** Keeps `text` for the tool; an empty brief forgets an earlier one. */
export function saveBrief(text: string): void {
  const brief = text.trim().slice(0, LANDING_BRIEF_MAX_LENGTH);
  try {
    if (brief === '') {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }
    const value: StoredBrief = { text: brief, savedAt: Date.now() };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage blocked or full: the tool opens with an empty box.
  }
}

/** The kept brief if it is still fresh, cleared either way; null when none. */
export function takeBrief(): string | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored == null) return null;
    window.localStorage.removeItem(STORAGE_KEY);
    const parsed = JSON.parse(stored) as Partial<StoredBrief> | null;
    const age = Date.now() - (typeof parsed?.savedAt === 'number' ? parsed.savedAt : Number.NaN);
    if (!(age >= 0 && age <= MAX_AGE_MS) || typeof parsed?.text !== 'string') return null;
    return parsed.text.slice(0, LANDING_BRIEF_MAX_LENGTH) || null;
  } catch {
    return null;
  }
}
