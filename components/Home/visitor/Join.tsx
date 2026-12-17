'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { AMOUNT, rfpAmount } from '../OpenFundingCard';
import { useHomeAnalytics } from '../homeAnalytics';
import { useSeenOnce } from '../useSeenOnce';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { formatCompactAmount } from '@/utils/currency';
import { cn } from '@/utils/styles';
import { buildWorkUrl } from '@/utils/url';
import { ALL_RFPS, JOIN, JOIN_CTA } from './content';
import { AT_SQUARE, AT_TEXT, AT_WORD, FRAME, SQUARE_GRID, WORD } from './parts';
import { KindBadge } from './KindBadge';
import { useVisitor } from './side';
import { useJoinLook } from './useCallsLook';

/** How many RFPs the square is cut into. */
const SHOWN = 4;

/** An RFP anyone can add to, with a cover to show. */
const canJoin = ({ content }: FeedEntry) => {
  const { grant, previewImage } = content as FeedGrantContent;
  return Boolean(previewImage) && grant.fundingPool?.status === 'OPEN';
};

/** The amount shown for an RFP, the same as on the homepage. */
const amountOf = ({ content }: FeedEntry) => rfpAmount(content as FeedGrantContent).usd;

/** The open RFPs with a cover and the most money, largest first. */
export const openRfps = (entries: readonly FeedEntry[], count = SHOWN): readonly FeedEntry[] =>
  entries
    .filter(canJoin)
    .sort((a, b) => amountOf(b) - amountOf(a))
    .slice(0, count);

/**
 * One RFP: its cover, drawn in the side's colour, its title, its money, and
 * Contribute (a funder) or Apply (a scientist). The whole of it links to the
 * RFP's page, where that is done; nothing opens here. Hovered or focused, the
 * cover comes through in its own colours, under a shade that keeps the words
 * readable.
 */
function Rfp({ entry, onOpen }: { readonly entry: FeedEntry; readonly onOpen: () => void }) {
  const { side, tone } = useVisitor();
  const content = entry.content as FeedGrantContent;
  const { usd } = rfpAmount(content);
  return (
    <Link
      href={buildWorkUrl({
        id: content.id,
        slug: content.slug,
        contentType: 'funding_request',
      })}
      onClick={onOpen}
      className={cn(
        'group relative isolate flex flex-col justify-between overflow-hidden p-[4.4cqmin] text-white transition-colors duration-500 focus-visible:z-[1] focus-visible:outline-none focus-visible:ring-4',
        tone.fill,
        tone.fillHover,
        tone.ring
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
        <span
          className={cn(
            'mt-[2.4cqmin] inline-flex items-center gap-[1cqmin] bg-white px-[2.4cqmin] py-[1.3cqmin] text-[max(12px,3.2cqmin)] font-semibold leading-none transition-opacity group-hover:opacity-90',
            tone.ink
          )}
        >
          {JOIN_CTA[side]}
          <ArrowRight className="h-[1.1em] w-[1.1em]" strokeWidth={2.25} aria-hidden />
        </span>
      </div>
    </Link>
  );
}

/**
 * After the last step: the four open RFPs with the most money, as the same
 * square cut in four, for a funder to add to one, or a scientist to apply to one.
 */
export function Join({
  rfps,
  isLoading,
}: {
  readonly rfps: readonly FeedEntry[];
  readonly isLoading: boolean;
}) {
  const { side, tone } = useVisitor();
  const words = JOIN[useJoinLook()][side];
  const analytics = useHomeAnalytics();
  const titleRef = useSeenOnce<HTMLHeadingElement>(() => analytics.sectionViewed('open_funding'));
  // None to show, or they would not load: the square leads to all of them instead.
  const none = !isLoading && rfps.length === 0;

  return (
    <aside aria-labelledby="join" className={cn(FRAME, SQUARE_GRID, 'w-full grow')}>
      <div
        className={cn(
          'grid h-[--side] w-[--wide] shrink-0 grid-cols-2 grid-rows-2 gap-[1.6%] [container-type:size]',
          AT_SQUARE
        )}
      >
        {rfps.map((entry, position) => (
          <Rfp
            key={entry.id}
            entry={entry}
            onOpen={() => analytics.cardOpened('rfp', entry.content.id, position)}
          />
        ))}
        {none ? (
          <Link
            href="/fund"
            onClick={() => analytics.ctaClicked('see_all_rfps')}
            className={cn(
              'col-span-2 row-span-2 flex items-end justify-between p-[6.4cqmin] text-[10cqmin] font-semibold leading-[0.96] tracking-[-0.05em] text-white transition-colors focus-visible:outline-none focus-visible:ring-4',
              tone.fill,
              tone.fillHover,
              tone.ring
            )}
          >
            {ALL_RFPS}
            <ArrowRight className="h-[10cqmin] w-[10cqmin]" strokeWidth={1.9} aria-hidden />
          </Link>
        ) : (
          Array.from({ length: SHOWN - rfps.length }, (_, i) => (
            <span key={i} aria-hidden className={cn(tone.pale, isLoading && 'animate-pulse')} />
          ))
        )}
      </div>
      <p
        aria-hidden
        className={cn(
          WORD,
          AT_WORD,
          // A long word ("Contribute") is smaller beside the square, so it fits its column.
          words.word.length > 8 && 'right-sidebar:text-[clamp(40px,3.9vw,76px)]'
        )}
      >
        {words.word}
      </p>
      <div className={AT_TEXT}>
        <div className="max-w-[21em]">
          <h2
            ref={titleRef}
            id="join"
            className="text-xl font-semibold leading-tight tracking-[-0.02em]"
          >
            {words.title}
          </h2>
          <p className="mt-2 text-pretty leading-relaxed text-navy/70">{words.text}</p>
          {!none && (
            <Link
              href="/fund"
              onClick={() => analytics.ctaClicked('see_all_rfps')}
              className={cn(
                'mt-3 inline-flex items-center gap-1.5 rounded-sm font-semibold hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4',
                tone.ink
              )}
            >
              {ALL_RFPS}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}
