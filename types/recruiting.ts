/**
 * Scientist Finder: the ranked list of researchers one recruiting chat
 * builds (`/api/research_ai/recruiting/chats/<id>/list/`).
 *
 * The chat itself runs on the assistant's chat engine and keeps the raw
 * shapes in `types/agentChat.ts`; its representation adds a `list` summary
 * (read with {@link readListSummary}) that says whether a list exists and
 * which version it is at.
 */

import type { AgentChat, ChatExecution } from './agentChat';
import { createTransformer, type BaseTransformed } from './transformer';

// ---- wire shapes ----

export interface RecruitingListSummaryApi {
  version: number;
  updated_date: string | null;
  count: number;
}

export interface RecruitingPaperApi {
  title: string;
  year: number | null;
  venue: string;
  url: string;
}

export interface RecruitingPersonApi {
  rank: number | null;
  openalex_id: string;
  name: string;
  institution: string;
  country: string;
  reason: string | null;
  orcid: string;
  orcid_url: string;
  openalex_url: string;
  h_index: number | null;
  works_count: number | null;
  cited_by_count: number | null;
  key_papers: RecruitingPaperApi[];
  matched_papers_count: number;
  email?: string;
  email_source_url?: string;
  email_status?: string;
}

export interface RecruitingRemovedPersonApi {
  openalex_id: string;
  name: string;
  removed_date: string | null;
}

export interface RecruitingListApi extends RecruitingListSummaryApi {
  conversation_id: number;
  people: RecruitingPersonApi[];
  removed: RecruitingRemovedPersonApi[];
}

/** A recruiting chat as the API returns it: the assistant's chat plus its list summary. */
export interface RecruitingChatApi extends AgentChat {
  list?: RecruitingListSummaryApi | null;
}

// ---- models ----

export interface RecruitingListSummary {
  /** Bumped by every change; 0 while the chat has no list. */
  version: number;
  updatedDate: string | null;
  count: number;
}

export interface RecruitingPaper {
  title: string;
  year: number | null;
  venue: string;
  /** Empty when the paper has no link. */
  url: string;
}

export interface RecruitingPerson {
  rank: number | null;
  openalexId: string;
  name: string;
  institution: string;
  /** ISO country code, or empty. */
  country: string;
  reason: string | null;
  orcid: string;
  /** Empty without an ORCID. */
  orcidUrl: string;
  openalexUrl: string;
  hIndex: number | null;
  worksCount: number | null;
  citedByCount: number | null;
  /** Up to three of the person's papers that matched the search. */
  keyPapers: RecruitingPaper[];
  /** Every paper of theirs that matched, of which `keyPapers` are the first. */
  matchedPapersCount: number;
  /** Set once an email lookup found one; empty otherwise. */
  email: string;
  /** The public page the address was found on; empty without one. */
  emailSourceUrl: string;
  emailStatus: RecruitingEmailStatus;
}

/**
 * Where the person's email lookup stands: never asked (`none`), running in
 * the background (`searching`), or finished either way.
 */
export type RecruitingEmailStatus = 'none' | 'searching' | 'found' | 'not_found';

const EMAIL_STATUSES: ReadonlySet<string> = new Set<RecruitingEmailStatus>([
  'none',
  'searching',
  'found',
  'not_found',
]);

export interface RecruitingRemovedPerson {
  openalexId: string;
  name: string;
  removedDate: string | null;
}

export interface RecruitingList extends RecruitingListSummary {
  conversationId: number;
  /** Best fit first. */
  people: RecruitingPerson[];
  /** People the user removed by hand; the agent cannot add them back. */
  removed: RecruitingRemovedPerson[];
}

export type TransformedRecruitingListSummary = RecruitingListSummary &
  BaseTransformed<RecruitingListSummaryApi>;
export type TransformedRecruitingPerson = RecruitingPerson & BaseTransformed<RecruitingPersonApi>;
export type TransformedRecruitingList = Omit<RecruitingList, 'people'> & {
  people: TransformedRecruitingPerson[];
} & BaseTransformed<RecruitingListApi>;

// ---- transformers ----

const nonNegativeInt = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;

export const transformRecruitingListSummary = createTransformer<
  RecruitingListSummaryApi,
  RecruitingListSummary
>((raw) => ({
  version: nonNegativeInt(raw?.version) ?? 0,
  updatedDate: raw?.updated_date ?? null,
  count: nonNegativeInt(raw?.count) ?? 0,
}));

const transformRecruitingPaper = (raw: RecruitingPaperApi): RecruitingPaper => ({
  title: raw?.title ?? '',
  year: nonNegativeInt(raw?.year),
  venue: raw?.venue ?? '',
  url: raw?.url ?? '',
});

export const transformRecruitingPerson = createTransformer<RecruitingPersonApi, RecruitingPerson>(
  (raw) => ({
    rank: nonNegativeInt(raw.rank),
    openalexId: raw.openalex_id,
    name: raw.name || raw.openalex_id,
    institution: raw.institution ?? '',
    country: raw.country ?? '',
    reason: raw.reason ?? null,
    orcid: raw.orcid ?? '',
    orcidUrl: raw.orcid_url ?? '',
    openalexUrl: raw.openalex_url ?? '',
    hIndex: nonNegativeInt(raw.h_index),
    worksCount: nonNegativeInt(raw.works_count),
    citedByCount: nonNegativeInt(raw.cited_by_count),
    keyPapers: (raw.key_papers ?? []).map(transformRecruitingPaper),
    matchedPapersCount: nonNegativeInt(raw.matched_papers_count) ?? 0,
    email: raw.email ?? '',
    emailSourceUrl: raw.email_source_url ?? '',
    // A status this client does not know is treated as never asked.
    emailStatus:
      typeof raw.email_status === 'string' && EMAIL_STATUSES.has(raw.email_status)
        ? (raw.email_status as RecruitingEmailStatus)
        : 'none',
  })
);

export const transformRecruitingList = createTransformer<
  RecruitingListApi,
  Omit<TransformedRecruitingList, 'raw'>
>((raw) => ({
  conversationId: raw.conversation_id,
  version: nonNegativeInt(raw.version) ?? 0,
  updatedDate: raw.updated_date ?? null,
  count: nonNegativeInt(raw.count) ?? 0,
  people: (raw.people ?? []).map(transformRecruitingPerson),
  removed: (raw.removed ?? []).map((person) => ({
    openalexId: person.openalex_id,
    name: person.name,
    removedDate: person.removed_date ?? null,
  })),
}));

// ---- reading the chat ----

/** The list summary a recruiting chat's representation carries; null without one. */
export function readListSummary(chat: AgentChat | null): TransformedRecruitingListSummary | null {
  const raw = (chat as RecruitingChatApi | null)?.list;
  return raw ? transformRecruitingListSummary(raw) : null;
}

/**
 * The newest list version any `set_list` call in these turns reports, or 0.
 * Running turns' activity arrives before the chat's own summary is re-read,
 * so this can be ahead of {@link readListSummary}.
 */
export function latestActivityListVersion(executions: readonly ChatExecution[]): number {
  let newest = 0;
  for (const execution of executions) {
    for (const item of execution.activity ?? []) {
      if (item.type !== 'tool_call') continue;
      const version = nonNegativeInt(item.list_version);
      if (version != null && version > newest) newest = version;
    }
  }
  return newest;
}

// ---- access and onboarding ----
//
// `/api/research_ai/recruiting/access/` says whether the signed-in account can
// use Scientist Finder now, must onboard first, or cannot use it yet; onboarding
// (`.../onboarding/`) answers with the same shape.

/** The `code` a refused recruiting request (403) carries. */
export const RECRUITING_REFUSAL_CODES = {
  /** Signed in and allowed to onboard, but has not yet. */
  onboardingRequired: 'recruiting_onboarding_required',
  /** This account cannot use Scientist Finder yet. */
  unavailable: 'recruiting_unavailable',
} as const;

export type RecruitingAccessStatus = 'ready' | 'needs_onboarding' | 'unavailable';

export interface RecruitingProfileApi {
  company: string;
  hiring_focus: string;
  onboarded_date: string;
}

export interface RecruitingPlanApi {
  extended: boolean;
  pass_expires_at: string | null;
  pass_price_usd: number;
  pass_days: number;
}

export interface RecruitingAccessApi {
  status: string;
  profile: RecruitingProfileApi | null;
  plan?: RecruitingPlanApi | null;
}

/**
 * The pass: one payment for a number of days, not renewed. The public landing
 * page makes no API calls and shows these; everywhere else reads them from
 * `access/`'s `plan`. They must match the backend's `PASS_PRICE_USD` and
 * `PASS_DAYS` in `research_ai/services/recruiting_chat/pass_service.py`
 * (served as `plan.pass_price_usd` and `plan.pass_days`).
 */
export const RECRUITING_PASS_PRICE_USD = 50;
export const RECRUITING_PASS_DAYS = 30;

/** The `code` a request refused for want of the pass (403) carries. */
export const RECRUITING_PASS_REQUIRED_CODE = 'recruiting_pass_required';

/** The `code` a lookup refused because too many are already running (429) carries. */
export const RECRUITING_EMAIL_LOOKUP_BUSY_CODE = 'email_lookup_busy';

export interface RecruitingPlan {
  /**
   * On the larger daily AI budget, with email lookup. True with a pass, and
   * also without one (staff, or granted by hand).
   */
  extended: boolean;
  /** When the pass ends; null without one. */
  passExpiresAt: string | null;
  passPriceUsd: number;
  passDays: number;
}

export interface RecruitingProfile {
  company: string;
  hiringFocus: string;
  onboardedDate: string | null;
}

export interface RecruitingAccess {
  status: RecruitingAccessStatus;
  /** Set once the account has onboarded. */
  profile: RecruitingProfile | null;
  /** Null when the response has none. */
  plan: RecruitingPlan | null;
}

export type TransformedRecruitingAccess = RecruitingAccess & BaseTransformed<RecruitingAccessApi>;

/** What the onboarding screen sends. */
export interface RecruitingOnboardingInput {
  company: string;
  hiringFocus: string;
  acceptTerms: boolean;
}

/** The longest values the server accepts. */
export const RECRUITING_ONBOARDING_LIMITS = { company: 200, hiringFocus: 500 } as const;

const ACCESS_STATUSES: ReadonlySet<string> = new Set<RecruitingAccessStatus>([
  'ready',
  'needs_onboarding',
  'unavailable',
]);

export const transformRecruitingAccess = createTransformer<RecruitingAccessApi, RecruitingAccess>(
  (raw) => ({
    // A status this client does not know is treated as no access.
    status: ACCESS_STATUSES.has(raw?.status)
      ? (raw.status as RecruitingAccessStatus)
      : 'unavailable',
    profile: raw?.profile
      ? {
          company: raw.profile.company ?? '',
          hiringFocus: raw.profile.hiring_focus ?? '',
          onboardedDate: raw.profile.onboarded_date ?? null,
        }
      : null,
    plan: raw?.plan ? transformRecruitingPlan(raw.plan) : null,
  })
);

const positiveNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;

function transformRecruitingPlan(raw: RecruitingPlanApi): RecruitingPlan {
  return {
    extended: raw.extended === true,
    passExpiresAt: typeof raw.pass_expires_at === 'string' ? raw.pass_expires_at : null,
    passPriceUsd: positiveNumber(raw.pass_price_usd) ?? RECRUITING_PASS_PRICE_USD,
    passDays: positiveNumber(raw.pass_days) ?? RECRUITING_PASS_DAYS,
  };
}

/** What `pass/checkout/` answers: the Stripe-hosted page to send the browser to. */
export interface RecruitingCheckoutApi {
  checkout_url: string;
}
