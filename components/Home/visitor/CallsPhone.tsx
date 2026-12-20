'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { formatCompactAmount } from '@/utils/currency';
import { cn } from '@/utils/styles';
import { useHomeAnalytics } from '../homeAnalytics';
import { AMOUNT, RaisingDot } from '../OpenFundingCard';
import { OPEN_CALLS } from './content';
import { KindBadge } from './KindBadge';
import { FADE } from './parts';
import { Funders, Money, RfpRow } from './Rail';
import type { RailRfp } from './railRfps';
import type { CallLook } from './useCallsLook';
import { useVisitor } from './side';

/** How long the one-at-a-time look shows each call. */
const DWELL_MS = 4000;

/** Every RFP on /fund. */
const ALL_HREF = '/fund';
const SEE_ALL = 'See all';

/** Over each look: "Open calls", with the live dot, and a way to all of them. */
function Header({ all = false }: { readonly all?: boolean }) {
  const { tone } = useVisitor();
  return (
    <p className="flex items-center gap-2 font-medium">
      <RaisingDot fillClassName={tone.fill} />
      {OPEN_CALLS}
      {all && (
        <Link
          href={ALL_HREF}
          className="ml-auto inline-flex items-center gap-1 text-[13px] text-navy/60"
        >
          {SEE_ALL}
          <ArrowRight className="h-3 w-3" aria-hidden />
        </Link>
      )}
    </p>
  );
}

/** A link to one call that counts the tap. */
function CallLink({
  rfp,
  position,
  className,
  children,
}: {
  readonly rfp: RailRfp;
  readonly position: number;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  const analytics = useHomeAnalytics();
  return (
    <Link
      href={rfp.href}
      onClick={() => analytics.cardOpened('rfp', rfp.id, position)}
      className={cn(
        'group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current',
        className
      )}
    >
      {children}
    </Link>
  );
}

/** A cover under a navy shade, for words in white on it. */
function Shaded({ rfp, sizes }: { readonly rfp: RailRfp; readonly sizes: string }) {
  const { tone } = useVisitor();
  return (
    <>
      <span className={cn('absolute inset-0', tone.fill)} />
      {rfp.cover && <Image src={rfp.cover} alt="" fill sizes={sizes} className="object-cover" />}
      <span className="absolute inset-0 bg-gradient-to-t from-navy via-navy/55 to-navy/0" />
    </>
  );
}

/** A: covers side by side, swiped across; the second peeks in. */
function Swipe({ rfps }: { readonly rfps: readonly RailRfp[] }) {
  return (
    <div className="text-[14px]">
      <Header />
      <ul className="-mx-5 mt-2.5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-5 px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {rfps.map((rfp, position) => (
          <li key={rfp.key} className="w-[68%] shrink-0 snap-start">
            <CallLink
              rfp={rfp}
              position={position}
              className="relative block h-[104px] overflow-hidden text-white [@media(max-width:767px)_and_(max-height:720px)]:h-[70px]"
            >
              <Shaded rfp={rfp} sizes="260px" />
              <span className="absolute inset-x-3 bottom-2.5">
                <span className="line-clamp-2 text-[13.5px] font-medium leading-snug">
                  {rfp.title}
                </span>
                <Money rfp={rfp} className="mt-0.5 block text-[12.5px]" />
              </span>
              {rfp.prize && <KindBadge kind="prize" className="absolute left-3 top-2.5" />}
            </CallLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** B: one call at a time, the next fading in every few seconds; the dashes pick one. */
function OneAtATime({ rfps }: { readonly rfps: readonly RailRfp[] }) {
  const { tone } = useVisitor();
  const still = useReducedMotion();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (still || rfps.length < 2) return;
    const timer = setInterval(() => setShown((i) => (i + 1) % rfps.length), DWELL_MS);
    return () => clearInterval(timer);
  }, [still, rfps.length, shown]);
  const rfp = rfps[shown % rfps.length];
  if (!rfp) return null;
  return (
    <div className="text-[14px]">
      <div className="flex items-center">
        <Header />
        <span className="ml-auto flex gap-1.5">
          {rfps.map((other, i) => (
            <button
              key={other.key}
              type="button"
              aria-label={other.title}
              aria-current={i === shown}
              onClick={() => setShown(i)}
              className="flex h-6 items-center"
            >
              <span
                className={cn(
                  'h-[3px] w-4 transition-colors',
                  i === shown ? tone.fill : 'bg-navy/15'
                )}
              />
            </button>
          ))}
        </span>
      </div>
      <div className="mt-2 h-11">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={rfp.key} {...FADE}>
            <CallLink rfp={rfp} position={shown} className="flex items-center gap-3">
              <RfpRow rfp={rfp} />
            </CallLink>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** C: one line for all of them: their covers overlapping, their money, then /fund. */
function OneLine({ rfps }: { readonly rfps: readonly RailRfp[] }) {
  const { tone } = useVisitor();
  return (
    <Link href={ALL_HREF} className="group flex items-center gap-3.5 text-[14px]">
      <span className="flex shrink-0">
        {rfps.map((rfp, i) => (
          <span
            key={rfp.key}
            className={cn(
              'relative h-10 w-10 overflow-hidden ring-2 ring-white',
              tone.fill,
              i > 0 && '-ml-3'
            )}
          >
            {rfp.cover && (
              <Image src={rfp.cover} alt="" fill sizes="40px" className="object-cover" />
            )}
          </span>
        ))}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-medium">
          <RaisingDot fillClassName={tone.fill} />
          {OPEN_CALLS}
        </span>
        <span className={cn('mt-0.5 block truncate text-[13px]', AMOUNT, tone.ink)}>
          {rfps.map(({ usd }) => formatCompactAmount(usd, { wholeThousands: true })).join(' · ')}
        </span>
      </span>
      <ArrowRight
        className="ml-auto h-4 w-4 shrink-0 text-navy/50 transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}

/** D: the call with the most money as a wide cover, the rest one tap away on /fund. */
function Banner({ rfps }: { readonly rfps: readonly RailRfp[] }) {
  const rfp = rfps[0];
  if (!rfp) return null;
  return (
    <div className="text-[14px]">
      <Header all />
      <CallLink
        rfp={rfp}
        position={0}
        className="relative mt-2.5 block h-[112px] overflow-hidden text-white [@media(max-width:767px)_and_(max-height:720px)]:h-[74px]"
      >
        <Shaded rfp={rfp} sizes="400px" />
        <span className="absolute inset-x-3.5 bottom-3">
          <span className="line-clamp-2 text-[15px] font-semibold leading-snug [@media(max-width:767px)_and_(max-height:720px)]:line-clamp-1">
            {rfp.title}
          </span>
          <span className="mt-1 flex items-center gap-2.5 text-[13px]">
            <Money rfp={rfp} />
            <Funders rfp={rfp} ringColorClass="ring-navy" />
          </span>
        </span>
      </CallLink>
    </div>
  );
}

/** E: words only: each call's money, then its title, a line each. */
function Words({ rfps }: { readonly rfps: readonly RailRfp[] }) {
  const { tone } = useVisitor();
  return (
    <div className="text-[14px]">
      <Header all />
      <ul className="mt-2 flex flex-col gap-1.5">
        {rfps.map((rfp, position) => (
          <li
            key={rfp.key}
            className={cn(
              position === 2 && '[@media(max-width:767px)_and_(max-height:720px)]:hidden'
            )}
          >
            <CallLink rfp={rfp} position={position} className="flex items-baseline gap-3">
              <span className={cn('w-[3.4em] shrink-0 font-semibold', AMOUNT, tone.ink)}>
                {formatCompactAmount(rfp.usd, { wholeThousands: true })}
              </span>
              <span className="min-w-0 truncate font-medium underline-offset-4 group-hover:underline">
                {rfp.title}
              </span>
            </CallLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A phone's open calls under the square, in the look `?calls=` asks for (review only). */
export function CallsPhone({
  look,
  rfps,
  className,
}: {
  readonly look: Exclude<CallLook, 'now'>;
  readonly rfps: readonly RailRfp[];
  readonly className?: string;
}) {
  const Look = { a: Swipe, b: OneAtATime, c: OneLine, d: Banner, e: Words }[look];
  // Nothing until the RFPs have come, as on the rail.
  if (rfps.length === 0) return null;
  return (
    <div className={className}>
      <Look rfps={rfps} />
    </div>
  );
}
