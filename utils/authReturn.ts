/**
 * Where to go once a sign-up is finished. Signing in comes back through the
 * sign-in page's `callbackUrl`, but a new email account only signs in when
 * its verification link is opened (`/verify/<key>`), often in another tab,
 * and that page knows nothing of where the sign-up began. The sign-up form
 * saves here the address Google and X would come back to (`AuthContent`), and
 * a flow that wants its sign-ups back can save its own path before sending
 * someone to sign in; the verify page takes it, and the flow's own landing
 * clears it.
 *
 * Kept in this browser's localStorage (shared by its tabs) for a day, and
 * only for same-origin relative paths.
 */

const STORAGE_KEY = 'rh.auth.returnPath';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

interface StoredReturnPath {
  readonly path: string;
  readonly savedAt: number;
}

/** A relative path on this site (`/...`), or null for anything else. */
export function safeRelativePath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null;
  if (value.includes('\\')) return null;
  try {
    const base = 'https://origin.invalid';
    const url = new URL(value, base);
    if (url.origin !== base) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

/**
 * Remember `destination`, a path or a full address on this site, as where a
 * sign-up that starts now should end up.
 */
export function rememberReturnPath(destination: string): void {
  const { origin } = window.location;
  const safe = safeRelativePath(
    destination.startsWith(`${origin}/`) ? destination.slice(origin.length) : destination
  );
  if (safe == null) return;
  try {
    const value: StoredReturnPath = { path: safe, savedAt: Date.now() };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage blocked or full: the sign-up lands on the default page instead.
  }
}

/** Forget the remembered path, e.g. once the flow it was saved for is reached. */
export function clearReturnPath(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** The remembered path if it is still fresh, cleared either way; null when none. */
export function takeReturnPath(): string | null {
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (stored == null) return null;
  clearReturnPath();
  try {
    const parsed = JSON.parse(stored) as Partial<StoredReturnPath> | null;
    const savedAt = typeof parsed?.savedAt === 'number' ? parsed.savedAt : Number.NaN;
    const age = Date.now() - savedAt;
    if (!(age >= 0 && age <= MAX_AGE_MS)) return null;
    return safeRelativePath(parsed?.path);
  } catch {
    return null;
  }
}
