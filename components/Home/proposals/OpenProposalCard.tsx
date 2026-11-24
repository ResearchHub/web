'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { FeedEntry, FeedPostContent } from '@/types/feed';
import { buildWorkUrl } from '@/utils/url';
import { cn } from '@/utils/styles';
import { AMOUNT, CARD_COVER, CARD_SHELL, CardContributeButton, usd } from '../OpenFundingCard';

/**
 * One proposal raising money: its cover, who wrote it and which RFP it
 * answers, its title, how far it is to its goal, and Contribute. The rest of
 * the card opens the proposal.
 */
export function OpenProposalCard({
  entry,
  onOpen,
  onContribute,
}: {
  readonly entry: FeedEntry;
  readonly onOpen?: () => void;
  readonly onContribute?: () => void;
}) {
  const content = entry.content as FeedPostContent;
  const href = buildWorkUrl({ id: content.id, slug: content.slug, contentType: 'preregistration' });
  const author = content.authors[0]?.fullName;
  const answers = entry.associatedGrants?.[0]?.shortTitle;
  const goal = content.fundraise?.goalAmount.usd ?? 0;
  const raised = content.fundraise?.amountRaised.usd ?? 0;
  const funders = content.fundraise?.contributors.numContributors ?? 0;
  const share = goal > 0 ? Math.min(1, raised / goal) : 0;

  return (
    <article className={CARD_SHELL}>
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
      </div>

      <div className="flex flex-1 flex-col gap-1 px-3.5 pb-3.5 pt-2.5">
        <p className="truncate text-[12.5px] text-gray-500">
          {[author, answers && `for ${answers}`].filter(Boolean).join(' · ')}
        </p>
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-[1.32] tracking-tight text-gray-900">
          <Link
            href={href}
            onClick={onOpen}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {content.title}
          </Link>
        </h3>

        <div className="mt-auto pt-2">
          <div className="flex items-baseline gap-1.5 text-[12.5px] text-gray-500">
            <strong className={cn(AMOUNT, 'text-[15px] font-semibold text-gray-900')}>
              {usd(raised)}
            </strong>
            raised of <span className={AMOUNT}>{usd(goal)}</span>
          </div>
          <div
            role="progressbar"
            aria-label="Funding progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(share * 100)}
            className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-100"
          >
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${Math.max(share * 100, 2)}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center gap-2 text-[12.5px] text-gray-500">
            {funders} {funders === 1 ? 'funder' : 'funders'}
            {onContribute && (
              <span className="ml-auto">
                <CardContributeButton title={content.title} onClick={onContribute} />
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
