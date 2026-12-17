'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { resolveReviewScore } from '@/components/Activity/lib/activityWork.utils';
import { Avatar } from '@/components/ui/Avatar';
import { CoverBadge } from '@/components/work/WorkCover';
import type { FeedEntry, FeedPostContent } from '@/types/feed';
import { buildAuthorUrl, buildWorkUrl } from '@/utils/url';
import { cn } from '@/utils/styles';
import {
  CARD_BODY,
  CARD_COVER,
  CARD_PEOPLE,
  CARD_SHELL,
  CardContributeButton,
  CardDot,
  CardFoot,
  CardFunders,
  CardReviewScore,
} from '../OpenFundingCard';

/**
 * One proposal raising money, or badged Funded once it reached its goal: its
 * cover, with its author's face on the cover's edge; who wrote it and which RFP it answers, or the nonprofit its funds go
 * to; its title, its peer review score once a review is scored and who funded
 * it, then a bar of how far it is toward its goal, and the goal beside
 * Contribute. Faces open profiles and the score its reviews, listing who
 * reviewed it on hover; the rest of the card opens the proposal.
 */
export function OpenProposalCard({
  entry,
  onOpen,
  onContribute,
  actions,
}: {
  readonly entry: FeedEntry;
  readonly onOpen?: () => void;
  readonly onContribute?: () => void;
  /** Buttons in place of Contribute, as the moderators' Featured page's Add. */
  readonly actions?: ReactNode;
}) {
  const content = entry.content as FeedPostContent;
  const href = buildWorkUrl({ id: content.id, slug: content.slug, contentType: 'preregistration' });
  const author = content.authors[0];
  const answers = entry.associatedGrants?.[0]?.shortTitle;
  const nonprofit = entry.nonprofit?.name;
  const fundraise = content.fundraise;
  const goal = fundraise?.goalAmount.usd ?? 0;
  const funders = fundraise?.contributors.numContributors ?? 0;
  const score = resolveReviewScore(entry);
  // Names without a profile (id 0) are not links.
  const profileHref = author?.id ? buildAuthorUrl(author.id) : null;
  const authorFace = author && <CardAuthorFace src={author.profileImage} name={author.fullName} />;

  return (
    <article data-testid="proposal-card" className={CARD_SHELL}>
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
            sizes="(min-width: 1200px) 320px, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover/card:scale-[1.025] motion-reduce:group-hover/card:scale-100"
          />
        )}
        {fundraise?.status === 'COMPLETED' && (
          <span className="absolute left-2.5 top-2.5">
            <CoverBadge>Funded</CoverBadge>
          </span>
        )}
      </div>

      <div className={CARD_BODY}>
        {/* The author's face sits on the cover's edge, half on the image and half
            on the card; the name runs beside it, under the edge. Face and name
            open the author's profile; the rest of the line passes clicks
            through to the card's link. */}
        <div className={cn(CARD_BYLINE, author && '-mt-[34px]')}>
          {nonprofit ? (
            <NonprofitByline
              authorName={author?.fullName}
              face={authorFace}
              profileHref={profileHref}
              nonprofit={nonprofit}
            />
          ) : (
            <>
              {author && (
                <CardAuthor
                  name={author.fullName}
                  src={author.profileImage}
                  profileHref={profileHref}
                />
              )}
              {answers && (
                <span className="min-w-0 truncate leading-5">
                  {author && '· '}for {answers}
                </span>
              )}
            </>
          )}
        </div>
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-[1.32] tracking-tight text-gray-900">
          <Link
            href={href}
            onClick={onOpen}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {content.title}
          </Link>
        </h3>

        {/* Its score and who funded it; nothing until it has either. */}
        {(score != null || funders > 0) && (
          <div className={CARD_PEOPLE}>
            {score != null && (
              <CardReviewScore
                score={score}
                reviews={content.reviews}
                reviewsHref={buildWorkUrl({
                  id: content.id,
                  slug: content.slug,
                  contentType: 'preregistration',
                  tab: 'reviews',
                })}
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

        <CardFoot
          money={{ raised: fundraise?.amountRaised.usd ?? 0, goal: goal > 0 ? goal : null }}
        >
          {actions ??
            (onContribute && <CardContributeButton title={content.title} onClick={onContribute} />)}
        </CardFoot>
      </div>
    </article>
  );
}

/**
 * The line on a card's cover edge, starting with its author's face. It passes
 * clicks through to the card's link, but for the links on it.
 */
export const CARD_BYLINE =
  'pointer-events-none relative z-[1] flex min-w-0 items-end gap-1 text-[13.5px] text-gray-600';

/** An author's face on a card's cover edge, ringed in white so it lifts off the cover. */
export function CardAuthorFace({
  src,
  name,
}: {
  readonly src?: string | null;
  readonly name: string;
}) {
  return (
    <span className="shrink-0 rounded-full bg-white ring-[3px] ring-white">
      <Avatar src={src} alt={name} size="md" disableTooltip />
    </span>
  );
}

/**
 * An author on a card's cover edge: their face half on the cover, and their
 * name beside it under the edge. Both open the author's profile, when they
 * have one (`profileHref`).
 */
export function CardAuthor({
  name,
  src,
  profileHref,
}: {
  readonly name: string;
  readonly src?: string | null;
  readonly profileHref: string | null;
}) {
  const face = <CardAuthorFace src={src} name={name} />;
  if (!profileHref) {
    return (
      <span className="flex min-w-0 items-end gap-2.5">
        {face}
        <span className="truncate leading-5">{name}</span>
      </span>
    );
  }
  return (
    <Link
      href={profileHref}
      className="group/author pointer-events-auto flex min-w-0 items-end gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      {face}
      <span className="truncate leading-5 group-hover/author:text-gray-900 group-hover/author:underline">
        {name}
      </span>
    </Link>
  );
}

/**
 * The byline of a proposal whose funds go to a nonprofit: the author's face,
 * then "Darren Wang · Governing Council of the University of Toronto" when both
 * fit, and the nonprofit alone when they don't. The words run in a reversed,
 * wrapping row one line tall: the nonprofit is placed first, so a name that
 * doesn't fit before it wraps onto a second line, which is cut off.
 */
function NonprofitByline({
  authorName,
  face,
  profileHref,
  nonprofit,
}: {
  readonly authorName?: string;
  readonly face: ReactNode;
  readonly profileHref: string | null;
  readonly nonprofit: string;
}) {
  return (
    <span className="flex min-w-0 flex-1 items-end gap-2.5">
      {face &&
        (profileHref ? (
          <Link
            href={profileHref}
            className="pointer-events-auto shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            {face}
          </Link>
        ) : (
          face
        ))}
      <span className="flex h-5 min-w-0 flex-1 flex-row-reverse flex-wrap justify-end overflow-hidden leading-5">
        <span className="min-w-0 truncate">{nonprofit}</span>
        {authorName && (
          <span className="shrink-0 whitespace-pre">
            {profileHref ? (
              // The face is the profile's link for the keyboard and screen readers.
              <Link
                href={profileHref}
                tabIndex={-1}
                aria-hidden
                className="pointer-events-auto hover:text-gray-900 hover:underline"
              >
                {authorName}
              </Link>
            ) : (
              authorName
            )}
            {' · '}
          </span>
        )}
      </span>
    </span>
  );
}
