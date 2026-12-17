'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { formatCompactAmount } from '@/utils/currency';
import { cn } from '@/utils/styles';
import { AMOUNT, CardFunders } from '../OpenFundingCard';
import { PREVIEW } from './content';
import { KindBadge } from './KindBadge';
import type { RailRfp } from './railRfps';

/** Dark at the top and over the lower part, where the words are, as on the two the steps follow. */
const SHADE =
  'bg-[linear-gradient(to_bottom,rgba(11,21,48,0.9),rgba(11,21,48,0.82)_36%,rgba(11,21,48,0.15)_50%,rgba(11,21,48,0.15)_54%,rgba(11,21,48,0.9)_70%,rgba(11,21,48,0.95))]';

/**
 * The square, while an open RFP on the rail is pointed at, laid out as the
 * two the steps follow: its cover, its kind and title, who put it up, what it
 * is after, its money and what that is ("$300K goal"), its timing, and who
 * has funded it. The money and funders come from the live feed; the line and
 * the timing from its own page, where there is one.
 */
export function RailPreview({ rfp }: { readonly rfp: RailRfp }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.25 } }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      className="pointer-events-none absolute inset-0 z-[5] isolate flex flex-col justify-between overflow-hidden bg-navy p-[6.4cqmin] text-white [container-type:size]"
    >
      {rfp.cover && (
        <>
          <Image
            src={rfp.cover}
            alt=""
            fill
            sizes="(min-width: 1100px) 41vw, 100vw"
            className="-z-[1] object-cover"
          />
          <span aria-hidden className={cn('absolute inset-0 -z-[1]', SHADE)} />
        </>
      )}

      <div>
        <p className="flex">
          <KindBadge
            kind={rfp.prize ? 'prize' : 'open'}
            onDark
            className="px-[1.2cqmin] text-[2.8cqmin] [&>svg]:h-[3cqmin] [&>svg]:w-[3cqmin]"
          />
        </p>
        <h3 className="mt-[2.4cqmin] line-clamp-3 text-balance text-[7.4cqmin] font-semibold leading-[1.04] tracking-[-0.04em]">
          {rfp.title}
        </h3>
        {rfp.organization && (
          <p className="mt-[2cqmin] text-[3.6cqmin] font-medium text-white/80">
            {PREVIEW.by} {rfp.organization}
          </p>
        )}
        {rfp.description && (
          <p className="mt-[2.4cqmin] max-w-[30em] text-pretty text-[3.6cqmin] leading-[1.35] text-white/80">
            {rfp.description}
          </p>
        )}
      </div>

      <div>
        <ul className="text-[3.9cqmin] leading-[1.35] text-white/90">
          <li>
            <span className={AMOUNT}>{formatCompactAmount(rfp.usd, { wholeThousands: true })}</span>{' '}
            {rfp.word}
          </li>
          {rfp.facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        {rfp.funders > 0 && (
          <div className="mt-[3.4cqmin] text-[3.4cqmin]">
            <CardFunders total={rfp.funders} faces={rfp.faces} />
          </div>
        )}
      </div>
    </motion.div>
  );
}
