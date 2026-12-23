import { createTransformer } from './transformer';

/**
 * A funding pool: a topic that is always open. Every round its money is split
 * across the questions people back. Not to be confused with `FundingPool`
 * (types/grant.ts), the money raised by one RFP.
 */

/**
 * Where a question is: collecting its first backers, waiting for a reviewer,
 * sent back or turned down by one, sharing the round's money, paid by a closed
 * round with its studies being picked, under study, or with every result in.
 */
export type PoolQuestionStatus =
  | 'GATHERING'
  | 'IN_REVIEW'
  | 'NEEDS_REWORDING'
  | 'DECLINED'
  | 'IN_ROUND'
  | 'PAID'
  | 'STUDYING'
  | 'ANSWERED';

export type ReviewVerdict = 'APPROVED' | 'NEEDS_REWORDING' | 'DECLINED';
export type StudyAnswer = 'YES' | 'NO';

export interface PoolPerson {
  id: number;
  fullName: string;
  profileImage: string | null;
  headline: string | null;
}

/** Someone who pledged, and how much. */
export interface PoolBacker extends PoolPerson {
  pledgedUsd: number;
  isViewer: boolean;
}

/** One of the places a pool's money comes from. */
export interface PoolSource {
  kind: 'PARTNER' | 'RESEARCHHUB' | 'GIFTS' | 'CARRIED_OVER';
  label: string;
  about: string;
  usd: number;
  /** A partner's logo. */
  imageUrl: string | null;
  /** The people behind it, when it is many small gifts: how many, and a few of them. */
  people: { count: number; sample: PoolPerson[] };
}

export interface QuestionReview {
  reviewer: PoolPerson;
  verdict: ReviewVerdict;
  note: string;
}

/** Why a question is worth asking now, without naming anyone who asked it. */
export interface QuestionSignal {
  /** The claim as it is going round, in nobody's particular words. */
  claim: string;
  /** Where it is going round, such as X, Reddit or podcasts. */
  places: string[];
  /** A search that shows the conversation, rather than one post. */
  searchUrl: string | null;
  /** What evidence there is for the claim today, in a line. */
  evidence: string;
  /** How many people have asked a version of this here already, and since when. */
  askedBefore: { count: number; since: string } | null;
}

/** A scientist's offer to answer a question: how, for how much, and how long it takes. */
export interface QuestionProposal {
  id: number;
  author: PoolPerson;
  title: string;
  plan: string;
  priceUsd: number;
  months: number;
  /** Given to this proposal itself, apart from the question's money. */
  raisedUsd: number;
  isViewer: boolean;
  /** Only its author and moderators see it until a moderator approves it. */
  awaitingApproval: boolean;
  /** The proposal's own page, where it can be funded directly. */
  href: string;
}

/** A proposal that was picked. Its money goes out as it reaches each milestone. */
export interface QuestionStudy {
  id: number;
  author: PoolPerson;
  title: string;
  priceUsd: number;
  months: number;
  payments: { milestone: string; usd: number; paidOn: string | null }[];
  result: { answer: StudyAnswer; summary: string } | null;
}

export interface PoolQuestion {
  id: number;
  slug: string;
  title: string;
  /** Why the asker wants to know, in their words. */
  detail: string;
  pool: {
    slug: string;
    name: string;
    roundNumber: number;
    roundUsd: number;
    closesOn: string;
    sources: PoolSource[];
  };
  /** Null for a question ResearchHub put forward. */
  createdBy: PoolPerson | null;
  /** The post on X it came from, if it did. */
  signal: QuestionSignal | null;
  status: PoolQuestionStatus;
  /** Only its asker and moderators see it until a moderator approves it. */
  awaitingApproval: boolean;
  /** Where money for it is paid in. */
  fundingPoolId: number;
  imageUrl: string;
  shareImageUrl: string;
  /** The post the share dialog starts from, written by the server. */
  shareText: string;
  /** `people` holds the first dozen in the order they pledged, always with the viewer. */
  backers: { count: number; needed: number; people: PoolBacker[] };
  pledgedUsd: number;
  /** What the pool adds: an estimate while the round is open, final once it is paid. */
  matchUsd: number;
  /** Its part of the round's money, 0 to 1. */
  matchShare: number;
  /**
   * What the match is worked out from, so a page can show what an amount would
   * pull in before it is paid. `rootSum` adds the square roots of what each
   * backer gave, up to `personCapUsd`; `countedUsd` adds the same amounts, and
   * `othersWeight` is the weight of every other question in the round. One
   * question gets at most `maxUsd`.
   */
  matchBasis: {
    rootSum: number;
    countedUsd: number;
    othersWeight: number;
    personCapUsd: number;
    maxUsd: number;
  };
  proposals: QuestionProposal[];
  /** False once a study was picked, or while the wording is being changed. */
  takesProposals: boolean;
  rolledOverFrom: number | null;
  review: QuestionReview | null;
  check: { how: string; yesIf: string; noIf: string } | null;
  /** One question can pay for several. */
  studies: QuestionStudy[];
  viewer: { isAuthor: boolean; pledgedUsd: number };
}

/** One turn of a pool: its money is split on the day it closes, and the next opens the day after. */
export interface PoolRound {
  number: number;
  status: 'PAID' | 'OPEN' | 'UPCOMING';
  opensOn: string;
  closesOn: string;
  /** What it paid or holds so far. Null while it is still to come. */
  totalUsd: number | null;
}

export interface TopicPool {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  about: string;
  imageUrl: string;
  heroImageUrl: string;
  /** The scientist it is led by. */
  lead: PoolPerson | null;
  /** Where money for the whole topic is paid in. */
  fundingPoolId: number;
  round: { number: number; totalUsd: number; closesOn: string };
  /** The rounds before, now and next, oldest first. */
  rounds: PoolRound[];
  sources: PoolSource[];
  questions: PoolQuestion[];
  /** Open calls (RFPs) on the same topic that raise their own money. */
  openCalls: { title: string; detail: string; href: string; imageUrl: string }[];
  /** What the viewer gave the topic in the open round. */
  viewer: { givenUsd: number };
}

/** What closing a round would pay, for the moderator who checks it first. */
export interface RoundPlan {
  number: number;
  closesOn: string;
  totalUsd: number;
  paidUsd: number;
  leftOverUsd: number;
  /** Sent back when closing, so what is paid is what was looked at. */
  fingerprint: string;
  questions: {
    slug: string;
    title: string;
    amountUsd: number;
    backers: (PoolPerson & {
      pledgedUsd: number;
      /** False for suspended and spam accounts, which don't count toward the match. */
      counts: boolean;
      joined: string;
      firstBacked: string;
    })[];
  }[];
  commitments: { label: string; promisedUsd: number; paysUsd: number; paysRsc: number }[];
}

/** What a typed sentence becomes: a question, who asked it already, and where it can go. */
export interface QuestionDraft {
  wordings: string[];
  similar: PoolQuestion[];
  suggestedPoolSlug: string;
  pools: { slug: string; name: string; tagline: string; roundUsd: number }[];
}

/** For a pool or question nobody has picked a picture for. */
const DEFAULT_IMAGE = '/pools/default.svg';

const transformPerson = (raw: any): PoolPerson => ({
  id: raw.id,
  fullName: [raw.first_name, raw.last_name].filter(Boolean).join(' '),
  profileImage: raw.profile_image ?? null,
  headline: raw.headline ?? null,
});

const transformSource = (raw: any): PoolSource => ({
  kind: raw.kind,
  label: raw.label,
  about: raw.about ?? '',
  usd: raw.usd,
  imageUrl: raw.image_url ?? null,
  people: {
    count: raw.people?.count ?? 0,
    sample: (raw.people?.sample ?? []).map(transformPerson),
  },
});

export const transformPoolBacker = (raw: any): PoolBacker => ({
  ...transformPerson(raw),
  pledgedUsd: raw.pledged_usd,
  isViewer: raw.is_viewer ?? false,
});

export const transformPoolQuestion = createTransformer<any, PoolQuestion>((raw) => ({
  id: raw.id,
  slug: raw.slug,
  title: raw.title,
  detail: raw.detail ?? '',
  pool: {
    slug: raw.pool.slug,
    name: raw.pool.name,
    roundNumber: raw.pool.round_number,
    roundUsd: raw.pool.round_usd,
    closesOn: raw.pool.closes_on,
    sources: (raw.pool.sources ?? []).map(transformSource),
  },
  createdBy: raw.created_by ? transformPerson(raw.created_by) : null,
  signal: raw.signal
    ? {
        claim: raw.signal.claim,
        places: raw.signal.places ?? [],
        searchUrl: raw.signal.search_url ?? null,
        evidence: raw.signal.evidence,
        askedBefore: raw.signal.asked_before
          ? { count: raw.signal.asked_before.count, since: raw.signal.asked_before.since }
          : null,
      }
    : null,
  status: raw.status,
  awaitingApproval: raw.awaiting_approval ?? false,
  fundingPoolId: raw.funding_pool_id,
  imageUrl: raw.image_url || DEFAULT_IMAGE,
  shareImageUrl: raw.share_image_url || raw.image_url || DEFAULT_IMAGE,
  shareText: raw.share_text ?? raw.title,
  backers: {
    count: raw.backers.count,
    needed: raw.backers.needed,
    people: (raw.backers.people ?? []).map(transformPoolBacker),
  },
  pledgedUsd: raw.pledged_usd,
  matchUsd: raw.match_usd,
  matchShare: raw.match_share,
  matchBasis: {
    rootSum: raw.match_basis.root_sum,
    countedUsd: raw.match_basis.counted_usd,
    othersWeight: raw.match_basis.others_weight,
    personCapUsd: raw.match_basis.person_cap_usd,
    maxUsd: raw.match_basis.max_usd,
  },
  proposals: (raw.proposals ?? []).map((proposal: any) => ({
    id: proposal.id,
    author: transformPerson(proposal.author),
    title: proposal.title,
    plan: proposal.plan,
    priceUsd: proposal.price_usd,
    months: proposal.months,
    raisedUsd: proposal.raised_usd ?? 0,
    isViewer: proposal.is_viewer ?? false,
    awaitingApproval: proposal.awaiting_approval ?? false,
    href: proposal.href,
  })),
  takesProposals: raw.takes_proposals ?? false,
  rolledOverFrom: raw.rolled_over_from ?? null,
  review: raw.review
    ? {
        reviewer: transformPerson(raw.review.reviewer),
        verdict: raw.review.verdict,
        note: raw.review.note,
      }
    : null,
  check: raw.check ? { how: raw.check.how, yesIf: raw.check.yes_if, noIf: raw.check.no_if } : null,
  studies: (raw.studies ?? []).map((study: any) => ({
    id: study.id,
    author: transformPerson(study.author),
    title: study.title,
    priceUsd: study.price_usd,
    months: study.months,
    payments: study.payments.map((payment: any) => ({
      milestone: payment.milestone,
      usd: payment.usd,
      paidOn: payment.paid_on ?? null,
    })),
    result: study.result ?? null,
  })),
  viewer: {
    isAuthor: raw.viewer?.is_author ?? false,
    pledgedUsd: raw.viewer?.pledged_usd ?? 0,
  },
}));

export const transformTopicPool = createTransformer<any, TopicPool>((raw) => ({
  id: raw.id,
  slug: raw.slug,
  name: raw.name,
  tagline: raw.tagline,
  about: raw.about,
  imageUrl: raw.image_url || DEFAULT_IMAGE,
  heroImageUrl: raw.hero_image_url || raw.image_url || DEFAULT_IMAGE,
  lead: raw.lead ? transformPerson(raw.lead.person) : null,
  fundingPoolId: raw.funding_pool_id,
  round: {
    number: raw.round.number,
    totalUsd: raw.round.total_usd,
    closesOn: raw.round.closes_on,
  },
  rounds: (raw.rounds ?? []).map((round: any) => ({
    number: round.number,
    status: round.status,
    opensOn: round.opens_on,
    closesOn: round.closes_on,
    totalUsd: round.total_usd ?? null,
  })),
  sources: (raw.sources ?? []).map(transformSource),
  questions: (raw.questions ?? []).map(transformPoolQuestion),
  openCalls: (raw.open_calls ?? []).map((call: any) => ({
    title: call.title,
    detail: call.detail,
    href: call.href,
    imageUrl: call.image_url || DEFAULT_IMAGE,
  })),
  viewer: {
    givenUsd: raw.viewer?.given_usd ?? 0,
  },
}));

export const transformRoundPlan = (raw: any): RoundPlan => ({
  number: raw.round.number,
  closesOn: raw.round.closes_on,
  totalUsd: raw.round.total_usd,
  paidUsd: raw.paid_usd,
  leftOverUsd: raw.left_over_usd,
  fingerprint: raw.fingerprint,
  questions: raw.questions.map((question: any) => ({
    slug: question.slug,
    title: question.title,
    amountUsd: question.amount_usd,
    backers: question.backers.map((backer: any) => ({
      ...transformPerson(backer),
      pledgedUsd: backer.pledged_usd,
      counts: backer.counts,
      joined: backer.joined,
      firstBacked: backer.first_backed,
    })),
  })),
  commitments: raw.commitments.map((commitment: any) => ({
    label: commitment.label,
    promisedUsd: commitment.promised_usd,
    paysUsd: commitment.pays_usd,
    paysRsc: commitment.pays_rsc,
  })),
});
