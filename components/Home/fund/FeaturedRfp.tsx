'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getRaisingGoalUsd } from '@/components/Funding/lib/raisingGoals';
import { AvatarStack } from '@/components/ui/AvatarStack';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { isRaisingFunds } from '@/types/grant';
import { formatCompactAmount } from '@/utils/currency';
import { buildWorkUrl } from '@/utils/url';
import { cn } from '@/utils/styles';
import { RaisingDot } from '../OpenFundingCard';
import { FEATURED_RFP } from './fundCopy';
import { GivingFacts } from './GivingFacts';

const MONO = 'font-mono tabular-nums tracking-[-0.03em]';

/**
 * The open RFP /fund leads with, as /start's blue square: who runs it, its
 * cover, title and pitch, what it has raised toward its goal, who gave, a
 * white Fund bar, and three facts about giving under it. The title opens the
 * RFP's page; Fund opens its pool's panel (`onFund`), when the pool is open.
 */
export function FeaturedRfp({
  entry,
  onFund,
}: {
  readonly entry: FeedEntry;
  readonly onFund?: () => void;
}) {
  const content = entry.content as FeedGrantContent;
  const { grant } = content;
  const href = buildWorkUrl({ id: content.id, slug: content.slug, contentType: 'funding_request' });
  const organization = grant.organization || content.organization;
  const raised = grant.fundingPool?.amountRaised.usd ?? 0;
  const goal = isRaisingFunds(grant) ? getRaisingGoalUsd(content.id) : grant.amount.usd || null;
  const funders = grant.fundingPool?.contributors;
  const fundersTotal = funders?.total ?? 0;
  const pitch = content.textPreview || grant.description;

  return (
    <article className="flex flex-col bg-primary-500 p-5 text-white tablet:!p-7">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] font-medium">
        <span className="min-w-0 truncate">
          {FEATURED_RFP.label}
          {organization && <span className="hidden tablet:!inline"> · {organization}</span>}
        </span>
        {isRaisingFunds(grant) && (
          <span className="flex shrink-0 items-center gap-1.5">
            <RaisingDot fillClassName="bg-white" />
            {FEATURED_RFP.raising}
          </span>
        )}
      </div>

      <Link
        href={href}
        className="group mt-4 block outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-500"
      >
        {content.previewImage && (
          <span className="relative block aspect-[2.8/1] overflow-hidden bg-primary-600">
            <Image
              src={content.previewImage}
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 760px, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:group-hover:scale-100"
            />
          </span>
        )}
        <h2 className="mt-5 text-[26px] font-semibold leading-[1.15] tracking-[-0.035em] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 tablet:!text-[34px]">
          {content.title}
        </h2>
      </Link>
      {pitch && (
        <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-white/85">{pitch}</p>
      )}

      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <p className="text-[15px] text-white/85">
          <strong className={cn(MONO, 'mr-1.5 text-[28px] font-semibold text-white')}>
            {formatCompactAmount(raised)}
          </strong>
          raised{goal ? ` of ${formatCompactAmount(goal)} goal` : ''}
        </p>
        {fundersTotal > 0 && (
          <span className="flex items-center gap-2 text-[13.5px] text-white/85">
            <AvatarStack
              items={(funders?.top ?? []).slice(0, 3).map((funder) => ({
                src: funder.profileImage,
                alt: funder.fullName,
                authorId: funder.authorProfileId || undefined,
              }))}
              size="xs"
              maxItems={3}
              spacing={-8}
              showLabel={false}
              disableTooltip
            />
            {fundersTotal} {fundersTotal === 1 ? 'funder' : 'funders'}
          </span>
        )}
      </div>

      {onFund && (
        <button
          type="button"
          onClick={onFund}
          className="mt-5 flex h-12 w-full items-center justify-center gap-2 bg-white text-[16px] font-semibold text-primary-600 transition-colors hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-500"
        >
          {FEATURED_RFP.fund}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      )}

      <GivingFacts takesDaf={grant.fundingPool?.acceptsDaf ?? false} />
    </article>
  );
}
