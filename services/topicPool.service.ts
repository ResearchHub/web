import { ApiClient } from './client';
import {
  transformPoolBacker,
  transformPoolQuestion,
  transformRoundPlan,
  transformTopicPool,
  type PoolBacker,
  type PoolQuestion,
  type ReviewVerdict,
  type RoundPlan,
  type TopicPool,
} from '@/types/topicPool';

interface Page {
  results: unknown[];
}

/**
 * Funding pools and the questions in them. Money goes in through the checkout
 * funding pools of RFPs use, with the pool's `fundingPoolId`.
 */
export class TopicPoolService {
  private static readonly POOLS = '/api/topic_pool';
  private static readonly QUESTIONS = '/api/pool_question';

  /** Every open pool, each with its questions. */
  static async getPools(): Promise<TopicPool[]> {
    const raw = await ApiClient.get<Page>(`${this.POOLS}/`);
    return raw.results.map(transformTopicPool);
  }

  static async getPool(slug: string): Promise<TopicPool> {
    return transformTopicPool(await ApiClient.get(`${this.POOLS}/${slug}/`));
  }

  static async getQuestion(slug: string): Promise<PoolQuestion> {
    return transformPoolQuestion(await ApiClient.get(`${this.QUESTIONS}/${slug}/`));
  }

  /** Everyone who backed a question. The question itself carries only the first few. */
  static async getBackers(slug: string): Promise<PoolBacker[]> {
    const raw = await ApiClient.get<Page>(`${this.QUESTIONS}/${slug}/backers/`);
    return raw.results.map(transformPoolBacker);
  }

  /** Questions with enough backers, waiting for a reviewer. */
  static async getReviewQueue(): Promise<PoolQuestion[]> {
    const raw = await ApiClient.get<Page>(`${this.QUESTIONS}/?status=IN_REVIEW`);
    return raw.results.map(transformPoolQuestion);
  }

  static async createQuestion(question: {
    title: string;
    detail: string;
    poolSlug: string;
  }): Promise<PoolQuestion> {
    return transformPoolQuestion(
      await ApiClient.post(`${this.QUESTIONS}/`, {
        title: question.title,
        detail: question.detail,
        pool: question.poolSlug,
      })
    );
  }

  /** A scientist's plan and price. Open before the round closes, so backers see what they'd pay for. */
  static async propose(
    slug: string,
    proposal: { title: string; plan: string; priceUsd: number; months: number }
  ): Promise<PoolQuestion> {
    return transformPoolQuestion(
      await ApiClient.post(`${this.QUESTIONS}/${slug}/proposal/`, {
        title: proposal.title,
        plan: proposal.plan,
        price_usd: proposal.priceUsd,
        months: proposal.months,
      })
    );
  }

  static async review(slug: string, verdict: ReviewVerdict, note: string): Promise<PoolQuestion> {
    return transformPoolQuestion(
      await ApiClient.post(`${this.QUESTIONS}/${slug}/review/`, { verdict, note })
    );
  }

  /** The asker's new wording, after a reviewer sent the question back. */
  static async reword(slug: string, title: string): Promise<PoolQuestion> {
    return transformPoolQuestion(
      await ApiClient.post(`${this.QUESTIONS}/${slug}/reword/`, { title })
    );
  }

  /** Moderators: picks a study and pays its first part. */
  static async award(slug: string, proposalId: number): Promise<PoolQuestion> {
    return transformPoolQuestion(
      await ApiClient.post(`${this.QUESTIONS}/${slug}/award/`, { proposal_id: proposalId })
    );
  }

  /** Moderators: what closing the open round would pay. Changes nothing. */
  static async getRoundPlan(slug: string): Promise<RoundPlan> {
    return transformRoundPlan(await ApiClient.get(`${this.POOLS}/${slug}/close_round/`));
  }

  /** Moderators: pays the round out as `fingerprint`'s plan showed it. */
  static async closeRound(
    slug: string,
    { fingerprint, early }: { fingerprint: string; early: boolean }
  ): Promise<TopicPool> {
    return transformTopicPool(
      await ApiClient.post(`${this.POOLS}/${slug}/close_round/`, { fingerprint, early })
    );
  }
}
