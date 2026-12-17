import type { Work } from '@/types/work';
import { isGrantActive, type Grant } from '@/types/grant';
import config from './rfp.config.json';
import { menuWork, rfpProposals, type RfpProposal } from '@/components/RfpLanding/liveRfp';
import type { ProposalsTheme } from '@/components/RfpLanding/proposalsTheme';
import type { RfpTabsTheme } from '@/components/RfpLanding/tabs/theme';
import { DISCUSSION_TAB, type RfpTabsConfig } from '@/components/RfpLanding/tabs/tabs';

/**
 * The literature-audit RFP: which ResearchHub post it is, and the figures the
 * page shows, read from that post's grant. It follows /consciousness
 * (`app/consciousness/data/rfp.ts`), with its own post and terms.
 *
 * Post ids differ between environments, so the id is picked per environment:
 * - production deploys use `productionPostId` in `rfp.config.json`, which
 *   `next.config.js` also reads to send /rfp/<id>/<slug> here;
 * - anywhere else, `AUDIT_RFP_POST_ID` names one, and `?rfp=<post id>`
 *   previews any.
 * With none, the page shows an empty pool and its buttons only explain.
 */
export function rfpPostId(preview?: string | string[]): number | null {
  const isProductionDeploy = process.env.VERCEL_ENV === 'production';
  if (!isProductionDeploy && typeof preview === 'string' && /^\d+$/.test(preview)) {
    return Number(preview);
  }
  const fromEnv = Number(process.env.AUDIT_RFP_POST_ID);
  if (Number.isInteger(fromEnv) && fromEnv > 0) return fromEnv;
  return isProductionDeploy ? config.productionPostId : null;
}

/**
 * The page's tabs once its RFP is loaded: the call, the discussion (the RFP
 * post's comments), the proposals and, on phones, the activity, each at its
 * own address under /audit.
 */
export const TABS: RfpTabsConfig = { base: '/audit', discussion: DISCUSSION_TAB };

/**
 * The campaign's own terms, which the grant does not hold.
 *
 * The $100k goal was set on the 2026-11-20 call. No tax line: applicants
 * are unlikely to be at a nonprofit institution, so the page does not claim
 * contributions are tax deductible (both fields stay null). The date and
 * award range are still placeholders.
 */
export const CAMPAIGN: {
  goalUsd: number;
  goalBy: string;
  awardRangeLabel: string;
  taxDeductibleLine: string | null;
  taxDeductibleNote: string | null;
} = {
  goalUsd: 100_000,
  goalBy: '2027-01-31',
  awardRangeLabel: '$5k – $100k',
  taxDeductibleLine: null,
  taxDeductibleNote: null,
};

export interface Backer {
  id: number;
  name: string;
  amountUsd: number;
  /** Their ResearchHub avatar; null draws the app's generated one. */
  avatarUrl: string | null;
  /** Their author profile, for the avatar's link. */
  authorId?: number;
}

export type RfpStatus = 'OPEN' | 'PENDING' | 'CLOSED';

/** Everything the page shows about the RFP and its pool. */
export interface RfpView {
  /** Null when no RFP is configured or it failed to load. */
  grantId: number | null;
  /** The RFP's own page, kept reachable with `?view=rfp`. */
  rfpHref: string | null;
  /** The RFP post, trimmed for the hero's menu. Null when no RFP is loaded. */
  menuWork: Work | null;
  raisedUsd: number;
  goalUsd: number;
  /** Phase 1's end date, ISO. */
  goalBy: string;
  /** Everyone who has added to the pool. */
  backerCount: number;
  /** The top backers by amount, largest first (the API sends the top few). */
  backers: Backer[];
  /** Already paid out to funded proposals. */
  distributedUsd: number;
  /** Proposals submitted to the RFP (its grant's applications). */
  proposalCount: number;
  /** Those proposals, newest first. */
  proposals: RfpProposal[];
  status: RfpStatus;
  /** The proposal deadline as an ISO date, or null for rolling review. */
  deadline: string | null;
  awardRangeLabel: string;
}

/** The page's figures from the RFP post (`PostService.get`), or an empty pool. */
export function rfpView(work: Work | null): RfpView {
  const grant: Grant | undefined = work?.grant;
  const pool = grant?.fundingPool ?? null;
  const top = pool?.contributors.top ?? [];
  let status: RfpStatus = 'PENDING';
  if (grant && grant.status !== 'PENDING') status = isGrantActive(grant) ? 'OPEN' : 'CLOSED';
  return {
    grantId: grant?.id != null ? Number(grant.id) : null,
    rfpHref: work && grant ? `/rfp/${work.id}/${work.slug}?view=rfp` : null,
    menuWork: work && grant ? menuWork(work) : null,
    raisedUsd: pool?.amountRaised.usd ?? 0,
    goalUsd: CAMPAIGN.goalUsd,
    goalBy: CAMPAIGN.goalBy,
    backerCount: pool?.contributors.total ?? 0,
    backers: top.map((c) => ({
      id: c.id,
      name: c.fullName,
      amountUsd: c.totalContribution.usd,
      avatarUrl: c.profileImage || null,
      authorId: c.authorProfileId,
    })),
    distributedUsd: pool?.amountDistributed.usd ?? 0,
    proposalCount: grant?.applications?.length ?? 0,
    proposals: rfpProposals(grant),
    status,
    deadline: grant?.endDate ? grant.endDate.slice(0, 10) : null,
    awardRangeLabel: CAMPAIGN.awardRangeLabel,
  };
}

/** Share of the goal raised, 0–100. */
export function poolPercent(rfp: RfpView): number {
  return rfp.goalUsd > 0 ? Math.min(100, (rfp.raisedUsd / rfp.goalUsd) * 100) : 0;
}

/** "$250,000" */
export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

/** "$250k", for tight spots such as the phone dock. */
export function formatUsdShort(amount: number): string {
  // Hand-rolled: Intl's compact notation differs between Node and browsers,
  // which breaks hydration.
  const short = (n: number) => String(Math.round(n * 10) / 10);
  if (amount >= 1_000_000) return `$${short(amount / 1_000_000)}M`;
  if (amount >= 1_000) return `$${short(amount / 1_000)}k`;
  return `$${Math.round(amount)}`;
}

/** "31 January 2027", in UTC so server and client agree. */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`));
}

export function formatDateShort(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${iso}T00:00:00Z`));
}

/** "Open until 31 March 2027", "Open · rolling review", "Opening soon" or "Closed". */
export function deadlineLabel(rfp: RfpView): string {
  if (rfp.status === 'CLOSED') return 'Closed';
  if (rfp.status === 'PENDING') return 'Opening soon';
  return rfp.deadline ? `Open until ${formatDate(rfp.deadline)}` : 'Open · rolling review';
}

/** Whole days from now to the end of `iso` (UTC), never below zero. */
export function daysLeft(iso: string): number {
  const end = Date.parse(`${iso}T23:59:59Z`);
  return Math.max(0, Math.ceil((end - Date.now()) / 86_400_000));
}

/** Where to talk to the team (Tyler's booking link, as on /give and /consciousness). */
export const TALK_TO_TEAM = {
  bookingUrl: 'https://cal.com/tyler-diorio/15min',
};

/** The proposals pieces (`components/RfpLanding/RfpProposals.tsx`) in the page's proof-sheet colours. */
export const PROPOSALS_THEME: ProposalsTheme = {
  text: 'var(--a-ink)',
  'text-rgb': 'var(--a-ink-rgb)',
  soft: 'var(--a-soft)',
  mute: 'var(--a-mute)',
  line: 'var(--a-line)',
  'line-2': 'var(--a-line-2)',
  accent: 'var(--a-red)',
  'ground-2': 'var(--a-paper-2)',
};

/**
 * The tabs, the activity and the discussion in the proof-sheet colours: paper
 * for the ground, the sheet for panels, the check's blue for the filled
 * button, the red pencil for what is live, and the buttons' squarer corners.
 */
export const TABS_THEME: RfpTabsTheme = {
  ground: 'var(--a-paper)',
  'ground-rgb': 'var(--a-paper-rgb)',
  panel: 'var(--a-sheet)',
  text: 'var(--a-ink)',
  'text-rgb': 'var(--a-ink-rgb)',
  soft: 'var(--a-soft)',
  mute: 'var(--a-mute)',
  line: 'var(--a-line)',
  'line-2': 'var(--a-line-2)',
  accent: 'var(--a-blue)',
  'on-accent': '#fff',
  mark: 'var(--a-red)',
  live: 'var(--a-red)',
  money: 'var(--a-red)',
  proposal: 'var(--a-soft)',
  radius: '6px',
};
