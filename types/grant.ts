import { Currency, ID } from './root';
import { createTransformer } from './transformer';
import { AuthorProfile, transformAuthorProfile } from './authorProfile';
import { Contact, transformContact } from './note';
import { transformApplication, type Application } from './funding';
import { isOpenBeforeDeadline } from '@/utils/date';

export type GrantStatus = 'OPEN' | 'CLOSED' | 'PENDING' | 'DECLINED' | 'COMPLETED';

export type FundingMechanism = 'FUNDING' | 'AWARD';

export function parseFundingMechanism(raw: unknown): FundingMechanism {
  return raw === 'AWARD' ? 'AWARD' : 'FUNDING';
}

export type GrantApplicationVisibility = 'OPTIONAL' | 'PRIVATE' | 'PUBLIC';

export const GRANT_IMAGE_FALLBACK_GRADIENT =
  'radial-gradient(ellipse at 25% 35%, rgba(251,146,60,0.55) 0%, transparent 50%), ' +
  'linear-gradient(135deg, #1a1a2e 0%, #0f3460 100%)';

export interface GrantAmount {
  usd: number;
  rsc: number;
  formatted: string;
}

export type FundingPoolStatus = 'OPEN' | 'CLOSED';

export interface FundingPoolAmount {
  usd: number;
  rsc: number;
}

/** One community contributor to a funding pool, ranked by total given. */
export interface FundingPoolContributor {
  id: number;
  /** Author profile id, used to link the avatar to the author page. */
  authorProfileId?: number;
  fullName: string;
  profileImage: string;
  totalContribution: FundingPoolAmount;
}

/** A coin whose fees funded the RFP through Donate.gg, biggest giver first. */
export interface DonateGgCoin {
  id: number;
  name: string | null;
  symbol: string | null;
  /** What the RFP got from it; null for a coin that has given to several RFPs. */
  amount: FundingPoolAmount | null;
  /** Hidden by a moderator: only moderators get it, to show it again. */
  hidden: boolean;
}

export type DonateGg = FundingPoolAmount & {
  live: boolean;
  coins: DonateGgCoin[];
  /** What no listed coin accounts for: hidden coins, withheld names, direct gifts. */
  other: FundingPoolAmount;
};

export interface FundingPool {
  id: number;
  status: FundingPoolStatus;
  amountHolding: FundingPoolAmount;
  amountDistributed: FundingPoolAmount;
  amountRaised: FundingPoolAmount;
  /** RSC returned to contributors when a moderator refunded the pool. */
  amountRefunded: FundingPoolAmount;
  /** Partner-reported donations, outside the pool's allocatable balances. */
  donateGg?: DonateGg | null;
  acceptsDaf: boolean;
  dafAmountRaised: FundingPoolUsdAmount;
  dafAmountHolding: FundingPoolUsdAmount;
  dafAmountDistributed: FundingPoolUsdAmount;
  /** Top contributors plus the count of everyone who contributed. */
  contributors: {
    total: number;
    top: FundingPoolContributor[];
  };
}

/** One contributor's share of a pool refund, before it runs. */
export interface FundingPoolRefundLine {
  userId: number;
  fullName: string;
  rscAmount: number;
  rscFee: number;
  dafUsd: number;
}

/** What refunding a pool would return, from the moderator preview endpoint. */
export interface FundingPoolRefundPreview {
  rscAmount: number;
  rscFee: number;
  dafUsd: number;
  contributors: FundingPoolRefundLine[];
}

export function transformFundingPoolRefundPreview(raw: any): FundingPoolRefundPreview {
  return {
    rscAmount: Number(raw?.rsc_amount ?? 0) || 0,
    rscFee: Number(raw?.rsc_fee ?? 0) || 0,
    dafUsd: (Number(raw?.daf_cents ?? 0) || 0) / 100,
    contributors: (raw?.contributors ?? []).map((line: any) => ({
      userId: line.user_id,
      fullName: [line.first_name, line.last_name].filter(Boolean).join(' ').trim(),
      rscAmount: Number(line.rsc_amount ?? 0) || 0,
      rscFee: Number(line.rsc_fee ?? 0) || 0,
      dafUsd: (Number(line.daf_cents ?? 0) || 0) / 100,
    })),
  };
}

export interface FundingPoolUsdAmount {
  usd: number;
}

function parseFundingPoolUsdAmount(raw: unknown): FundingPoolUsdAmount {
  const amount = raw as { usd?: unknown } | null | undefined;
  return { usd: Number(amount?.usd ?? 0) || 0 };
}

function parseFundingPoolAmount(raw: unknown): FundingPoolAmount {
  const amount = raw as { usd?: unknown; rsc?: unknown } | null | undefined;
  return {
    usd: Number(amount?.usd ?? 0) || 0,
    rsc: Number(amount?.rsc ?? 0) || 0,
  };
}

function transformFundingPoolContributor(raw: any): FundingPoolContributor {
  const profile = raw.author_profile ?? {};
  const firstName = profile.first_name ?? raw.first_name ?? '';
  const lastName = profile.last_name ?? raw.last_name ?? '';
  return {
    id: raw.id,
    authorProfileId: profile.id ?? undefined,
    fullName: [firstName, lastName].filter(Boolean).join(' ') || 'Contributor',
    profileImage: profile.profile_image ?? '',
    totalContribution: parseFundingPoolAmount(raw.total_contribution),
  };
}

export function transformFundingPool(raw: any): FundingPool {
  return {
    id: raw.id,
    status: raw.status as FundingPoolStatus,
    amountHolding: parseFundingPoolAmount(raw.amount_holding),
    amountDistributed: parseFundingPoolAmount(raw.amount_distributed),
    amountRaised: parseFundingPoolAmount(raw.amount_raised),
    amountRefunded: parseFundingPoolAmount(raw.amount_refunded),
    donateGg: raw.donate_gg
      ? {
          ...parseFundingPoolAmount(raw.donate_gg),
          live: raw.donate_gg.live === true,
          coins: (raw.donate_gg.coins ?? []).map((coin: any) => ({
            id: coin.id,
            name: coin.name ?? null,
            symbol: coin.symbol ?? null,
            amount: coin.amount ? parseFundingPoolAmount(coin.amount) : null,
            hidden: coin.hidden === true,
          })),
          other: parseFundingPoolAmount(raw.donate_gg.other ?? raw.donate_gg),
        }
      : null,
    acceptsDaf: Boolean(raw.accepts_daf),
    dafAmountRaised: parseFundingPoolUsdAmount(raw.daf_amount_raised),
    dafAmountHolding: parseFundingPoolUsdAmount(raw.daf_amount_holding),
    dafAmountDistributed: parseFundingPoolUsdAmount(raw.daf_amount_distributed),
    // The RFP page ships every contributor and the grant feed each pool's top
    // three; other feeds leave them out.
    contributors: {
      total: raw.contributors?.total ?? 0,
      top: (raw.contributors?.top ?? []).map(transformFundingPoolContributor),
    },
  };
}

/**
 * Whether a grant takes proposals: open, and before its end date if it has
 * one. Feed entries carry no end date, only the server's `isExpired`, so that
 * counts too.
 */
export function isGrantActive(grant: {
  status?: string;
  endDate?: string | null;
  isExpired?: boolean;
}): boolean {
  return !grant.isExpired && isOpenBeforeDeadline(grant);
}

/**
 * Badge total = grant.amount + pool amount_raised when present.
 */
export function getGrantBadgeAmount(grant: {
  amount: Pick<GrantAmount, 'usd' | 'rsc'>;
  fundingPool?: FundingPool | null;
}): { usd: number; rsc: number } {
  const raised = grant.fundingPool?.amountRaised;
  return {
    usd: (grant.amount.usd ?? 0) + (raised?.usd ?? 0),
    rsc: (grant.amount.rsc ?? 0) + (raised?.rsc ?? 0),
  };
}

/** The award an RFP is listed with when its backers, not its funder, put up the money. */
const PLACEHOLDER_AWARD_USD = 1;

/**
 * Whether an RFP raises its money from backers rather than holding a funder's
 * award. No field says so: such an RFP is listed with a placeholder award.
 */
export function isRaisingFunds(grant: { amount: Pick<GrantAmount, 'usd'> }): boolean {
  return (grant.amount.usd ?? 0) <= PLACEHOLDER_AWARD_USD;
}

/**
 * The money an open RFP can still deploy, in dollars: its award, plus what
 * was contributed to its pool, less what the pool has already allocated to
 * proposals. A raising RFP's placeholder award is not money, so its
 * contributions are all it has. Feeds don't say how much of a pool's DAF
 * dollars were allocated, so those count as still there.
 */
export function getAvailableFundingUsd(grant: {
  amount: Pick<GrantAmount, 'usd'>;
  fundingPool?: FundingPool | null;
}): number {
  const pool = grant.fundingPool;
  const contributed = (pool?.amountRaised.usd ?? 0) - (pool?.amountDistributed.usd ?? 0);
  const award = isRaisingFunds(grant) ? 0 : (grant.amount.usd ?? 0);
  return award + Math.max(0, contributed);
}

export function findGrantApplicationIdForPost(
  applications: Application[] | undefined,
  postId: number | string
): number | undefined {
  const numericPostId = Number(postId);
  if (!Number.isFinite(numericPostId)) return undefined;
  return applications?.find((app) => app.preregistrationPostId === numericPostId)?.id;
}

/** The Request for Proposal a notebook draft is answering, as its card draws it. */
export interface SelectedGrantDetails {
  id: string;
  shortTitle: string;
  imageUrl: string;
  fundingAmount: number;
  organization: string;
  applicationVisibility?: GrantApplicationVisibility;
  fundingMechanism: FundingMechanism;
  /** The RFP's own page (`/rfp/<post id>/<slug>`), when whoever picked it knows it. */
  pageHref?: string;
}

export const transformSelectedGrant = createTransformer<any, SelectedGrantDetails>((raw) => ({
  id: raw.id.toString(),
  shortTitle: raw.short_title || raw.title || '',
  imageUrl: raw.image_url || '',
  fundingAmount: raw.amount?.usd ?? 0,
  organization: raw.organization || '',
  applicationVisibility: raw.application_visibility,
  fundingMechanism: parseFundingMechanism(raw.funding_mechanism),
}));

export interface Grant {
  id: ID;
  createdBy: {
    id: ID;
    authorProfile: AuthorProfile;
    firstName: string;
    lastName: string;
  };
  amount: GrantAmount;
  currency: Currency;
  organization: string;
  description: string;
  shortTitle: string;
  status: GrantStatus;
  startDate: string;
  endDate: string;
  contacts: Contact[];
  applicationVisibility: GrantApplicationVisibility;
  fundingMechanism: FundingMechanism;
  acceptsDaf: boolean;
  fundingPool: FundingPool | null;
  applicants?: AuthorProfile[];
  applications?: Application[];
  reviewedBy?: {
    id: ID;
    authorProfile: AuthorProfile;
    firstName: string;
    lastName: string;
  };
  reviewedDate?: string;
  declineReason?: string;
}

export const transformGrant = createTransformer<any, Grant>((raw) => {
  const applications: Application[] | undefined = Array.isArray(raw.applications)
    ? raw.applications.map((application: any) => transformApplication(application))
    : undefined;

  return {
    id: raw.id,
    createdBy: {
      id: raw.created_by.id,
      authorProfile: transformAuthorProfile(raw.created_by.author_profile),
      firstName: raw.created_by.first_name,
      lastName: raw.created_by.last_name,
    },
    amount: {
      usd: raw.amount.usd,
      rsc: raw.amount.rsc,
      formatted: raw.amount.formatted,
    },
    currency: raw.currency as Currency,
    organization: raw.organization,
    description: raw.description,
    shortTitle: raw.short_title || '',
    status: raw.status as GrantStatus,
    startDate: raw.start_date,
    endDate: raw.end_date,
    contacts: Array.isArray(raw.contacts)
      ? raw.contacts.map((contact: any) => transformContact(contact))
      : undefined,
    applicationVisibility: (raw.application_visibility as GrantApplicationVisibility) ?? 'OPTIONAL',
    fundingMechanism: parseFundingMechanism(raw.funding_mechanism),
    acceptsDaf: Boolean(raw.accepts_daf),
    fundingPool: raw.funding_pool ? transformFundingPool(raw.funding_pool) : null,
    applications,
    applicants: applications?.map((application) => application.profile),
    reviewedBy: raw.reviewed_by
      ? {
          id: raw.reviewed_by.id,
          authorProfile: transformAuthorProfile(raw.reviewed_by.author_profile),
          firstName: raw.reviewed_by.first_name,
          lastName: raw.reviewed_by.last_name,
        }
      : undefined,
    reviewedDate: raw.reviewed_date ?? undefined,
    declineReason: raw.decline_reason ?? undefined,
  };
});
