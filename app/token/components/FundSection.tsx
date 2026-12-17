'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { AMOUNT, rfpAmount } from '@/components/Home/OpenFundingCard';
import { useOpenFunding } from '@/components/Home/useOpenFunding';
import { openRfps } from '@/components/Home/visitor/Join';
import { KindBadge } from '@/components/Home/visitor/KindBadge';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { formatCompactAmount } from '@/utils/currency';
import { cn } from '@/utils/styles';
import { buildWorkUrl } from '@/utils/url';
import { FUND_ANCHOR } from './content';
import { FOCUS, FRAME, SECTION_TITLE, SectionMark } from './parts';

/** How many RFPs the square is cut into. */
const SHOWN = 4;

const TILE =
  'bg-primary-500 hover:bg-primary-600 focus-visible:z-[1] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-300';

/**
 * One open RFP, as /start's join square draws it: its cover in the brand
 * blue, its title, its money and Contribute. The tile links to the RFP,
 * where the money is added; hovered, the cover shows in its own colours.
 */
function Rfp({ entry }: { readonly entry: FeedEntry }) {
  const content = entry.content as FeedGrantContent;
  const { usd } = rfpAmount(content);
  return (
    <Link
      href={buildWorkUrl({ id: content.id, slug: content.slug, contentType: 'funding_request' })}
      className={cn(
        'group relative isolate flex flex-col justify-between overflow-hidden p-[4.4cqmin] text-white transition-colors duration-500',
        TILE
      )}
    >
      {content.previewImage && (
        <>
          <Image
            src={content.previewImage}
            alt=""
            fill
            sizes="(min-width: 1100px) 20vw, 50vw"
            className="-z-[1] object-cover object-right opacity-60 mix-blend-multiply grayscale"
          />
          <span
            aria-hidden
            className="absolute inset-0 -z-[1] opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
          >
            <Image
              src={content.previewImage}
              alt=""
              fill
              sizes="(min-width: 1100px) 20vw, 50vw"
              className="object-cover object-right"
            />
            <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(11,21,48,0.78),rgba(11,21,48,0)_48%,rgba(11,21,48,0)_62%,rgba(11,21,48,0.78))]" />
          </span>
        </>
      )}
      <h3 className="line-clamp-4 text-[4.5cqmin] font-semibold leading-[1.12] tracking-[-0.03em] [overflow-wrap:anywhere]">
        {content.grant.shortTitle || content.title}
      </h3>
      <div>
        <p className="flex items-end justify-between gap-2 text-[4.5cqmin] font-semibold leading-none">
          <span className={cn(AMOUNT, 'tracking-[-0.04em]')}>
            {formatCompactAmount(usd, { wholeThousands: true })}
          </span>
          {isAwardMechanism(content.grant.fundingMechanism) && <KindBadge kind="prize" onDark />}
        </p>
        {/* Looks like a button; the tile is the link. */}
        <span className="mt-[2.4cqmin] inline-flex items-center gap-[1cqmin] bg-white px-[2.4cqmin] py-[1.3cqmin] text-[max(12px,3.2cqmin)] font-semibold leading-none text-primary-600 transition-opacity group-hover:opacity-90">
          Contribute
          <ArrowRight className="h-[1.1em] w-[1.1em]" strokeWidth={2.25} aria-hidden />
        </span>
      </div>
    </Link>
  );
}

/**
 * Funding research: the four open RFPs with the most money, cut from one
 * square as on /start, and a link to all of them. With none to show (or the
 * feed down), only the words and the link.
 */
export function FundSection() {
  const { entries, isLoading } = useOpenFunding();
  const rfps = openRfps(entries, SHOWN);
  const none = !isLoading && rfps.length === 0;

  return (
    <section
      id={FUND_ANCHOR}
      aria-labelledby="fund-research"
      className={cn(FRAME, 'scroll-mt-20 py-16 tablet:py-24')}
    >
      <div
        className={cn(
          'grid items-start gap-10',
          !none && 'right-sidebar:grid-cols-2 right-sidebar:gap-16'
        )}
      >
        <div
          className={cn(
            'w-full max-w-[560px]',
            !none && 'justify-self-center right-sidebar:justify-self-start'
          )}
        >
          <SectionMark>Fund research</SectionMark>
          <h2 id="fund-research" className={cn(SECTION_TITLE, 'mt-3')}>
            Back the science you care about.
          </h2>
          <p className="mt-4 max-w-[40ch] text-lg leading-snug text-gray-600">
            Add ResearchCoin or Funding Credits to an open RFP. Scientists apply, and the best
            proposals get funded.
          </p>
          <Link
            href="/fund"
            className={cn(
              'mt-8 inline-flex items-center gap-2 rounded-sm text-sm font-medium text-gray-500 transition-colors hover:text-navy',
              FOCUS
            )}
          >
            See all RFPs
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        {!none && (
          <div
            className={cn(
              'grid aspect-square w-full max-w-[440px] grid-cols-2 grid-rows-2 gap-[1.6%] justify-self-center [container-type:size]',
              'right-sidebar:justify-self-end'
            )}
          >
            {rfps.map((entry) => (
              <Rfp key={entry.id} entry={entry} />
            ))}
            {Array.from({ length: SHOWN - rfps.length }, (_, i) => (
              <span
                key={i}
                aria-hidden
                className={cn('bg-primary-100', isLoading && 'animate-pulse')}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
