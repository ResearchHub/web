'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { cn } from '@/utils/styles';
import { KindBadge } from './KindBadge';
import { Funders, Money } from './Rail';
import type { RailRfp } from './railRfps';

/** Dark over the top half, where a long title runs, and over the money at the foot. */
const SHADE =
  'bg-[linear-gradient(to_bottom,rgba(11,21,48,0.92),rgba(11,21,48,0.8)_42%,rgba(11,21,48,0.2)_60%,rgba(11,21,48,0.2)_64%,rgba(11,21,48,0.92)_84%)]';

/**
 * The square, while an open RFP on the rail is pointed at: its cover in its
 * own colours, its title, its money and who has funded it, all from the live
 * feed. (The two RFPs the steps follow have a fuller preview.)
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
        <p className="flex gap-[1.2cqmin]">
          <span className="px-[1.2cqmin] text-[2.8cqmin] font-semibold uppercase leading-[1.5] tracking-[0.06em] ring-1 ring-inset ring-white">
            RFP
          </span>
          {rfp.prize && (
            <KindBadge
              kind="prize"
              onDark
              className="px-[1.2cqmin] text-[2.8cqmin] [&>svg]:h-[3cqmin] [&>svg]:w-[3cqmin]"
            />
          )}
        </p>
        <h3 className="mt-[2.4cqmin] line-clamp-4 text-balance text-[6.6cqmin] font-semibold leading-[1.04] tracking-[-0.04em]">
          {rfp.title}
        </h3>
      </div>
      <div>
        <Money rfp={rfp} className="text-[5.2cqmin]" />
        {rfp.funders > 0 && (
          <div className="mt-[3cqmin]">
            <Funders rfp={rfp} size="sm" ringColorClass="ring-navy" />
          </div>
        )}
      </div>
    </motion.div>
  );
}
