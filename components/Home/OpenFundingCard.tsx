'use client';

import type { ReactNode } from 'react';
import { countsTowardScore } from '@/components/work/lib/reviewScore';
import Image from 'next/image';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { getRaisingGoalUsd, isRaisingRfp } from '@/components/Funding/lib/raisingGoals';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { Button } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import { PeerReviewTooltip } from '@/components/tooltips/PeerReviewTooltip';
import { Tooltip } from '@/components/ui/Tooltip';
import { CoverBadge } from '@/components/work/WorkCover';
import type { FeedEntry, FeedGrantContent, Review } from '@/types/feed';
import { getAvailableFundingUsd, isGrantActive } from '@/types/grant';
import { formatCompactAmount } from '@/utils/currency';
import { formatDeadline } from '@/utils/date';
import { formatReviewScore } from '@/utils/number';
import { buildWorkUrl } from '@/utils/url';
import { cn } from '@/utils/styles';

/** The cover's shape: wider than a share image, so the card stays short. */
export const CARD_COVER = 'aspect-[2.8/1]';

/** The two-column grid the homepage's cards sit in. */
export const CARD_GRID = 'grid grid-cols-1 gap-4 tablet:!grid-cols-2';

/** Three across on a wide screen, two on a tablet, one on a phone: a full-width page's cards (/fund, /journal, /peer-review). */
export const CARD_GRID_WIDE =
  'grid grid-cols-1 gap-4 tablet:!grid-cols-2 right-sidebar:!grid-cols-3';

/** A card's frame, lifting on hover; its title's link is stretched over it. */
export const CARD_SHELL =
  'group/card relative flex flex-col overflow-hidden rounded-[13px] border border-gray-200 bg-white transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-[0_10px_28px_-14px_rgba(15,23,42,0.22)] has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-primary-500 has-[a:focus-visible]:ring-offset-2 motion-reduce:hover:translate-y-0';

/** The text under a card's cover, with room around it. */
export const CARD_BODY = 'flex flex-1 flex-col gap-1.5 px-4 pb-4 pt-3.5';

/** The line under a card's title saying who is in it, kept one face tall while it loads. */
export const CARD_PEOPLE =
  'flex min-h-[22px] flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-gray-500';

/** How every amount on the homepage is set. */
export const AMOUNT = 'font-mono tabular-nums';

/** Every amount on a card: the same green as the amounts in Activity. */
export const MONEY_GREEN = 'text-green-700';

/** An amount on a card, to the nearest $1,000 from $1,000 up: $850, $5K, $150K, $1.2M. */
export const cardUsd = (amount: number) => formatCompactAmount(amount, { wholeThousands: true });

/** The small dot between two facts on a line of a card. */
export function CardDot() {
  return <span aria-hidden className="h-[3px] w-[3px] shrink-0 rounded-full bg-gray-400" />;
}

/** Fund on a card, above its stretched link so the click is the button's. */
export function CardContributeButton({
  title,
  onClick,
}: {
  readonly title: string;
  readonly onClick: () => void;
}) {
  return (
    <Button
      variant="dark"
      size="sm"
      onClick={onClick}
      aria-label={`Fund ${title}`}
      className="relative z-[1] h-7 px-2.5 text-[13px] font-semibold"
    >
      Fund
    </Button>
  );
}

/** One face in a card's line of people; with `authorId`, it opens that person's profile. */
export interface CardFace {
  readonly src: string;
  readonly alt: string;
  readonly authorId?: number;
}

/**
 * A few faces and what they did: who funded a pool or a proposal. The faces
 * sit above the card's stretched link, so a face with a profile opens it.
 */
export function CardPeople({
  faces,
  label,
}: {
  readonly faces: readonly CardFace[];
  readonly label: string;
}) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="relative z-[1] shrink-0">
        <AvatarStack
          items={faces.slice(0, 3).map(({ src, alt, authorId }) => ({
            src,
            alt,
            authorId: authorId || undefined,
          }))}
          size="xs"
          maxItems={3}
          spacing={-8}
          showLabel={false}
          disableTooltip
        />
      </span>
      <span className="truncate">{label}</span>
    </span>
  );
}

/** "1 funder", "14 funders". */
const count = (total: number, one: string) => `${total} ${total === 1 ? one : `${one}s`}`;

/** Who funded an RFP's pool or a proposal, in the same words on both: faces and how many. Nothing before the first. */
export function CardFunders({
  faces,
  total,
}: {
  readonly faces: readonly CardFace[];
  readonly total: number;
}) {
  if (total === 0) return null;
  return <CardPeople faces={faces} label={count(total, 'funder')} />;
}

/**
 * A peer review score out of 5, as the rest of the site reads it: a star and
 * up to two decimals. Given the reviews (`reviews`, `reviewsHref`), it links
 * to them above the card's stretched link, and hovering it lists the reviews
 * the score averages, the AI's and people's, as Activity's covers do. Phones
 * have no hover: a tap opens the reviews.
 */
export function CardReviewScore({
  score,
  reviews,
  reviewsHref,
  onOpen,
}: {
  readonly score: number;
  readonly reviews?: readonly Review[];
  readonly reviewsHref?: string;
  /** Runs when the score's link is followed. */
  readonly onOpen?: () => void;
}) {
  const figure = (
    <>
      <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden />
      <span className="sr-only">Peer review score</span>
      <span className={cn(AMOUNT, 'font-semibold')}>{formatReviewScore(score)}</span>
    </>
  );
  // The reviews the score averages.
  const averaged = reviews?.filter(countsTowardScore) ?? [];
  if (!reviewsHref || averaged.length === 0) {
    return <span className="flex shrink-0 items-center gap-1 text-gray-700">{figure}</span>;
  }
  return (
    <Tooltip
      content={<PeerReviewTooltip reviews={averaged} averageScore={score} href={reviewsHref} />}
      position="top"
      width="w-[320px]"
      wrapperClassName="relative z-[1] h-auto shrink-0"
      disableTouchClick
    >
      {/* The padding and its negative margin light the score without moving it. */}
      <Link
        href={reviewsHref}
        onClick={onOpen}
        className="-mx-1 -my-0.5 flex items-center gap-1 rounded-md px-1 py-0.5 text-gray-700 outline-none transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        {figure}
      </Link>
    </Tooltip>
  );
}

/** What a proposal card's foot shows: what it raised toward its goal, when it has one. */
export interface CardMoney {
  readonly raised: number;
  readonly goal: number | null;
}

/** The least a proposal card's bar shows filled, even at $0, so none looks stalled. */
const MIN_BAR_PERCENT = 10;

/**
 * The foot of a proposal card: a bar of how far it is to its goal, at least a
 * tenth full, then the goal in green with its buttons on that line, so figures
 * line up from card to card. What it raised shows only in the bar, and
 * without a goal there are just the buttons.
 */
export function CardFoot({
  money,
  children,
}: {
  readonly money: CardMoney;
  /** The card's buttons. */
  readonly children?: ReactNode;
}) {
  const { raised, goal } = money;
  const percent = goal ? Math.round(Math.min(1, raised / goal) * 100) : 0;
  return (
    <div className="mt-auto pt-3">
      {goal != null && (
        <div
          role="progressbar"
          aria-label="Raised toward the goal"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="mb-2.5"
        >
          <Progress value={Math.max(percent, MIN_BAR_PERCENT)} variant="success" size="xs" />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0">
          {goal != null && (
            <p className="flex flex-wrap items-baseline gap-x-1.5 text-[12.5px] text-gray-500">
              <strong
                className={cn(AMOUNT, MONEY_GREEN, 'text-[18px] font-semibold tracking-tight')}
              >
                {cardUsd(goal)}
              </strong>
              goal
            </p>
          )}
        </div>
        {/* Above the stretched link, so a click on a button is the button's. */}
        <span className="relative z-[1] ml-auto flex shrink-0 items-center gap-1.5">
          {children}
        </span>
      </div>
    </div>
  );
}

/** The grid's placeholder while its cards load. */
export function CardGridSkeleton({
  count: cards = 6,
  className = CARD_GRID,
}: {
  readonly count?: number;
  /** The grid's columns, as the cards it stands in for. */
  readonly className?: string;
}) {
  return (
    <div className={className} aria-busy>
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-[14px] border border-gray-200 bg-white">
          <div className={cn(CARD_COVER, 'animate-pulse bg-gray-100')} />
          <div className="space-y-2.5 p-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-gray-100" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-gray-100" />
            <div className="h-3 w-3/5 animate-pulse rounded bg-gray-100" />
            <div className="h-6 w-1/4 animate-pulse rounded bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** The one amount an RFP card shows, and the word after it. */
export interface RfpAmount {
  readonly usd: number;
  /**
   * `available`: what the RFP can deploy now. `goal`: what a raising RFP aims
   * to raise, which is not money yet. `raised`: what a raising RFP has, when
   * its goal is not known. `funding`: all a closed RFP had, its award and
   * what was added to its pool.
   */
  readonly word: 'available' | 'goal' | 'raised' | 'funding';
}

/**
 * The amount an RFP card leads with: a raising RFP's goal, the funding any
 * other open RFP can deploy now, or all a closed one had. Most funding sorts
 * by it, so the order matches what a visitor reads.
 */
export function rfpAmount(content: FeedGrantContent): RfpAmount {
  const { grant } = content;
  if (!isGrantActive(grant)) {
    const award = isRaisingRfp(content) ? 0 : (grant.amount.usd ?? 0);
    return { usd: award + (grant.fundingPool?.amountRaised.usd ?? 0), word: 'funding' };
  }
  if (!isRaisingRfp(content)) return { usd: getAvailableFundingUsd(grant), word: 'available' };
  const goal = getRaisingGoalUsd(content.id);
  return goal != null
    ? { usd: goal, word: 'goal' }
    : { usd: grant.fundingPool?.amountRaised.usd ?? 0, word: 'raised' };
}

/** The green dot on Raising funds, pulsing while the money comes in; still under reduced motion. */
export function RaisingDot({
  fillClassName = 'bg-green-500',
}: {
  readonly fillClassName?: string;
}) {
  return (
    <span aria-hidden className="relative mr-0.5 flex h-2 w-2">
      <span
        className={cn(
          'absolute inset-0 animate-ping rounded-full opacity-75 motion-reduce:hidden',
          fillClassName
        )}
      />
      <span className={cn('relative h-2 w-2 rounded-full', fillClassName)} />
    </span>
  );
}

/**
 * An RFP card's foot, a band under a hairline: its one amount on the left, in
 * green whether it is available or a goal, and the card's buttons on the right
 * (under it when the card is narrow).
 */
function RfpFoot({
  amount,
  children,
}: {
  readonly amount: RfpAmount;
  readonly children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-t border-gray-100 px-4 py-3">
      <p className="min-w-0 text-[14px] text-gray-600">
        <strong
          className={cn(AMOUNT, MONEY_GREEN, 'mr-0.5 text-[18px] font-semibold tracking-tight')}
        >
          {cardUsd(amount.usd)}
        </strong>{' '}
        {amount.word}
      </p>
      {/* Above the stretched link, so a click on a button is the button's. */}
      <span className="relative z-[1] ml-auto flex shrink-0 items-center gap-1.5">{children}</span>
    </div>
  );
}

interface OpenFundingCardProps {
  readonly entry: FeedEntry;
  /** Loads its cover straight away: the first cards on the page. */
  readonly priority?: boolean;
  /** Opens the pool's Fund panel; absent when the RFP's pool is not open. */
  readonly onContribute?: () => void;
  /** Starts a proposal for this RFP in the workspace. */
  readonly onApply?: () => void;
  /** Called when the card is opened. */
  readonly onOpen?: () => void;
  readonly actions?: ReactNode;
}

/**
 * One RFP, the same parts on every card: its cover, badged Raising funds
 * while it raises its money, or Closed once it no longer takes proposals; its
 * organization with the faces of everyone who added to its pool; its title;
 * how many proposals it has, once it has any; and under a hairline its one
 * amount, beside Fund and Apply. The title's link stretches over the
 * whole card, so the card opens the RFP's page while the two buttons stay
 * buttons of their own.
 */
export function OpenFundingCard({
  entry,
  priority = false,
  onContribute,
  onApply,
  onOpen,
  actions,
}: OpenFundingCardProps) {
  const content = entry.content as FeedGrantContent;
  const { grant } = content;
  const href = buildWorkUrl({ id: content.id, slug: content.slug, contentType: 'funding_request' });
  const organization = grant.organization || content.organization;
  const isOpen = isGrantActive(grant);
  // Most open RFPs have no deadline; only one that does says so. A closed
  // one's badge says it is closed.
  const deadline = isOpen && grant.endDate ? formatDeadline(grant.endDate) : null;
  const proposals = grant.applicants?.length ?? 0;
  // The grant feed ships each pool's count of funders and its top three.
  const funders = grant.fundingPool?.contributors;
  const fundersTotal = funders?.total ?? 0;

  return (
    <article data-testid="rfp-card" className={CARD_SHELL}>
      <div
        className={cn(
          CARD_COVER,
          'relative overflow-hidden border-b border-gray-100 bg-gradient-to-br from-primary-50 to-gray-50'
        )}
      >
        {content.previewImage && (
          <Image
            src={content.previewImage}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1200px) 320px, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover/card:scale-[1.025] motion-reduce:group-hover/card:scale-100"
          />
        )}
        {!isOpen ? (
          <span className="absolute left-2.5 top-2.5">
            <CoverBadge>{grant.status === 'COMPLETED' ? 'Completed' : 'Closed'}</CoverBadge>
          </span>
        ) : (
          isRaisingRfp(content) && (
            <span className="absolute left-2.5 top-2.5">
              <CoverBadge>
                <RaisingDot />
                Raising funds
              </CoverBadge>
            </span>
          )
        )}
      </div>

      <div className={CARD_BODY}>
        {/* Who funds it: the organization, then everyone who added to its pool. */}
        {(organization || fundersTotal > 0 || deadline) && (
          <div className="flex min-h-6 min-w-0 items-center gap-2 text-[14px] text-gray-700">
            {organization && (
              <span className="truncate font-medium text-gray-800">{organization}</span>
            )}
            {/* A plus, not a dot: the funders join the organization's money. */}
            {organization && fundersTotal > 0 && (
              <span className="shrink-0 text-[16px] font-semibold leading-none text-gray-900">
                +
              </span>
            )}
            {fundersTotal > 0 && (
              <span className="shrink-0">
                <CardPeople
                  faces={(funders?.top ?? [])
                    .slice(0, 3)
                    .map(({ fullName, profileImage, authorProfileId }) => ({
                      src: profileImage,
                      alt: fullName,
                      authorId: authorProfileId,
                    }))}
                  label={count(fundersTotal, 'funder')}
                />
              </span>
            )}
            {deadline && (
              <>
                <CardDot />
                <span className="shrink-0">{deadline}</span>
              </>
            )}
          </div>
        )}
        <h3 className="line-clamp-2 text-[18px] font-semibold leading-[1.3] tracking-tight text-gray-900">
          {/* Stretched over the card: the whole card opens the RFP. */}
          <Link
            href={href}
            onClick={onOpen}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {content.title}
          </Link>
        </h3>
        {proposals > 0 && (
          <p className="text-[13.5px] text-gray-600">{count(proposals, 'proposal')}</p>
        )}
      </div>

      {/* Fund leads, as it does on the RFP page's pool card. */}
      <RfpFoot amount={rfpAmount(content)}>
        {actions}
        {!actions && onContribute && (
          <CardContributeButton title={content.title} onClick={onContribute} />
        )}
        {!actions && onApply && (
          <Button
            variant="outlined"
            size="sm"
            onClick={onApply}
            aria-label={`Apply to ${content.title}`}
            className="h-7 px-2.5 text-[13px] font-semibold"
          >
            Apply
          </Button>
        )}
      </RfpFoot>
    </article>
  );
}
