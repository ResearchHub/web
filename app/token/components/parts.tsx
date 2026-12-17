'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AnimatedResearchCoin from '@/components/ResearchCoin/AnimatedResearchCoin/AnimatedResearchCoin';
import { useAuthenticatedAction } from '@/contexts/AuthModalContext';
import { cn } from '@/utils/styles';

export const FRAME = 'mx-auto w-full max-w-[1240px] px-5 tablet:px-10';

export const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4';

export const SECTION_TITLE =
  'text-[32px] font-semibold leading-none tracking-[-0.04em] tablet:text-[44px]';

/** A section title's eyebrow: the section's name in blue, right above the title. */
export function SectionMark({ children }: { readonly children: ReactNode }) {
  return <p className="text-sm font-semibold text-primary-600">{children}</p>;
}

/** Earning starts in the wallet, after sign-in. */
export function useStartEarning() {
  const router = useRouter();
  const { executeAuthenticatedAction } = useAuthenticatedAction();
  return () => executeAuthenticatedAction(() => router.push('/wallet'));
}

/** How big the coin is for its box's width, in px. */
export interface CoinFit {
  readonly min: number;
  readonly max: number;
  /** The diameter as a share of the box's width. */
  readonly ratio: number;
}

/** The turning coin, centred and sized from its box's width (it is sized in px). */
export function Coin({ fit: { min, max, ratio } }: { readonly fit: CoinFit }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize(Math.round(Math.max(min, Math.min(max, el.clientWidth * ratio))));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [min, max, ratio]);

  return (
    <div ref={ref} aria-hidden className="flex w-full justify-center">
      {size > 0 && <AnimatedResearchCoin size={size} spinDuration={7} motes={false} />}
    </div>
  );
}

/** A link to a page of ours, a place on this one, or out to another site in a new tab. */
export function UseLink({
  href,
  className,
  children,
}: {
  readonly href: string;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  const external = href.startsWith('http');
  return (
    <Link
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={cn(FOCUS, className)}
    >
      {children}
    </Link>
  );
}
