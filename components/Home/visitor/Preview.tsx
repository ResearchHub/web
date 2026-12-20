'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { formatCompactAmount } from '@/utils/currency';
import { cn } from '@/utils/styles';
import { AMOUNT, CardFunders } from '../OpenFundingCard';
import { Amounts } from './Amounts';
import { PLACES, PREVIEW } from './content';
import type { ShownRfp } from './examples';
import { KindBadge } from './KindBadge';

/**
 * Dark over the top, where the title and its line are, and over the lower
 * part, where the facts are; the cover shows between. Covers often carry their own lettering, so the lower part is
 * nearly solid.
 */
const SHADE =
  'bg-[linear-gradient(to_bottom,rgba(11,21,48,0.9),rgba(11,21,48,0.82)_36%,rgba(11,21,48,0.15)_50%,rgba(11,21,48,0.15)_54%,rgba(11,21,48,0.9)_70%,rgba(11,21,48,0.95))]';

/**
 * The square, while a real RFP under it is pointed at: that RFP's cover in
 * its own colours, its kind, title and what it is after (a prize's three
 * places too), its amounts and deadline, and who has funded it. The facts are the call's own;
 * the cover and the funders come from the live feed.
 */
export function Preview({ rfp, entry }: { readonly rfp: ShownRfp; readonly entry?: FeedEntry }) {
  const content = entry?.content as FeedGrantContent | undefined;
  const cover = content?.previewImage;
  const funders = content?.grant.fundingPool?.contributors;
  const organization = rfp.named ? content?.grant.organization : null;
  const { prizes } = rfp;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.25 } }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      className="pointer-events-none absolute inset-0 z-[5] isolate flex flex-col justify-between overflow-hidden bg-navy p-[6.4cqmin] text-white [container-type:size]"
    >
      {cover && (
        <>
          <Image
            src={cover}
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
            kind={rfp.kind}
            onDark
            className="px-[1.2cqmin] text-[2.8cqmin] [&>svg]:h-[3cqmin] [&>svg]:w-[3cqmin]"
          />
        </p>
        <h3 className="mt-[2.4cqmin] text-balance text-[7.4cqmin] font-semibold leading-[1.04] tracking-[-0.04em]">
          {rfp.title}
        </h3>
        {organization && (
          <p className="mt-[2cqmin] text-[3.6cqmin] font-medium text-white/80">
            {PREVIEW.by} {organization}
          </p>
        )}
        <p className="mt-[2.4cqmin] max-w-[30em] text-pretty text-[3.6cqmin] leading-[1.35] text-white/80">
          {rfp.description}
        </p>
      </div>

      <div>
        {prizes && (
          <ol className="mb-[3.4cqmin] flex gap-[1.6cqmin]">
            {prizes.map((amount, place) => (
              <li
                key={PLACES[place]}
                className="border border-white/40 bg-navy px-[2.6cqmin] py-[1.8cqmin]"
              >
                <span className="block text-[3.2cqmin] font-medium text-white/75">
                  {PLACES[place]}
                </span>
                <span className={cn(AMOUNT, 'text-[5.2cqmin] font-semibold leading-none')}>
                  {formatCompactAmount(amount, { wholeThousands: true })}
                </span>
              </li>
            ))}
          </ol>
        )}
        <ul className="text-[3.9cqmin] leading-[1.35] text-white/90">
          {rfp.facts.map((fact) => (
            <li key={fact}>
              <Amounts text={fact} />
            </li>
          ))}
        </ul>
        {funders && funders.total > 0 && (
          <div className="mt-[3.4cqmin] text-[3.4cqmin]">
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
      </div>
    </motion.div>
  );
}
