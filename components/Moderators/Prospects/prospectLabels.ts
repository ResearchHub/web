import type {
  ProspectAuthorKind,
  ProspectSignal,
  ProspectSource,
  ProspectWatchlistAccount,
} from '@/types/prospect';

export const SIGNAL_LABEL: Record<ProspectSignal, string> = {
  wish: 'Wants research',
  interest: 'Shows interest',
};

export const SOURCE_LABEL: Record<ProspectSource, string> = {
  watchlist: 'Watchlist',
  intent: 'Phrase search',
  grok: 'Grok search',
};

/** How a lead was found, as it reads on a lead. */
export const FOUND_BY_LABEL: Record<ProspectSource, string> = {
  watchlist: 'On the watchlist',
  intent: 'Found by phrase search',
  grok: 'Found by Grok search',
};

/** Plain words for an author kind; `other` has none. */
const AUTHOR_KIND_LABEL: Record<Exclude<ProspectAuthorKind, 'other'>, string> = {
  funder_or_investor: 'Funder or investor',
  founder_or_executive: 'Founder or executive',
  scientist: 'Scientist',
  clinician: 'Clinician',
  journalist_or_creator: 'Journalist or creator',
};

export const authorKindLabel = (kind: string): string | null =>
  AUTHOR_KIND_LABEL[kind as keyof typeof AUTHOR_KIND_LABEL] ?? null;

export const watchlistOriginLabel = (account: ProspectWatchlistAccount): string => {
  if (account.source === 'listed') return 'Starting list';
  if (account.source === 'manual') return 'Added by a moderator';
  if (account.foundBy === 'intent') return 'Found by phrase search';
  if (account.foundBy === 'grok') return 'Found by Grok search';
  return 'Found by search';
};

const trimZero = (value: string) => (value.endsWith('.0') ? value.slice(0, -2) : value);

/** Follower counts as X shows them: 950, 1.2K, 12K, 1.2M. */
export const formatFollowers = (count: number): string => {
  if (count >= 999_500) return `${trimZero((count / 1_000_000).toFixed(1))}M`;
  if (count >= 10_000) return `${Math.round(count / 1_000)}K`;
  if (count >= 1_000) return `${trimZero((count / 1_000).toFixed(1))}K`;
  return String(count);
};

export const xProfileUrl = (handle: string) => `https://x.com/${encodeURIComponent(handle)}`;

/** Links in X data are only followed when they point at X. */
export const isXUrl = (url: string) => /^https:\/\/(x|twitter)\.com\//.test(url);
