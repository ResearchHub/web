'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  AMOUNT,
  CARD_BODY,
  CARD_COVER,
  CARD_PEOPLE,
  CARD_SHELL,
  CardDot,
  CardFunders,
  CardReviewScore,
  MONEY_GREEN,
  cardUsd,
} from '@/components/Home/OpenFundingCard';
import { CARD_BYLINE, CardAuthor } from '@/components/Home/proposals/OpenProposalCard';
import { splitReportStage } from '@/components/work/lib/reportStage';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import type { FeedEntry, FeedPostContent } from '@/types/feed';
import { formatTimestamp } from '@/utils/date';
import { formatRSC } from '@/utils/number';
import { buildAuthorUrl } from '@/utils/url';
import { cn } from '@/utils/styles';
import { buildJournalV2FeedItemViewModel } from './lib/journalV2FeedItem';

/**
 * One registered report in the journal, as /fund's proposal cards: its cover
 * with its author's face on its edge, its title without the stage every report
 * shares, its peer review score and who funded it, then what it was funded and
 * when it was published. The title's link stretches over the card.
 */
export function RegisteredReportCard({
  entry,
  onOpen,
}: {
  readonly entry: FeedEntry;
  readonly onOpen?: () => void;
}) {
  const { showUSD } = useCurrencyPreference();
  const view = buildJournalV2FeedItemViewModel(entry);
  if (!view) return null;

  const content = entry.content as FeedPostContent;
  const author = content.authors[0];
  const profileHref = author?.id ? buildAuthorUrl(author.id) : null;
  const { title } = splitReportStage(content.title);
  const fundraise = content.fundraise;
  const raised = fundraise?.amountRaised[showUSD ? 'usd' : 'rsc'] ?? 0;
  const funders = fundraise?.contributors.numContributors ?? 0;
  const score = view.reviewSummary?.average ?? null;
  const published = entry.timestamp;

  return (
    <article data-testid="registered-report-card" className={CARD_SHELL}>
      <div
        className={cn(
          CARD_COVER,
          'relative overflow-hidden border-b border-gray-100 bg-gradient-to-br from-primary-50 to-gray-50'
        )}
      >
        {view.imageUrl && (
          <Image
            src={view.imageUrl}
            alt=""
            fill
            sizes="(min-width: 1100px) 400px, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover/card:scale-[1.025] motion-reduce:group-hover/card:scale-100"
          />
        )}
      </div>

      <div className={CARD_BODY}>
        {author && (
          <div className={cn(CARD_BYLINE, '-mt-[34px]')}>
            <CardAuthor
              name={author.fullName}
              src={author.profileImage}
              profileHref={profileHref}
            />
          </div>
        )}
        <h3 className="line-clamp-3 text-[15px] font-semibold leading-[1.32] tracking-tight text-gray-900">
          <Link
            href={view.href}
            onClick={onOpen}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {title}
          </Link>
        </h3>

        {(score != null || funders > 0) && (
          <div className={CARD_PEOPLE}>
            {score != null && (
              <CardReviewScore
                score={score}
                reviews={view.reviewSummary?.reviews}
                // The report's Reviews tab, which lists its proposal's reviews.
                reviewsHref={view.proposalHref ? `${view.href}/reviews` : undefined}
                onOpen={onOpen}
              />
            )}
            {score != null && funders > 0 && <CardDot />}
            <CardFunders
              faces={(fundraise?.contributors.topContributors ?? []).map(({ authorProfile }) => ({
                src: authorProfile?.profileImage || '',
                alt: authorProfile?.fullName ?? '',
                authorId: authorProfile?.id,
              }))}
              total={funders}
            />
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-3 text-[12.5px] text-gray-500">
          {raised > 0 ? (
            <p className="flex flex-wrap items-baseline gap-x-1.5">
              <strong
                className={cn(AMOUNT, MONEY_GREEN, 'text-[18px] font-semibold tracking-tight')}
              >
                {showUSD
                  ? cardUsd(raised)
                  : `${formatRSC({ amount: raised, shorten: true, round: true })} RSC`}
              </strong>
              <span>funded</span>
            </p>
          ) : (
            <span />
          )}
          {published && (
            // Formatted in the server's time zone first; the browser's can read a day apart.
            <span suppressHydrationWarning>{formatTimestamp(published, false)}</span>
          )}
        </div>
      </div>
    </article>
  );
}
