'use client';

import { formatUsd } from '@/components/RfpLanding/liveRfp';
import { useOnScreen } from '@/components/RfpLanding/useOnScreen';
import { cn } from '@/utils/styles';
import { callStatus, type RfpView } from '../data/rfp';
import { HowToApplyLink, StudiesLink, WriteLetterButton } from './Actions';

/**
 * The page's action, pinned to the bottom of the screen. It shows as soon as
 * the hero's buttons (marked `data-knots-hero-cta`) scroll off screen and
 * stays for the rest of the page. A floating bar on wide screens, a
 * full-width bar on phones.
 */
export function ActionDock({ rfp }: { rfp: RfpView }) {
  const ctaInView = useOnScreen('[data-knots-hero-cta]');

  return (
    <div
      className={cn(
        'pointer-events-none sticky bottom-0 z-40 flex justify-center transition-[transform,opacity] duration-500 ease-out tablet:bottom-5 tablet:px-6',
        ctaInView ? 'translate-y-[130%] opacity-0' : 'translate-y-0 opacity-100'
      )}
      aria-hidden={ctaInView}
      inert={ctaInView}
    >
      {/* Wide screens: a floating bar. */}
      <div className="pointer-events-auto hidden w-full max-w-[860px] items-center gap-4 rounded-full border border-[color:var(--k-line-2)] bg-[rgb(var(--k-night-rgb)/0.82)] py-2 pl-6 pr-2 shadow-[0_22px_60px_-20px_rgb(0_0_0/0.9)] backdrop-blur-xl tablet:flex">
        <span aria-hidden className="relative flex h-2 w-2 shrink-0">
          <span className="k-status-dot absolute inset-0 rounded-full bg-[var(--k-amber)]" />
          <span className="relative h-2 w-2 rounded-full bg-[var(--k-amber)]" />
        </span>
        <p className="min-w-0 flex-1 truncate text-[14px] text-[var(--k-soft)]">
          <span className="font-semibold text-[var(--k-text)]">Knots of Existence</span>
          {rfp.amountUsd > 0 && (
            <>
              <span className="mx-2 opacity-50">·</span>
              <span className="tabular-nums">{formatUsd(rfp.amountUsd)}</span>
            </>
          )}
          <span className="mx-2 opacity-50">·</span>
          {callStatus(rfp)}
        </p>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <HowToApplyLink placement="dock" className="mr-2 whitespace-nowrap" />
          <StudiesLink size="md" label="11 study ideas" />
          <WriteLetterButton size="md" />
        </div>
      </div>

      {/* Phones: a full-width bar. */}
      <div className="pointer-events-auto flex w-full gap-2 border-t border-[color:var(--k-line-2)] bg-[rgb(var(--k-night-rgb)/0.92)] px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5 backdrop-blur-xl tablet:hidden">
        <WriteLetterButton size="md" className="flex-1 px-3" />
        <StudiesLink size="md" label="11 ideas" className="px-4" />
      </div>
    </div>
  );
}
