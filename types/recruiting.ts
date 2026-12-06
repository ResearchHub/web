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

/** The recruiter's own feedback on one person (`people[].feedback`, and what `PUT …/feedback/` answers). */
export interface RecruitingPersonFeedbackApi {
  verdict?: string | null;
  comment?: string | null;
  updated_date?: string | null;
}

export interface RecruitingPersonApi {
  rank: number | null;
  openalex_id: string;
  name: string;
  institution: string;
  country: string;
  reason: string | null;
  /** Missing on a backend without the refill job: no reason is on its way. */
  reason_pending?: boolean;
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
  linkedin_url?: string;
  linkedin_source_url?: string;
  sector?: string | null;
  first_paper_year?: number | null;
  experience_years?: number | null;
  /** Null when none was given; missing on a backend without feedback. */
  feedback?: RecruitingPersonFeedbackApi | null;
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
  filters?: RecruitingFiltersApi | null;
  filters_from_brief?: string[] | null;
  filters_editable?: boolean;
  /** Missing on a backend without the free limits: the whole list is shown. */
  full_access?: boolean;
  more_people?: boolean;
  /** Missing on a backend without the refill job: none is running. */
  refill?: RecruitingRefillStateApi | null;
}

/** Where the list's refill job stands (`list/`'s `refill`). */
export interface RecruitingRefillStateApi {
  status?: string;
  can_retry?: boolean;
}

export interface RecruitingInstitutionApi {
  id: string;
  name: string;
}

/** The search's saved filters (`list/`'s `filters`, and the body of `PUT filters/`). */
export interface RecruitingFiltersApi {
  countries: string[];
  sectors: string[];
  institutions_include: RecruitingInstitutionApi[];
  institutions_exclude: RecruitingInstitutionApi[];
  published_within_years: number | null;
  experience: string[];
}

/** What `PUT chats/<id>/filters/` answers. */
export interface RecruitingFiltersSaveApi {
  filters: RecruitingFiltersApi;
  filters_from_brief: string[];
  list: RecruitingListSummaryApi;
  refill: string;
}

/** What `POST chats/<id>/refill/` answers. */
export interface RecruitingRefillStartApi {
  refill: string;
  list: RecruitingListSummaryApi;
}

/** One match of `GET institutions/?q=`. */
export interface RecruitingInstitutionMatchApi extends RecruitingInstitutionApi {
  country?: string | null;
  type?: string | null;
}

/** A recruiting chat as the API returns it: the assistant's chat plus its list summary. */
export interface RecruitingChatApi extends AgentChat {
  list?: RecruitingListSummaryApi | null;
  /** Whether the recruiter may write in this chat now; missing means yes. */
  access?: RecruitingChatAccessApi | null;
}

export interface RecruitingChatAccessApi {
  can_send: boolean;
  reason: string | null;
  followups_left: number | null;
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
  /** Why the agent picked them; empty when none was given, or while `reasonPending`. */
  reason: string | null;
  /** Their reason is still being written. */
  reasonPending: boolean;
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
  /** Their LinkedIn profile, set by an email lookup that found one; empty otherwise. */
  linkedinUrl: string;
  /** The page that linked to `linkedinUrl`; empty when a web search result named them. */
  linkedinSourceUrl: string;
  /** Where their current position is; null when unknown. */
  sector: RecruitingSector | null;
  /** Year of their first paper (stray early papers ignored); null when unknown. */
  firstPaperYear: number | null;
  /** Years since that first paper; null when unknown. */
  experienceYears: number | null;
  /** What the recruiter told the team about them; null when nothing. */
  feedback: RecruitingPersonFeedback | null;
}

/** Whether a listed person fits, in the recruiter's eyes. */
export type RecruitingVerdict = 'good_fit' | 'not_a_fit';
const RECRUITING_VERDICTS: readonly RecruitingVerdict[] = ['good_fit', 'not_a_fit'];

/**
 * The recruiter's feedback on one listed person: a verdict, a comment, or
 * both. It goes to the ResearchHub team; the agent never reads it and the
 * list does not change.
 */
export interface RecruitingPersonFeedback {
  verdict: RecruitingVerdict | null;
  comment: string;
}

/** What one save changes of a person's feedback; a part left out stays as it is. */
export type RecruitingPersonFeedbackChange = Partial<RecruitingPersonFeedback>;

/** The longest comment the server takes, on a person or as a note. */
export const RECRUITING_FEEDBACK_MAX_LENGTH = 2000;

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
  /** The rules the search enforces; everyone listed passes them. */
  filters: RecruitingFilters;
  /** Filters whose value the agent set (from the brief or the chat) and the user has not changed since. */
  filtersFromBrief: RecruitingFilterKey[];
  /** Whether this account may change the filters (the pass, staff, or granted by hand). */
  filtersEditable: boolean;
  /**
   * The viewer sees everyone on the list: an extended account, or a list that
   * became full access under one. False on a free account's list, which shows
   * only its top few people.
   */
  fullAccess: boolean;
  /** The list holds people this viewer cannot see. Never how many. */
  morePeople: boolean;
  /** Where the job that refills the list after a filter change stands. */
  refill: RecruitingRefillState;
}

// ---- filters ----

/** Where a person's current position is: a company, a research body of any kind, or neither. */
export type RecruitingSector = 'academia' | 'industry' | 'other';
export const RECRUITING_SECTORS: readonly RecruitingSector[] = ['academia', 'industry', 'other'];

/** Years since the first paper, in the ranges the server accepts. */
export type RecruitingExperienceRange = '0-5' | '6-10' | '11-15' | '16+';
export const RECRUITING_EXPERIENCE_RANGES: readonly RecruitingExperienceRange[] = [
  '0-5',
  '6-10',
  '11-15',
  '16+',
];

/** "Published any paper in the last N years"; null is any time. */
export type RecruitingPublishedWithin = 1 | 2 | 3 | 5;
export const RECRUITING_PUBLISHED_WITHIN: readonly RecruitingPublishedWithin[] = [1, 2, 3, 5];

/** The most institutions each picker takes. */
export const RECRUITING_MAX_INSTITUTIONS = 20;

/** An OpenAlex institution (bare `I…` id) and its display name. */
export interface RecruitingInstitution {
  id: string;
  name: string;
}

export interface RecruitingInstitutionMatch extends RecruitingInstitution {
  /** ISO country code, or empty. */
  country: string;
  /** OpenAlex's institution type (`education`, `company`, ...), or empty. */
  type: string;
}

export interface RecruitingFilters {
  /** ISO 3166-1 alpha-2, upper case; empty is any location. */
  countries: string[];
  sectors: RecruitingSector[];
  /** Only people currently at one of these (or a subsidiary). */
  institutionsInclude: RecruitingInstitution[];
  /** Nobody currently at one of these (or a subsidiary). */
  institutionsExclude: RecruitingInstitution[];
  publishedWithinYears: RecruitingPublishedWithin | null;
  experience: RecruitingExperienceRange[];
}

export type RecruitingFilterKey = keyof RecruitingFilters;

export const EMPTY_RECRUITING_FILTERS: RecruitingFilters = {
  countries: [],
  sectors: [],
  institutionsInclude: [],
  institutionsExclude: [],
  publishedWithinYears: null,
  experience: [],
};

/** The wire key of each filter (`filters_from_brief` names them so). */
const FILTER_WIRE_KEYS: Record<RecruitingFilterKey, keyof RecruitingFiltersApi> = {
  countries: 'countries',
  sectors: 'sectors',
  institutionsInclude: 'institutions_include',
  institutionsExclude: 'institutions_exclude',
  publishedWithinYears: 'published_within_years',
  experience: 'experience',
};

const FILTER_KEYS_BY_WIRE = new Map<string, RecruitingFilterKey>(
  Object.entries(FILTER_WIRE_KEYS).map(([key, wire]) => [wire, key as RecruitingFilterKey])
);

export type RecruitingRefill =
  /** A turn started that refills the list under the new filters. */
  | 'started'
  /** A background job started that refills the list under the new filters; no turn runs. */
  | 'job_started'
  /** There is nobody to look for: the list already holds what the filters leave. */
  | 'not_needed'
  /** Today's AI budget is used up: the list was pruned but not refilled. */
  | 'skipped_budget'
  /** Too many jobs are running for this account: pruned but not refilled. */
  | 'skipped_limit';

const REFILLS: readonly RecruitingRefill[] = [
  'started',
  'job_started',
  'not_needed',
  'skipped_budget',
  'skipped_limit',
];

export type RecruitingRefillStatus = 'idle' | 'running' | 'failed';
const REFILL_STATUSES: readonly RecruitingRefillStatus[] = ['idle', 'running', 'failed'];

export interface RecruitingRefillState {
  status: RecruitingRefillStatus;
  /** The last refill did not finish and may be tried again. */
  canRetry: boolean;
}

/** No job, nothing to try again: what a list without `refill` (an older backend) means. */
export const IDLE_RECRUITING_REFILL: RecruitingRefillState = { status: 'idle', canRetry: false };

export interface RecruitingRefillStart {
  refill: RecruitingRefill;
  list: RecruitingListSummary;
}

export interface RecruitingFiltersSave {
  filters: RecruitingFilters;
  filtersFromBrief: RecruitingFilterKey[];
  list: RecruitingListSummary;
  refill: RecruitingRefill;
}

export type TransformedRecruitingListSummary = RecruitingListSummary &
  BaseTransformed<RecruitingListSummaryApi>;
export type TransformedRecruitingPerson = RecruitingPerson & BaseTransformed<RecruitingPersonApi>;
export type TransformedRecruitingList = Omit<RecruitingList, 'people'> & {
  people: TransformedRecruitingPerson[];
} & BaseTransformed<RecruitingListApi>;
export type TransformedRecruitingFiltersSave = RecruitingFiltersSave &
  BaseTransformed<RecruitingFiltersSaveApi>;
export type TransformedRecruitingRefillStart = RecruitingRefillStart &
  BaseTransformed<RecruitingRefillStartApi>;

// ---- filter options (`GET filter-options/`) ----
//
// The countries the location filter accepts, the shortcuts that fill it in and
// the regions shown by name, served by the backend so the sides cannot drift.

export interface RecruitingFilterOptionsApi {
  countries?: { code?: unknown; name?: unknown }[] | null;
  regions?: { id?: unknown; label?: unknown; countries?: unknown }[] | null;
  /** Absent from servers that name the same regions they offer as shortcuts. */
  named_regions?: { id?: unknown; label?: unknown; countries?: unknown }[] | null;
}

export interface RecruitingCountry {
  /** ISO 3166-1 alpha-2, upper case. */
  code: string;
  /** English name; empty when the server sent none. */
  name: string;
}

export interface RecruitingRegion {
  id: string;
  label: string;
  /** Country codes, upper case. */
  countries: string[];
}

export interface RecruitingFilterOptions {
  /** Every country the filter accepts, in the server's order (by name). */
  countries: RecruitingCountry[];
  /** The rail's shortcuts (a country or a region), in display order. */
  regions: RecruitingRegion[];
  /** Regions shown by name when a filter holds exactly their countries. */
  namedRegions: RecruitingRegion[];
}

export type TransformedRecruitingFilterOptions = RecruitingFilterOptions &
  BaseTransformed<RecruitingFilterOptionsApi>;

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

/** A person's feedback on the wire; null when there is none, or nothing in it. */
export function transformRecruitingPersonFeedback(
  raw: RecruitingPersonFeedbackApi | null | undefined
): RecruitingPersonFeedback | null {
  if (raw == null || typeof raw !== 'object') return null;
  const verdict = oneOf(raw.verdict, RECRUITING_VERDICTS);
  const comment = typeof raw.comment === 'string' ? raw.comment : '';
  return verdict == null && comment === '' ? null : { verdict, comment };
}

export const transformRecruitingPerson = createTransformer<RecruitingPersonApi, RecruitingPerson>(
  (raw) => ({
    rank: nonNegativeInt(raw.rank),
    openalexId: raw.openalex_id,
    name: raw.name || raw.openalex_id,
    institution: raw.institution ?? '',
    country: raw.country ?? '',
    reason: raw.reason ?? null,
    reasonPending: raw.reason_pending === true && !raw.reason,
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
    linkedinUrl: raw.linkedin_url ?? '',
    linkedinSourceUrl: raw.linkedin_source_url ?? '',
    // A status this client does not know is treated as never asked.
    emailStatus:
      typeof raw.email_status === 'string' && EMAIL_STATUSES.has(raw.email_status)
        ? (raw.email_status as RecruitingEmailStatus)
        : 'none',
    sector: oneOf(raw.sector, RECRUITING_SECTORS),
    firstPaperYear: nonNegativeInt(raw.first_paper_year),
    experienceYears: nonNegativeInt(raw.experience_years),
    feedback: transformRecruitingPersonFeedback(raw.feedback),
  })
);

/** `value` when it is one of `allowed`, else null. */
function oneOf<T extends string | number>(value: unknown, allowed: readonly T[]): T | null {
  return allowed.includes(value as T) ? (value as T) : null;
}

/** The values of `values` that are in `allowed`, once each, in the order given. */
function someOf<T extends string>(values: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(values)) return [];
  return Array.from(new Set(values.filter((value): value is T => allowed.includes(value as T))));
}

function transformInstitutions(values: unknown): RecruitingInstitution[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const institutions: RecruitingInstitution[] = [];
  for (const value of values as Partial<RecruitingInstitutionApi>[]) {
    const id = typeof value?.id === 'string' ? value.id.trim() : '';
    if (!id || seen.has(id)) continue;
    seen.add(id);
    institutions.push({ id, name: (typeof value.name === 'string' && value.name) || id });
  }
  return institutions;
}

/** The filters on the wire, read leniently: an unknown value is dropped, a missing key is no filter. */
export function transformRecruitingFilters(
  raw: Partial<RecruitingFiltersApi> | null | undefined
): RecruitingFilters {
  const countries = Array.isArray(raw?.countries)
    ? Array.from(
        new Set(
          raw.countries
            .filter((code): code is string => typeof code === 'string')
            .map((code) => code.trim().toUpperCase())
            .filter((code) => /^[A-Z]{2}$/.test(code))
        )
      )
    : [];
  return {
    countries,
    sectors: someOf(raw?.sectors, RECRUITING_SECTORS),
    institutionsInclude: transformInstitutions(raw?.institutions_include),
    institutionsExclude: transformInstitutions(raw?.institutions_exclude),
    publishedWithinYears: oneOf(raw?.published_within_years, RECRUITING_PUBLISHED_WITHIN),
    experience: someOf(raw?.experience, RECRUITING_EXPERIENCE_RANGES),
  };
}

/** The filters as `PUT filters/` takes them: every key, so the whole set is replaced. */
export function toRecruitingFiltersApi(filters: RecruitingFilters): RecruitingFiltersApi {
  const institutions = (list: RecruitingInstitution[]) =>
    list.map(({ id, name }) => ({ id, name }));
  return {
    countries: [...filters.countries],
    sectors: [...filters.sectors],
    institutions_include: institutions(filters.institutionsInclude),
    institutions_exclude: institutions(filters.institutionsExclude),
    published_within_years: filters.publishedWithinYears,
    experience: [...filters.experience],
  };
}

/** `filters_from_brief`'s wire keys as filter keys; unknown ones are dropped. */
export function transformFilterKeys(raw: unknown): RecruitingFilterKey[] {
  if (!Array.isArray(raw)) return [];
  const keys = new Set<RecruitingFilterKey>();
  for (const wire of raw) {
    const key = typeof wire === 'string' ? FILTER_KEYS_BY_WIRE.get(wire) : undefined;
    if (key) keys.add(key);
  }
  return Array.from(keys);
}

/**
 * What became of a refill. A backend that does not say started a turn (as they
 * all once did); a value this client does not know leaves nothing to wait for,
 * and the list, read again after it, says where its refill stands.
 */
function transformRefill(value: unknown): RecruitingRefill {
  if (typeof value !== 'string' || value === '') return 'started';
  return oneOf(value, REFILLS) ?? 'not_needed';
}

/** The list's refill state, read leniently: missing or unknown is idle. */
function transformRefillState(
  raw: RecruitingRefillStateApi | null | undefined
): RecruitingRefillState {
  return {
    status: oneOf(raw?.status, REFILL_STATUSES) ?? IDLE_RECRUITING_REFILL.status,
    canRetry: raw?.can_retry === true,
  };
}

export const transformRecruitingFiltersSave = createTransformer<
  RecruitingFiltersSaveApi,
  RecruitingFiltersSave
>((raw) => ({
  filters: transformRecruitingFilters(raw?.filters),
  filtersFromBrief: transformFilterKeys(raw?.filters_from_brief),
  list: transformRecruitingListSummary(raw?.list),
  refill: transformRefill(raw?.refill),
}));

export const transformRecruitingRefillStart = createTransformer<
  RecruitingRefillStartApi,
  RecruitingRefillStart
>((raw) => ({
  refill: transformRefill(raw?.refill),
  list: transformRecruitingListSummary(raw?.list),
}));

export function transformRecruitingInstitutionMatch(
  raw: RecruitingInstitutionMatchApi
): RecruitingInstitutionMatch {
  return {
    id: raw.id,
    name: raw.name || raw.id,
    country: typeof raw.country === 'string' ? raw.country.toUpperCase() : '',
    type: typeof raw.type === 'string' ? raw.type : '',
  };
}

/** A country code as the filter stores it, or null for anything else. */
function countryCode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const code = value.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : null;
}

function transformFilterCountries(raw: unknown): RecruitingCountry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const countries: RecruitingCountry[] = [];
  for (const entry of raw as { code?: unknown; name?: unknown }[]) {
    const code = countryCode(entry?.code);
    if (code == null || seen.has(code)) continue;
    seen.add(code);
    countries.push({ code, name: typeof entry.name === 'string' ? entry.name.trim() : '' });
  }
  return countries;
}

function transformFilterRegions(raw: unknown): RecruitingRegion[] {
  if (!Array.isArray(raw)) return [];
  const regions: RecruitingRegion[] = [];
  for (const entry of raw as { id?: unknown; label?: unknown; countries?: unknown }[]) {
    const id = typeof entry?.id === 'string' ? entry.id : '';
    const label = typeof entry?.label === 'string' ? entry.label.trim() : '';
    const codes = Array.isArray(entry?.countries) ? entry.countries.map(countryCode) : [];
    const countries = Array.from(new Set(codes.filter((code): code is string => code != null)));
    // A shortcut with no name or no countries would be a chip that does nothing.
    if (id && label && countries.length > 0) regions.push({ id, label, countries });
  }
  return regions;
}

/** The filter options, read leniently: malformed entries are dropped, a missing list is empty. */
export const transformRecruitingFilterOptions = createTransformer<
  RecruitingFilterOptionsApi,
  RecruitingFilterOptions
>((raw) => ({
  countries: transformFilterCountries(raw?.countries),
  regions: transformFilterRegions(raw?.regions),
  namedRegions: transformFilterRegions(raw?.named_regions ?? raw?.regions),
}));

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
  filters: transformRecruitingFilters(raw.filters),
  filtersFromBrief: transformFilterKeys(raw.filters_from_brief),
  // Without the field the rail is locked; the server enforces it either way.
  filtersEditable: raw.filters_editable === true,
  fullAccess: raw.full_access !== false,
  morePeople: raw.full_access === false && raw.more_people === true,
  refill: transformRefillState(raw.refill),
}));

// ---- reading the chat ----

/** The list summary a recruiting chat's representation carries; null without one. */
export function readListSummary(chat: AgentChat | null): TransformedRecruitingListSummary | null {
  const raw = (chat as RecruitingChatApi | null)?.list;
  return raw ? transformRecruitingListSummary(raw) : null;
}

/**
 * Why a free account may not write in a chat: its follow-ups are used up
 * (`followup_limit`), a pass that opened the list has ended (`pass_ended`),
 * or it has no searches left for an empty chat (`search_limit`).
 */
export type RecruitingSendBlock = 'followup_limit' | 'pass_ended' | 'search_limit';

const SEND_BLOCKS: readonly RecruitingSendBlock[] = [
  'followup_limit',
  'pass_ended',
  'search_limit',
];

export interface RecruitingChatAccess {
  canSend: boolean;
  /** Null when `canSend`, or for a reason this client does not know. */
  reason: RecruitingSendBlock | null;
  /** Follow-up messages left in a free search; null when there is no cap. */
  followupsLeft: number | null;
}

/** May write, no cap: what a chat without `access` (an older backend) means. */
export const OPEN_CHAT_ACCESS: RecruitingChatAccess = {
  canSend: true,
  reason: null,
  followupsLeft: null,
};

/** What a recruiting chat's representation says about writing in it. */
export function readChatAccess(chat: AgentChat | null): RecruitingChatAccess {
  const raw = (chat as RecruitingChatApi | null)?.access;
  if (raw == null || typeof raw !== 'object') return OPEN_CHAT_ACCESS;
  const canSend = raw.can_send !== false;
  return {
    canSend,
    reason: canSend ? null : oneOf(raw.reason, SEND_BLOCKS),
    followupsLeft: nonNegativeInt(raw.followups_left),
  };
}

/** The `code` of a 403 that refuses one message for a free account's limits. */
export const RECRUITING_LIMIT_CODES: Record<RecruitingSendBlock, string> = {
  search_limit: 'recruiting_search_limit',
  followup_limit: 'recruiting_followup_limit',
  pass_ended: 'recruiting_pass_ended',
};

/** The limit a refusal's `code` names, or null for any other code. */
export function sendBlockForCode(code: string | undefined): RecruitingSendBlock | null {
  if (!code) return null;
  return SEND_BLOCKS.find((block) => RECRUITING_LIMIT_CODES[block] === code) ?? null;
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

// ---- access ----
//
// `/api/research_ai/recruiting/access/` says whether the signed-in account can
// use Scientist Finder, and on which plan.

export type RecruitingAccessStatus = 'ready' | 'unavailable';

export interface RecruitingPlanApi {
  extended: boolean;
  pass_expires_at: string | null;
  pass_price_usd: number;
  subscription?: RecruitingSubscriptionApi | null;
  // Missing on a backend without the free limits.
  free_searches?: number | null;
  free_searches_left?: number | null;
  can_start_search?: boolean;
  free_visible_people?: number | null;
  free_followups?: number | null;
}

export interface RecruitingSubscriptionApi {
  status: string;
  cancel_at_period_end: boolean;
  current_period_end: string | null;
}

export interface RecruitingAccessApi {
  status: string;
  plan?: RecruitingPlanApi | null;
}

/**
 * The pass: a subscription, charged every month until it is cancelled. The
 * public landing page makes no API calls and shows this price; everywhere else
 * reads it from `access/`'s `plan`. It must match the backend's
 * `PASS_PRICE_USD` in `research_ai/services/recruiting_chat/pass_service.py`
 * (served as `plan.pass_price_usd`).
 */
export const RECRUITING_PASS_PRICE_USD = 50;

/** The `code` a checkout refused because the account is subscribed (409) carries. */
export const RECRUITING_ALREADY_SUBSCRIBED_CODE = 'recruiting_already_subscribed';

/**
 * A free account's limits, for the public landing page (no API calls) and as
 * the fallback when `plan` does not carry them. They must match the backend's
 * values, served as `plan.free_searches`, `plan.free_visible_people` and
 * `plan.free_followups`.
 */
export const RECRUITING_FREE_SEARCHES = 2;
export const RECRUITING_FREE_VISIBLE_PEOPLE = 5;
export const RECRUITING_FREE_FOLLOWUPS = 3;

/** The `code` a request refused for want of the pass (403) carries. */
export const RECRUITING_PASS_REQUIRED_CODE = 'recruiting_pass_required';

/** The `code` a lookup refused because too many are already running (429) carries. */
export const RECRUITING_EMAIL_LOOKUP_BUSY_CODE = 'email_lookup_busy';

/** The account's subscription, while Stripe may still charge for it. */
export interface RecruitingSubscription {
  /** Stripe's own word for it: `active`, `past_due`, `unpaid`, … */
  status: string;
  /** Cancelled: it ends with the period already paid for instead of renewing. */
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
}

/** The latest charge did not go through, and the user's card needs attention. */
export const paymentFailed = (subscription: RecruitingSubscription): boolean =>
  subscription.status === 'past_due' || subscription.status === 'unpaid';

export interface RecruitingPlan {
  /**
   * On the larger daily AI budget, with email lookup. True with a pass, and
   * also without one (staff, or granted by hand).
   */
  extended: boolean;
  /**
   * When the time already paid for (or granted) ends; null without any. Null
   * too while a renewal is being charged, when the account is still `extended`.
   */
  passExpiresAt: string | null;
  passPriceUsd: number;
  /** Null without one, and for a pass granted by hand. */
  subscription: RecruitingSubscription | null;
  /** Free searches an account gets for its lifetime. */
  freeSearches: number;
  /** Free searches left; null for an extended account (or an older backend). */
  freeSearchesLeft: number | null;
  /** A new search may be started now. True when the backend does not say. */
  canStartSearch: boolean;
  /** People a free account sees on each list. */
  freeVisiblePeople: number;
  /** Follow-up messages a free search allows after its brief. */
  freeFollowups: number;
}

export interface RecruitingAccess {
  status: RecruitingAccessStatus;
  /** Null when the response has none. */
  plan: RecruitingPlan | null;
}

export type TransformedRecruitingAccess = RecruitingAccess & BaseTransformed<RecruitingAccessApi>;

const ACCESS_STATUSES: ReadonlySet<string> = new Set<RecruitingAccessStatus>([
  'ready',
  'unavailable',
]);

export const transformRecruitingAccess = createTransformer<RecruitingAccessApi, RecruitingAccess>(
  (raw) => ({
    // A status this client does not know is treated as no access.
    status: ACCESS_STATUSES.has(raw?.status)
      ? (raw.status as RecruitingAccessStatus)
      : 'unavailable',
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
    subscription: raw.subscription
      ? {
          status: raw.subscription.status ?? '',
          cancelAtPeriodEnd: raw.subscription.cancel_at_period_end === true,
          currentPeriodEnd: raw.subscription.current_period_end ?? null,
        }
      : null,
    freeSearches: nonNegativeInt(raw.free_searches) ?? RECRUITING_FREE_SEARCHES,
    freeSearchesLeft: raw.extended === true ? null : nonNegativeInt(raw.free_searches_left),
    canStartSearch: raw.can_start_search !== false,
    freeVisiblePeople: nonNegativeInt(raw.free_visible_people) ?? RECRUITING_FREE_VISIBLE_PEOPLE,
    freeFollowups: nonNegativeInt(raw.free_followups) ?? RECRUITING_FREE_FOLLOWUPS,
  };
}

/** What `pass/checkout/` answers: the Stripe-hosted page to send the browser to. */
export interface RecruitingCheckoutApi {
  checkout_url: string;
}

/** What `pass/portal/` answers: Stripe's billing page for the account. */
export interface RecruitingPortalApi {
  portal_url: string;
}
