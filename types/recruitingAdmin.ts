import { createTransformer } from './transformer';

/**
 * Scientist Finder accounts and hand grants, as moderators and hub editors
 * see them on `/moderators/scientist-finder`.
 */

/** How an account gets extended access: staff, a subscription, a pass, or not at all. */
export type RecruitingAccessKind = 'staff' | 'subscription' | 'pass' | 'free';

export interface RecruitingAdminAccount {
  id: number;
  name: string;
  authorId: number | null;
  email: string;
  dateJoined: string;
  firstSeenAt: string | null;
  lastActiveAt: string | null;
  searches: number;
  access: RecruitingAccessKind;
  passExpiresAt: string | null;
  /** A hand grant covers now or later, so there is something to revoke. */
  hasHandGrant: boolean;
  lastGrantedBy: string | null;
}

export interface RecruitingAdminAccountsPage {
  count: number;
  page: number;
  pageSize: number;
  results: RecruitingAdminAccount[];
}

/** A grant waiting for someone to sign up with `email`. */
export interface RecruitingPassInvite {
  id: number;
  email: string;
  days: number;
  createdDate: string;
  createdBy: string | null;
}

export type RecruitingGrantResult =
  | { granted: 'pass'; account: RecruitingAdminAccount }
  | { granted: 'invite'; invite: RecruitingPassInvite };

export const transformRecruitingAdminAccount = createTransformer<any, RecruitingAdminAccount>(
  (raw) => ({
    id: raw.id,
    name: raw.name ?? '',
    authorId: raw.author_id ?? null,
    email: raw.email ?? '',
    dateJoined: raw.date_joined,
    firstSeenAt: raw.first_seen_at ?? null,
    lastActiveAt: raw.last_active_at ?? null,
    searches: raw.searches ?? 0,
    access: raw.access,
    passExpiresAt: raw.pass_expires_at ?? null,
    hasHandGrant: Boolean(raw.has_hand_grant),
    lastGrantedBy: raw.last_granted_by ?? null,
  })
);

export const transformRecruitingAdminAccountsPage = (raw: any): RecruitingAdminAccountsPage => ({
  count: raw.count ?? 0,
  page: raw.page ?? 1,
  pageSize: raw.page_size ?? 50,
  results: (raw.results ?? []).map(transformRecruitingAdminAccount),
});

export const transformRecruitingPassInvite = createTransformer<any, RecruitingPassInvite>(
  (raw) => ({
    id: raw.id,
    email: raw.email,
    days: raw.days,
    createdDate: raw.created_date,
    createdBy: raw.created_by ?? null,
  })
);

export const transformRecruitingGrantResult = (raw: any): RecruitingGrantResult =>
  raw.granted === 'invite'
    ? { granted: 'invite', invite: transformRecruitingPassInvite(raw.invite) }
    : { granted: 'pass', account: transformRecruitingAdminAccount(raw.account) };
