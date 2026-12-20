import { createTransformer } from './transformer';

/** An amount in both currencies, each fixed when the money moved. */
export interface ProfileMoney {
  readonly usd: number;
  readonly rsc: number;
}

/** The roles a profile shows beside the name; the server applies the thresholds. */
export interface ProfileRoles {
  /** Gave $1,000 or more, or posted an RFP. */
  readonly isFunder: boolean;
  readonly isEditor: boolean;
  /** More than two of their peer reviews were assessed by the Foundation. */
  readonly isPeerReviewer: boolean;
}

/** What an author has given, published and reviewed, as their profile counts it. */
export interface AuthorProfileSummary {
  /** Proposals they published that anyone can see. */
  readonly proposalsCount: number;
  /** What those proposals raised. */
  readonly raised: ProfileMoney;
  readonly rfpsCount: number;
  /** The RFPs' combined budgets. */
  readonly rfpBudget: ProfileMoney;
  readonly peerReviewsCount: number;
  /** Those of their peer reviews the Foundation's editors assessed. */
  readonly assessedPeerReviewsCount: number;
  /** Their comments, replies and updates, reviews aside. */
  readonly commentsCount: number;
  /**
   * Proposals and RFPs they gave to. Like `giftsCount` and `given`, zero for
   * visitors when the person keeps what they gave private.
   */
  readonly fundedCount: number;
  readonly giftsCount: number;
  readonly given: ProfileMoney;
  readonly roles: ProfileRoles;
  /** Whether visitors see what they gave; the person always does. */
  readonly isFundingGivenPublic: boolean;
}

const toMoney = (raw: any): ProfileMoney => ({
  usd: Number(raw?.usd) || 0,
  rsc: Number(raw?.rsc) || 0,
});

export const transformAuthorProfileSummary = createTransformer<any, AuthorProfileSummary>(
  (raw) => ({
    proposalsCount: raw?.proposals_count ?? 0,
    raised: toMoney(raw?.raised),
    rfpsCount: raw?.rfps_count ?? 0,
    rfpBudget: toMoney(raw?.rfp_budget),
    peerReviewsCount: raw?.peer_reviews_count ?? 0,
    assessedPeerReviewsCount: raw?.assessed_peer_reviews_count ?? 0,
    commentsCount: raw?.comments_count ?? 0,
    fundedCount: raw?.funded_count ?? 0,
    giftsCount: raw?.gifts_count ?? 0,
    given: toMoney(raw?.given),
    roles: {
      isFunder: Boolean(raw?.roles?.is_funder),
      isEditor: Boolean(raw?.roles?.is_editor),
      isPeerReviewer: Boolean(raw?.roles?.is_peer_reviewer),
    },
    isFundingGivenPublic: raw?.is_funding_given_public ?? true,
  })
);

/** One proposal or RFP an author gave to, with everything they gave it. */
export interface FundingGivenRow {
  readonly unifiedDocumentId: number;
  readonly postId: number | null;
  readonly title: string;
  readonly slug: string;
  readonly kind: 'proposal' | 'rfp';
  readonly imageUrl: string | null;
  readonly amount: ProfileMoney;
  readonly contributionsCount: number;
  readonly latestDate: string | null;
}

export const transformFundingGivenRow = createTransformer<any, FundingGivenRow>((raw) => ({
  unifiedDocumentId: raw?.unified_document?.id,
  postId: raw?.post_id ?? null,
  title: raw?.unified_document?.title ?? '',
  slug: raw?.unified_document?.slug ?? '',
  kind: raw?.unified_document?.document_type === 'GRANT' ? 'rfp' : 'proposal',
  imageUrl: raw?.image_url ?? null,
  amount: toMoney(raw?.amount),
  contributionsCount: raw?.contributions_count ?? 0,
  latestDate: raw?.latest_date ?? null,
}));

/** A page of the works an author gave to, largest gift first. */
export interface FundingGivenPage {
  readonly rows: FundingGivenRow[];
  readonly count: number;
  readonly hasMore: boolean;
}
