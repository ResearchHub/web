import { createTransformer } from './transformer';

/**
 * Prospects found on X, as moderators see them on `/moderators/prospects`:
 * leads (posts in which someone wants research done or shows interest in a
 * research area), the watchlist of accounts whose posts are all read, and the
 * runs of the job that reads X.
 */

/** `wish`: wants a piece of research done. `interest`: shows real interest in an area. */
export type ProspectSignal = 'wish' | 'interest';

export type ProspectLeadStatus = 'new' | 'contacted' | 'dismissed';

/** How a lead was found. `intent` is the phrase search. */
export type ProspectSource = 'watchlist' | 'intent' | 'grok';

export type ProspectAuthorKind =
  | 'funder_or_investor'
  | 'founder_or_executive'
  | 'scientist'
  | 'clinician'
  | 'journalist_or_creator'
  | 'other';

export type ProspectLeadSort = 'score' | 'newest';

export type ProspectXStatus = 'unchecked' | 'found' | 'not_found';

export interface ProspectLeadAuthor {
  username: string;
  name: string;
  bio: string;
  followers: number;
  /** X's verification type, such as `blue`, or `none`. */
  verified: string;
  /** X profile picture; empty for leads saved before it was kept. */
  avatarUrl: string;
}

/** The post a lead quotes or replies to. */
export interface ProspectLeadContext {
  kind: 'quote' | 'reply';
  /** Handle of that post's author, without `@`; empty when unknown. */
  author: string;
  /** Their display name; empty when unknown or saved before it was kept. */
  authorName: string;
  text: string;
}

export interface ProspectLead {
  id: number;
  postId: string;
  url: string;
  text: string;
  context: ProspectLeadContext | null;
  postedAt: string;
  foundAt: string;
  likes: number;
  source: ProspectSource;
  signal: ProspectSignal;
  confidence: 'high' | 'medium';
  researchArea: string;
  summary: string;
  evidenceQuote: string;
  authorKind: ProspectAuthorKind;
  score: number;
  status: ProspectLeadStatus;
  author: ProspectLeadAuthor;
}

/**
 * One author's leads that match the filters, in the list's order: best first,
 * or the post made last first when sorted by newest. Their status is
 * set for all their leads at once.
 */
export interface ProspectPerson {
  /** X handle, without `@`, as their newest lead spells it. */
  username: string;
  /** When any of their leads, matching or not, was last marked contacted. */
  contactedAt: string | null;
  leads: ProspectLead[];
}

export interface ProspectPeoplePage {
  count: number;
  page: number;
  pageSize: number;
  results: ProspectPerson[];
}

/** People to list, by their leads. An unset filter means all. */
export interface ProspectLeadFilters {
  status?: ProspectLeadStatus;
  signal?: ProspectSignal;
  source?: ProspectSource;
  query?: string;
  sort: ProspectLeadSort;
  page: number;
}

/**
 * An account whose posts the job reads. `manual` was added by a moderator,
 * `found` was added after one of its posts became a lead (`foundBy` says which
 * search found it).
 */
export interface ProspectWatchlistAccount {
  id: number;
  handle: string;
  name: string;
  followers: number;
  /** A `ProspectAuthorKind`, or empty when not known. */
  kind: ProspectAuthorKind | '';
  bio: string;
  /**
   * Whether X knows the handle. `unchecked` until it is looked up, just
   * after it is added; `not_found` when mistyped, renamed or suspended,
   * and then it is not read.
   */
  xStatus: ProspectXStatus;
  source: 'found' | 'manual';
  foundBy: 'intent' | 'grok' | '';
  why: string;
  postUrl: string;
  addedAt: string;
}

/** What adding a list of handles did. */
export interface ProspectWatchlistAddResult {
  added: ProspectWatchlistAccount[];
  /** Handles that were on the watchlist already. */
  alreadyListed: string[];
  /** Entries that are not X handles. */
  invalid: string[];
}

/** One run of the job that reads X. */
export interface ProspectRun {
  id: number;
  status: 'running' | 'done' | 'failed';
  trigger: 'schedule' | 'manual';
  includeGrok: boolean;
  startedAt: string;
  finishedAt: string | null;
  postsRead: number;
  postsJudged: number;
  leadsFound: number;
  wishesFound: number;
  accountsAdded: number;
  grokCostUsd: string | null;
  error: string;
}

export interface ProspectRunsState {
  running: ProspectRun | null;
  lastFinished: ProspectRun | null;
}

export const transformProspectLead = createTransformer<any, ProspectLead>((raw) => ({
  id: raw.id,
  postId: raw.post_id ?? '',
  url: raw.url ?? '',
  text: raw.text ?? '',
  context: raw.context
    ? {
        kind: raw.context.kind,
        author: raw.context.author ?? '',
        authorName: raw.context.author_name ?? '',
        text: raw.context.text ?? '',
      }
    : null,
  postedAt: raw.posted_at,
  foundAt: raw.found_at,
  likes: raw.likes ?? 0,
  source: raw.source,
  signal: raw.signal,
  confidence: raw.confidence,
  researchArea: raw.research_area ?? '',
  summary: raw.summary ?? '',
  evidenceQuote: raw.evidence_quote ?? '',
  authorKind: raw.author_kind ?? 'other',
  score: raw.score ?? 0,
  status: raw.status,
  author: {
    username: raw.author?.username ?? '',
    name: raw.author?.name ?? '',
    bio: raw.author?.bio ?? '',
    followers: raw.author?.followers ?? 0,
    verified: raw.author?.verified ?? 'none',
    avatarUrl: raw.author?.avatar_url ?? '',
  },
}));

export const transformProspectPerson = createTransformer<any, ProspectPerson>((raw) => ({
  username: raw.username ?? '',
  contactedAt: raw.contacted_at ?? null,
  leads: (raw.leads ?? []).map(transformProspectLead),
}));

export const transformProspectPeoplePage = (raw: any): ProspectPeoplePage => ({
  count: raw.count ?? 0,
  page: raw.page ?? 1,
  pageSize: raw.page_size ?? 25,
  results: (raw.results ?? []).map(transformProspectPerson),
});

export const transformProspectWatchlistAccount = createTransformer<any, ProspectWatchlistAccount>(
  (raw) => ({
    id: raw.id,
    handle: raw.handle ?? '',
    name: raw.name ?? '',
    followers: raw.followers ?? 0,
    kind: raw.kind ?? '',
    bio: raw.bio ?? '',
    xStatus: raw.x_status ?? 'unchecked',
    source: raw.source,
    foundBy: raw.found_by ?? '',
    why: raw.why ?? '',
    postUrl: raw.post_url ?? '',
    addedAt: raw.added_at,
  })
);

export const transformProspectWatchlistAddResult = (raw: any): ProspectWatchlistAddResult => ({
  added: (raw?.added ?? []).map(transformProspectWatchlistAccount),
  alreadyListed: raw?.already_listed ?? [],
  invalid: raw?.invalid ?? [],
});

export const transformProspectRun = createTransformer<any, ProspectRun>((raw) => ({
  id: raw.id,
  status: raw.status,
  trigger: raw.trigger,
  includeGrok: Boolean(raw.include_grok),
  startedAt: raw.started_at,
  finishedAt: raw.finished_at ?? null,
  postsRead: raw.posts_read ?? 0,
  postsJudged: raw.posts_judged ?? 0,
  leadsFound: raw.leads_found ?? 0,
  wishesFound: raw.wishes_found ?? 0,
  accountsAdded: raw.accounts_added ?? 0,
  grokCostUsd: raw.grok_cost_usd ?? null,
  error: raw.error ?? '',
}));

export const transformProspectRunsState = (raw: any): ProspectRunsState => ({
  running: raw?.running ? transformProspectRun(raw.running) : null,
  lastFinished: raw?.last_finished ? transformProspectRun(raw.last_finished) : null,
});
