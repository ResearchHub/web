'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { formatCompactAmount } from '@/utils/currency';
import { cn } from '@/utils/styles';
import { buildWorkUrl } from '@/utils/url';
import { AMOUNT, CardFunders, RaisingDot, rfpAmount } from '../OpenFundingCard';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { useHomeAnalytics } from '../homeAnalytics';
import { KindBadge } from './KindBadge';
import { OPEN_NOW } from './content';
import { useVisitor } from './side';

/**
 * A scientist's first screen, where a funder's says how to give: RFPs open
 * now, with a live dot, their amounts and their whole titles. Pointing at one
 * shows its cover above the list, where the column is empty, with how many
 * have funded it and the faces of the top three; on a phone the row just
 * opens the RFP.
 */
export function OpenNow({ rfps }: { readonly rfps: readonly FeedEntry[] }) {
  const { tone } = useVisitor();
  const analytics = useHomeAnalytics();
  const [shown, setShown] = useState<FeedEntry | null>(null);
  if (rfps.length === 0) return null;
  const shownContent = shown?.content as FeedGrantContent | undefined;
  const cover = shownContent?.previewImage;
  const funders = shownContent?.grant.fundingPool?.contributors;

  return (
    <div className="relative text-[14px] tablet:text-[15px]" onMouseLeave={() => setShown(null)}>
      <AnimatePresence>
        {shown && cover && (
          <motion.div
            key={shown.id}
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.25 } }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            className="pointer-events-none absolute bottom-full left-0 mb-6 hidden w-full max-w-[21em] right-sidebar:block"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-navy/5">
              <Image src={cover} alt="" fill sizes="340px" className="object-cover" />
            </div>
            {funders && funders.total > 0 && (
              <div className="mt-2.5 text-[14px] text-navy/80">
                <CardFunders
                  total={funders.total}
                  faces={funders.top.map(({ fullName, profileImage, authorProfileId }) => ({
                    src: profileImage,
                    alt: fullName,
                    authorId: authorProfileId,
                  }))}
                />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <p className="flex items-center gap-2 font-medium">
        <RaisingDot />
        {OPEN_NOW}
      </p>
      <ul className="mt-3 flex flex-col gap-2.5">
        {rfps.map((entry, position) => {
          const content = entry.content as FeedGrantContent;
          const { usd, word } = rfpAmount(content);
          return (
            <li key={entry.id} className="flex min-w-0 items-baseline gap-3 leading-snug">
              <span className={cn(AMOUNT, 'min-w-[5ch] shrink-0 font-semibold', tone.ink)}>
                {formatCompactAmount(usd, { wholeThousands: true })}
                <span className="sr-only"> {word}</span>
              </span>
              <Link
                href={buildWorkUrl({
                  id: content.id,
                  slug: content.slug,
                  contentType: 'funding_request',
                })}
                onClick={() => analytics.cardOpened('rfp', content.id, position)}
                onMouseEnter={() => setShown(entry)}
                onFocus={() => setShown(entry)}
                onBlur={() => setShown(null)}
                className={cn(
                  'min-w-0 text-pretty font-medium underline-offset-4 [overflow-wrap:anywhere] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current',
                  shown?.id === entry.id && 'underline'
                )}
              >
                {content.grant.shortTitle || content.title}
                {isAwardMechanism(content.grant.fundingMechanism) && (
                  <KindBadge kind="prize" className="ml-2 -translate-y-px" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
