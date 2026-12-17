'use client';

import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { formatCompactAmount } from '@/utils/currency';
import { cn } from '@/utils/styles';
import { useHomeAnalytics } from '../homeAnalytics';
import { AMOUNT, RaisingDot } from '../OpenFundingCard';
import { OPEN_CALLS } from './content';
import { KindBadge } from './KindBadge';
import type { RailRfp } from './railRfps';
import { useVisitor } from './side';

/** How long the square keeps a preview after the pointer leaves, so moving between two does not flash. */
const LINGER = 120;

/** How many funders' faces show before the rest are counted. */
const FACES = 3;

/** "$1M": the amount alone, the same figure as on the homepage. */
export function Money({
  rfp,
  className,
  amountClassName,
}: {
  readonly rfp: RailRfp;
  readonly className?: string;
  /** The amount's own size, where it is larger than what it is. */
  readonly amountClassName?: string;
}) {
  return (
    <span className={className}>
      <span className={cn(AMOUNT, 'font-semibold tracking-[-0.03em]', amountClassName)}>
        {formatCompactAmount(rfp.usd, { wholeThousands: true })}
      </span>
    </span>
  );
}

/** Who funded it: up to three faces, the rest as "+14". Nothing before the first. */
export function Funders({
  rfp,
  size = 'xs',
  ringColorClass,
}: {
  readonly rfp: RailRfp;
  readonly size?: 'xs' | 'sm';
  readonly ringColorClass?: string;
}) {
  if (rfp.funders === 0) return null;
  return (
    <AvatarStack
      // Pictures only, without links to profiles: they sit inside the RFP's link.
      items={rfp.faces.slice(0, FACES).map(({ src, alt }) => ({ src, alt }))}
      size={size}
      maxItems={FACES}
      spacing={-8}
      showLabel={false}
      showExtraCount
      totalItemsCount={rfp.funders}
      disableTooltip
      ringColorClass={ringColorClass}
    />
  );
}

/**
 * Shows an RFP on the square while it is pointed at, and lets it go a moment
 * after; gone from the page, the square goes back to itself.
 */
function usePointPreview(onPreview: (rfp: RailRfp | null) => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback(
    (rfp: RailRfp) => {
      if (timer.current) clearTimeout(timer.current);
      onPreview(rfp);
    },
    [onPreview]
  );
  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onPreview(null), LINGER);
  }, [onPreview]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      onPreview(null);
    },
    [onPreview]
  );
  return { show, hide };
}

/**
 * A link to one RFP that counts the click and, for a mouse or a keyboard (not
 * a tap), previews it on the square.
 */
function RailLink({
  rfp,
  position,
  preview,
  children,
}: {
  readonly rfp: RailRfp;
  readonly position: number;
  readonly preview: ReturnType<typeof usePointPreview>;
  readonly children: ReactNode;
}) {
  const analytics = useHomeAnalytics();
  return (
    <Link
      href={rfp.href}
      onClick={() => analytics.cardOpened('rfp', rfp.id, position)}
      onPointerEnter={(event) => event.pointerType === 'mouse' && preview.show(rfp)}
      onPointerLeave={preview.hide}
      onFocus={(event) => event.currentTarget.matches(':focus-visible') && preview.show(rfp)}
      onBlur={preview.hide}
      className="group flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
    >
      {children}
    </Link>
  );
}

/**
 * One RFP as the rail shows it, inside its link: its cover beside its title,
 * its money and its funders' faces.
 */
export function RfpRow({ rfp }: { readonly rfp: RailRfp }) {
  const { tone } = useVisitor();
  return (
    <>
      <span
        className={cn(
          'relative h-11 w-11 shrink-0 overflow-hidden right-sidebar:h-16 right-sidebar:w-16',
          tone.fill
        )}
      >
        {rfp.cover && (
          <Image
            src={rfp.cover}
            alt=""
            fill
            sizes="64px"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
          />
        )}
      </span>
      <span className="min-w-0 leading-snug">
        <span className="block truncate font-medium underline-offset-4 group-hover:underline right-sidebar:line-clamp-2 right-sidebar:whitespace-normal">
          {rfp.title}
          {rfp.prize && <KindBadge kind="prize" className="ml-2 -translate-y-px" />}
        </span>
        <span className="mt-1 flex min-w-0 items-center gap-2.5 text-[13px]">
          <Money
            rfp={rfp}
            className={cn('shrink-0', tone.ink)}
            amountClassName="text-[15px] right-sidebar:text-[16px]"
          />
          {/* Too narrow for the faces: a landscape tablet's column, and the rail below 1280px. */}
          <span className="shrink-0 [@media(min-width:768px)_and_(max-width:1099px)_and_(orientation:landscape)]:hidden [@media(min-width:1100px)_and_(max-width:1279px)]:hidden">
            <Funders rfp={rfp} />
          </span>
        </span>
      </span>
    </>
  );
}

/**
 * The open calls with the most money, as the homepage ranks them, the same on
 * both tabs: each a small cover beside its title, its money and its funders'
 * faces (three, then "+14"). Pointed at, one shows on the square. A phone
 * shows two, a short phone one. Shown, heading and all, once they have loaded.
 */
export function Rail({
  rfps,
  onPreview,
  className,
}: {
  readonly rfps: readonly RailRfp[];
  readonly onPreview: (rfp: RailRfp | null) => void;
  readonly className?: string;
}) {
  const { tone } = useVisitor();
  const preview = usePointPreview(onPreview);
  // Nothing, not even its heading, until the RFPs have come; then all of it at once.
  if (rfps.length === 0) return null;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.4 } }}
      className={cn('text-[14px]', className)}
    >
      <p className="flex items-center gap-2 font-medium">
        <RaisingDot fillClassName={tone.fill} />
        {OPEN_CALLS}
      </p>
      <ul className="mt-2.5 flex flex-col gap-2.5 right-sidebar:mt-3 right-sidebar:gap-3">
        {rfps.map((rfp, position) => (
          <li
            key={rfp.key}
            className={cn(
              position === 2 && 'hidden tablet:block',
              // A short phone has room for one under the square.
              position === 1 && '[@media(max-width:767px)_and_(max-height:720px)]:hidden'
            )}
          >
            <RailLink rfp={rfp} position={position} preview={preview}>
              <RfpRow rfp={rfp} />
            </RailLink>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
