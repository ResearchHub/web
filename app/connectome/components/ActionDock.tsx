'use client';

import { useEffect, useState } from 'react';
import { formatUsd, formatUsdShort } from '@/components/RfpLanding/liveRfp';
import { cn } from '@/utils/styles';
import { APPLY_SHORT, CALL_NAME, FUND_SHORT } from '../data/content';
import { RAISE, callStatus, type RfpView } from '../data/rfp';
import { ApplyButton, FundButton, HowToApplyLink } from './Actions';
import { Faces } from './Faces';
import { Track } from './Track';

/**
 * Whether the hero's buttons have scrolled away above the top of the screen.
 * Buttons that start below the first screen (a long hero on a phone) have
 * not been passed yet, so the bar does not cover the box they sit in. It is
 * measured on scroll, once a frame: a jump straight from the foot of the
 * page to its top crosses the buttons without ever showing them, which an
 * observer of their visibility would miss.
 */
function usePassed(selector: string): boolean {
  const [passed, setPassed] = useState(false);

  useEffect(() => {
    const el = document.querySelector(selector);
    if (!el) {
      setPassed(true);
      return;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      setPassed(el.getBoundingClientRect().bottom < 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [selector]);

  return passed;
}

/**
 * "$250,000 raised", "$125,000 raised toward $1M" on a raise, or the call's
 * name before its RFP is loaded.
 */
function Raised({ rfp, short = false }: { rfp: RfpView; short?: boolean }) {
  if (rfp.grantId == null) {
    return <span className="font-semibold text-[var(--cn-text)]">{CALL_NAME}</span>;
  }
  const amount = RAISE ? rfp.raisedUsd : rfp.totalUsd;
  return (
    <>
      <span className="font-semibold tabular-nums text-[var(--cn-text)]">
        {short ? formatUsdShort(amount) : formatUsd(amount)}
      </span>{' '}
      raised{RAISE && ` toward ${formatUsdShort(RAISE.goalUsd)}`}
    </>
  );
}

function Status({ rfp }: { rfp: RfpView }) {
  return (
    <span className={cn(rfp.status === 'OPEN' && 'font-medium text-[var(--cn-accent)]')}>
      {callStatus(rfp)}
    </span>
  );
}

/**
 * The page's two actions and the pool, pinned to the bottom of the screen:
 * who has given, what has been raised (on its track, for a raise), whether
 * the call is open, "How to apply", and both buttons, the filled one last on
 * wide screens and first on phones. It shows once the hero's buttons
 * (marked `data-connectome-hero-cta`) have scrolled away and stays for the
 * rest of the page. A floating bar on wide screens, a full-width bar on
 * phones.
 */
export function ActionDock({ rfp }: { rfp: RfpView }) {
  const shown = usePassed('[data-connectome-hero-cta]');
  const loaded = rfp.grantId != null;

  return (
    <div
      className={cn(
        'pointer-events-none sticky bottom-0 z-40 flex justify-center transition-[transform,opacity] duration-500 ease-out tablet:bottom-5 tablet:px-6',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-[130%] opacity-0'
      )}
      data-bottom-bar="dock"
      aria-hidden={!shown}
      inert={!shown}
    >
      {/* Wide screens: a floating bar. */}
      <div className="pointer-events-auto hidden w-full max-w-[920px] items-center gap-3.5 rounded-full border border-[color:var(--cn-line-2)] bg-[rgb(var(--cn-ground-rgb)/0.86)] py-2 pl-3 pr-2 shadow-[0_22px_60px_-20px_rgb(var(--cn-text-rgb)/0.24)] backdrop-blur-xl tablet:flex">
        <Faces rfp={rfp} size={32} />
        <div className="min-w-0 flex-1 pl-0.5">
          <p className="truncate text-[14.5px] text-[var(--cn-soft)]">
            <Raised rfp={rfp} />
            <span className="mx-2 opacity-50">·</span>
            <Status rfp={rfp} />
          </p>
          {RAISE && loaded && <Track rfp={rfp} raise={RAISE} className="mt-1.5 max-w-[280px]" />}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {/* Below 1024px there is room for the amount and status or for this link, not both. */}
          <HowToApplyLink
            placement="dock"
            className="mr-2 hidden whitespace-nowrap lg:inline-flex"
          />
          {RAISE ? (
            <>
              <ApplyButton size="md" />
              <FundButton size="md" />
            </>
          ) : (
            <>
              <FundButton size="md" />
              <ApplyButton size="md" />
            </>
          )}
        </div>
      </div>

      {/* Phones: a full-width bar. */}
      <div className="pointer-events-auto w-full border-t border-[color:var(--cn-line-2)] bg-[rgb(var(--cn-ground-rgb)/0.95)] px-4 pb-[max(calc(10px+env(safe-area-inset-bottom)),var(--covered-bottom,0px))] pt-2.5 backdrop-blur-xl tablet:hidden">
        <div className="mb-2 flex items-center justify-between gap-3 text-[13px] text-[var(--cn-soft)]">
          <span className="flex min-w-0 items-center gap-2">
            <Faces rfp={rfp} size={22} />
            <span className="truncate">
              <Raised rfp={rfp} short={RAISE != null} />
            </span>
          </span>
          <Status rfp={rfp} />
        </div>
        {RAISE && loaded && <Track rfp={rfp} raise={RAISE} className="mb-2.5" />}
        <div className="flex gap-2">
          {RAISE ? (
            <>
              <FundButton size="md" className="min-w-0 flex-[3] px-3" />
              <ApplyButton size="md" label={APPLY_SHORT} className="flex-[2] px-3" />
            </>
          ) : (
            <>
              <ApplyButton size="md" className="min-w-0 flex-[3] px-3" />
              <FundButton size="md" label={FUND_SHORT} className="flex-[2] px-3" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
