import { PostService } from '@/services/post.service';
import { getGrantBadgeAmount, isGrantActive, type Grant } from '@/types/grant';
import type { Work } from '@/types/work';
import { buildWorkUrl } from '@/utils/url';
import landings from './landings.json';

/**
 * The live RFP behind a landing page (`/knots`, and any page built with the
 * `rfp-landing-page` skill): which post it is, how to load it, and the facts
 * a page shows from it. /consciousness and /audit carry their own copies of
 * this in `data/rfp.ts`; new pages use this one.
 */

/**
 * Which ResearchHub post a landing page stands in for. Post ids differ
 * between environments, so the id is picked per environment:
 * - production deploys use `productionPostId`;
 * - anywhere else, `envPostId` (the page's own env variable) names one, and
 *   `?rfp=<post id>` previews any.
 * With none, the page shows a call that opens soon.
 */
export function pickRfpPostId({
  preview,
  envPostId,
  productionPostId,
}: {
  /** The page's `?rfp=` search parameter. */
  preview?: string | string[];
  /** The value of the page's env variable, such as `process.env.KNOTS_RFP_POST_ID`. */
  envPostId: string | undefined;
  productionPostId: number | null;
}): number | null {
  const isProductionDeploy = process.env.VERCEL_ENV === 'production';
  if (!isProductionDeploy && typeof preview === 'string' && /^\d+$/.test(preview)) {
    return Number(preview);
  }
  const fromEnv = Number(envPostId);
  if (Number.isInteger(fromEnv) && fromEnv > 0) return fromEnv;
  return isProductionDeploy ? productionPostId : null;
}

/**
 * The post behind the landing page registered as `slug` in `landings.json`.
 * That file is the one place a page's post is named: `next.config.js` reads
 * it too, to send the RFP's own page (/rfp/<id>/<slug>) to the landing page.
 * Server only: it reads the page's env variable by name.
 */
export function landingRfpPostId(slug: string, preview?: string | string[]): number | null {
  const landing = landings.find((l) => l.slug === slug);
  if (!landing) throw new Error(`No RFP landing page is registered as "${slug}"`);
  return pickRfpPostId({
    preview,
    envPostId: process.env[landing.envVar],
    productionPostId: landing.productionPostId,
  });
}

/**
 * Every registered landing page that has a post in this environment, for
 * the sitemap: the page is listed, and its RFP's own URL (which redirects to
 * it) is not. A page with tabs names its discussion tab's segment.
 */
export function liveLandings(): { slug: string; postId: number; discussion: string | null }[] {
  return landings.flatMap((landing) => {
    const postId = landingRfpPostId(landing.slug);
    const discussion = ('discussion' in landing && landing.discussion) || null;
    return postId == null ? [] : [{ slug: landing.slug, postId, discussion }];
  });
}

export interface LiveRfp {
  work: Work;
  grant: Grant;
}

/**
 * The RFP's post, as the RFP page's own layout loads it. Null when there is
 * no post id, the post has no grant, or it fails to load (a pending RFP is
 * not public yet); the page then renders without live figures.
 */
export async function loadLiveRfp(postId: number | null): Promise<LiveRfp | null> {
  if (postId == null) return null;
  try {
    const work: Work = await PostService.get(String(postId));
    const grant = work.grant;
    if (!grant?.id) return null;
    return { work, grant };
  } catch {
    return null;
  }
}

export interface Backer {
  id: number;
  name: string;
  amountUsd: number;
  /** Their ResearchHub avatar; null draws the app's generated one. */
  avatarUrl: string | null;
  /** Their author profile, for the avatar's link. */
  authorId?: number;
}

/** A proposal sent to the RFP, from its grant's applications. */
export interface RfpProposal {
  /** The application's id. */
  id: number;
  /** The proposal's post. */
  postId: number;
  title: string;
  href: string;
  /** The proposal's cover image, when it has one. */
  imageUrl: string | null;
  /** When it was submitted to the RFP, as the API's ISO time. */
  addedAt: string | null;
  applicant: {
    name: string;
    /** Null draws the app's generated avatar. */
    avatarUrl: string | null;
    authorId?: number;
  };
  /** Null when the proposal does not raise money of its own. */
  raisedUsd: number | null;
  goalUsd: number | null;
  funded: boolean;
}

/**
 * The RFP's proposals, newest first as the API sends them, from the grant
 * the page has already loaded: no request of their own. Applications without
 * a post or a title are left out.
 */
export function rfpProposals(grant: Grant | undefined | null): RfpProposal[] {
  return (grant?.applications ?? []).flatMap((a): RfpProposal[] => {
    const title = a.fundraise?.title?.trim();
    if (!a.preregistrationPostId || !title) return [];
    const f = a.fundraise;
    return [
      {
        id: a.id,
        postId: a.preregistrationPostId,
        title,
        href: buildWorkUrl({
          id: a.preregistrationPostId,
          contentType: 'preregistration',
          slug: a.preregistrationPostSlug,
        }),
        imageUrl: a.preregistrationPostImageUrl ?? null,
        addedAt: a.createdDate ?? null,
        applicant: {
          name: a.profile.fullName,
          avatarUrl: a.profile.profileImage || null,
          authorId: a.profile.id || undefined,
        },
        raisedUsd: f && f.goalAmount.usd > 0 ? f.amountRaised.usd : null,
        goalUsd: f && f.goalAmount.usd > 0 ? f.goalAmount.usd : null,
        funded: f?.status === 'COMPLETED',
      },
    ];
  });
}

export type RfpStatus = 'OPEN' | 'PENDING' | 'CLOSED';

/**
 * Who put up the RFP's amount: the grant's organization, with the picture
 * and profile of the contact named as the organization, else of its author.
 */
export interface Funder {
  name: string;
  /** Null when the author has no picture. */
  logoUrl: string | null;
  /** Their author profile on ResearchHub. */
  profileHref: string | null;
}

/**
 * What a page's admin menu needs to offer "Edit": the RFP's note, and whose
 * RFP it is (its authors and its grant's contacts, by author profile).
 */
export interface RfpEditing {
  noteId: number | null;
  editorProfileIds: number[];
}

/** What a landing page can show from the live RFP. A page adds its own terms. */
export interface LiveRfpView {
  /** Null when no RFP is configured or it failed to load. */
  grantId: number | null;
  /** The RFP's own page, kept reachable with `?view=rfp`. */
  rfpHref: string | null;
  /** Null when no RFP is loaded. */
  editing: RfpEditing | null;
  status: RfpStatus;
  /** The proposal deadline as an ISO date, or null for rolling review. */
  deadline: string | null;
  /** Proposals submitted to the RFP (its grant's applications). */
  proposalCount: number;
  /** Those proposals, newest first. */
  proposals: RfpProposal[];
  /** Null when no RFP is loaded, or it names neither an organization nor an author. */
  funder: Funder | null;
  /** What the funder put up. */
  amountUsd: number;
  /** The funder's amount and what others have added, as the site's own badges total it. */
  totalUsd: number;
  /** What others have added to the RFP's pool. */
  raisedUsd: number;
  /** Already paid out to funded proposals. */
  distributedUsd: number;
  /** Everyone who has added to the pool. */
  backerCount: number;
  /** The top backers by amount, largest first (the API sends the top few). */
  backers: Backer[];
}

/** The page's live figures from the RFP post, or a call that has not opened. */
export function liveRfpView(work: Work | null): LiveRfpView {
  const grant: Grant | undefined = work?.grant;
  const pool = grant?.fundingPool ?? null;
  let status: RfpStatus = 'PENDING';
  if (grant && grant.status !== 'PENDING') status = isGrantActive(grant) ? 'OPEN' : 'CLOSED';
  const organization = grant?.organization?.trim() || '';
  // When one of the grant's contacts is the organization itself (Lost Light's
  // "Athanatos Foundation"), its own profile is the funder's, not the
  // creator's: the creator is often a ResearchHub staffer.
  const orgContact = organization
    ? grant?.contacts?.find(
        (c) => c.authorProfile?.fullName?.trim().toLowerCase() === organization.toLowerCase()
      )?.authorProfile
    : undefined;
  const author = orgContact ?? grant?.createdBy?.authorProfile;
  const funderName = organization || author?.fullName || '';
  const editorProfileIds = [
    ...(work?.authors ?? []).map((a) => a.authorProfile?.id),
    ...(grant?.contacts ?? []).map((c) => c.authorProfile?.id),
  ].filter((id): id is number => typeof id === 'number');
  return {
    grantId: grant?.id != null ? Number(grant.id) : null,
    rfpHref: work && grant ? `/rfp/${work.id}/${work.slug}?view=rfp` : null,
    editing:
      work && grant
        ? { noteId: work.noteId ?? null, editorProfileIds: [...new Set(editorProfileIds)] }
        : null,
    status,
    deadline: grant?.endDate ? grant.endDate.slice(0, 10) : null,
    proposalCount: grant?.applications?.length ?? 0,
    proposals: rfpProposals(grant),
    funder: funderName
      ? {
          name: funderName,
          logoUrl: author?.profileImage || null,
          profileHref: author?.id ? author.profileUrl : null,
        }
      : null,
    amountUsd: grant?.amount?.usd ?? 0,
    totalUsd: grant ? getGrantBadgeAmount(grant).usd : 0,
    raisedUsd: pool?.amountRaised.usd ?? 0,
    distributedUsd: pool?.amountDistributed.usd ?? 0,
    backerCount: pool?.contributors.total ?? 0,
    backers: (pool?.contributors.top ?? []).map((c) => ({
      id: c.id,
      name: c.fullName,
      amountUsd: c.totalContribution.usd,
      avatarUrl: c.profileImage || null,
      authorId: c.authorProfileId,
    })),
  };
}

/** "$250,000" */
export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

/** "$250k", for tight spots such as a phone dock. */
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

/** "Open until 31 March 2027", "Open · no deadline", "Opening soon" or "Closed". */
export function statusLabel(rfp: Pick<LiveRfpView, 'status' | 'deadline'>): string {
  if (rfp.status === 'CLOSED') return 'Closed';
  if (rfp.status === 'PENDING') return 'Opening soon';
  return rfp.deadline ? `Open until ${formatDate(rfp.deadline)}` : 'Open · no deadline';
}

/**
 * The RFP post cut down to what its "More" menu reads (`AdminMenu`, through
 * the RFP page's own `useWorkPermissions` and `useWorkHeaderMenuItems`), so a
 * server page can hand it to the menu without sending the whole post, with
 * every nested `.raw` payload, to the browser a second time.
 */
export function menuWork(work: Work): Work {
  const grant = work.grant;
  const trimmed = {
    id: work.id,
    slug: work.slug,
    title: work.title,
    contentType: work.contentType,
    postType: work.postType,
    noteId: work.noteId ?? null,
    unifiedDocumentId: work.unifiedDocumentId ?? null,
    formats: work.formats ?? [],
    authors: (work.authors ?? []).map((a) => ({
      authorProfile: { id: a.authorProfile?.id },
    })),
    grant: grant
      ? {
          id: grant.id,
          status: grant.status,
          contacts: (grant.contacts ?? []).map((c) => ({
            authorProfile: { id: c.authorProfile?.id },
          })),
          // The moderator refund and DAF refund CSV items need the pool.
          fundingPool: grant.fundingPool
            ? {
                id: grant.fundingPool.id,
                status: grant.fundingPool.status,
                acceptsDaf: grant.fundingPool.acceptsDaf,
                amountHolding: grant.fundingPool.amountHolding,
                dafAmountHolding: grant.fundingPool.dafAmountHolding,
              }
            : undefined,
        }
      : undefined,
  };
  return trimmed as unknown as Work;
}
