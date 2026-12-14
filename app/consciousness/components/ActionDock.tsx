'use client';

import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '@/utils/styles';
import { formatDateShort, formatUsd, formatUsdShort, type RfpView } from '../data/rfp';
import { AddToPoolButton, SubmitProposalButton, useOrchActions } from './OrchActions';
import { BackerFaces, PoolBar } from './PoolPanel';
import { LiveDot } from './activity/LiveDot';
import { useRfpActivity } from './activity/RfpActivity';
import { useRfpTabs } from './RfpTabs';

/** Whether one of the buttons the bar repeats, marked `data-orch-hero-cta`, is on screen. */
function useCtaInView() {
  const [ctaInView, setCtaInView] = useState(true);

  useEffect(() => {
    // The hero's, and the one-line hero's over the other tabs: one shows at a time.
    const ctas = document.querySelectorAll('[data-orch-hero-cta]');
    if (ctas.length === 0) {
      setCtaInView(false);
      return;
    }
    const inView = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inView.add(e.target);
          else inView.delete(e.target);
        }
        setCtaInView(inView.size > 0);
      },
      // A button behind the pinned tabs is off screen too.
      { rootMargin: '-69px 0px 0px' }
    );
    ctas.forEach((cta) => io.observe(cta));
    return () => io.disconnect();
  }, []);

  return ctaInView;
}

/**
 * Both actions and the pool's progress, pinned to the bottom of the screen.
 * It shows as soon as the hero's buttons (marked `data-orch-hero-cta`) scroll
 * off screen and stays for the rest of the page. A floating bar on wide
 * screens, a full-width bar on phones.
 */
export function ActionDock({ rfp }: { rfp: RfpView }) {
  const ctaInView = useCtaInView();
  const pool = rfp;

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
      <div className="pointer-events-auto hidden w-full max-w-[920px] items-center gap-4 rounded-full border border-[color:rgb(var(--o-gold-rgb)/0.3)] bg-[rgb(var(--o-ink2-rgb)/0.96)] py-2.5 pl-2.5 pr-2.5 shadow-[0_18px_50px_-14px_rgb(var(--o-text-rgb)/0.45),0_0_0_4px_rgb(var(--o-gold-rgb)/0.06)] backdrop-blur-xl tablet:flex">
        <span className="pl-2">
          <BackerFaces rfp={rfp} size={30} max={4} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] leading-tight text-[var(--o-soft)]">
            <span className="font-semibold tabular-nums text-[var(--o-text)]">
              {formatUsd(pool.raisedUsd)}
            </span>{' '}
            raised toward {formatUsdShort(pool.goalUsd)}
            <span className="mx-2 opacity-50">·</span>
            Phase 1 ends {formatDateShort(pool.goalBy)}
          </p>
          <PoolBar rfp={rfp} className="mt-2 h-1.5 max-w-[300px]" />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <SubmitProposalButton size="sm" className="h-11 px-5" />
          <AddToPoolButton size="md" />
        </div>
      </div>

      {/* Phones: a full-width bar. */}
      <div className="pointer-events-auto w-full border-t border-[color:rgb(var(--o-gold-rgb)/0.3)] bg-[rgb(var(--o-ink2-rgb)/0.97)] px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-12px_32px_-12px_rgb(var(--o-text-rgb)/0.3)] backdrop-blur-xl tablet:hidden">
        <p className="mb-2 flex items-center justify-between text-[12px] text-[var(--o-mute)]">
          <span>
            <span className="font-semibold tabular-nums text-[var(--o-text)]">
              {formatUsdShort(pool.raisedUsd)}
            </span>{' '}
            raised toward {formatUsdShort(pool.goalUsd)}
          </span>
          <span>Phase 1 ends {formatDateShort(pool.goalBy)}</span>
        </p>
        <PoolBar rfp={rfp} className="mb-2.5 h-1" />
        <div className="flex gap-2">
          <AddToPoolButton size="md" className="flex-[3] px-3" />
          <SubmitProposalButton size="md" className="flex-[2] px-3" label="Propose" />
        </div>
      </div>
    </div>
  );
}

const QUIET =
  'flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[14px] min-[960px]:px-3.5 min-[960px]:text-[14.5px] font-medium text-[var(--o-text)] transition-colors hover:bg-[rgb(var(--o-text-rgb)/0.08)]';

/**
 * The bar under the page's tabs: the amount raised and all three ways to take
 * part. Only Fund is filled; on wide screens the other two are plain words,
 * so three actions still read as one calm line.
 */
function TabDock({ rfp }: { rfp: RfpView }) {
  const ctaInView = useCtaInView();
  const { tab, startTheory, showActivity } = useRfpTabs();
  const { submitProposal } = useOrchActions();
  const { railFolded, openPanel, weekCount } = useRfpActivity();

  return (
    <div
      className={cn(
        // No height of its own on wide screens, so the activity beside the
        // page runs to the bottom; the padding keeps it clear of that column.
        'pointer-events-none sticky bottom-0 z-40 flex justify-center transition-[transform,opacity] duration-500 ease-out tablet:bottom-5 tablet:h-0 tablet:items-end tablet:px-6',
        tab === 'call' && 'tablet:pr-[104px]',
        tab === 'call' && !railFolded && 'sidebar-compact:pr-[376px]',
        ctaInView
          ? 'translate-y-[130%] opacity-0 tablet:translate-y-28'
          : 'translate-y-0 opacity-100'
      )}
      aria-hidden={ctaInView}
      inert={ctaInView}
    >
      <div className="pointer-events-auto hidden w-full max-w-[900px] shrink-0 items-center gap-2 min-[960px]:gap-4 rounded-full border border-[color:rgb(var(--o-gold-rgb)/0.3)] bg-[rgb(var(--o-ink2-rgb)/0.96)] py-2.5 pl-5 pr-2.5 shadow-[0_18px_50px_-14px_rgb(var(--o-text-rgb)/0.45),0_0_0_4px_rgb(var(--o-gold-rgb)/0.06)] backdrop-blur-xl tablet:flex">
        {/* Small tablets have no room for them beside three actions. */}
        <span className="hidden min-[960px]:flex">
          <BackerFaces rfp={rfp} size={30} max={4} />
        </span>
        <div className="min-w-0 max-w-[230px] flex-1">
          <p className="truncate text-[14.5px] leading-tight text-[var(--o-soft)]">
            <span className="font-semibold tabular-nums text-[var(--o-text)]">
              {formatUsd(rfp.raisedUsd)}
            </span>{' '}
            of {formatUsdShort(rfp.goalUsd)}
          </p>
          <PoolBar rfp={rfp} className="mt-2 h-1.5" />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <button type="button" onClick={startTheory} className={QUIET}>
            <Plus aria-hidden className="h-4 w-4" strokeWidth={2.2} />
            Add your theory
          </button>
          <button type="button" onClick={submitProposal} className={QUIET}>
            Submit a proposal
          </button>
          <AddToPoolButton size="md" className="ml-2" />
        </div>
      </div>

      <div className="pointer-events-auto w-full border-t border-[color:rgb(var(--o-gold-rgb)/0.3)] bg-[rgb(var(--o-ink2-rgb)/0.97)] px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-12px_32px_-12px_rgb(var(--o-text-rgb)/0.3)] backdrop-blur-xl tablet:hidden">
        <div className="mb-2 flex min-h-7 items-center gap-2.5 text-[12px] text-[var(--o-mute)]">
          <BackerFaces rfp={rfp} size={22} max={3} />
          <span className="shrink-0">
            <span className="font-semibold tabular-nums text-[var(--o-text)]">
              {formatUsdShort(rfp.raisedUsd)}
            </span>{' '}
            of {formatUsdShort(rfp.goalUsd)}
          </span>
          <PoolBar rfp={rfp} className="h-1 flex-1" />
          {/* Phones have no room for the docked panel, so it opens from here. */}
          {showActivity && (
            <button
              type="button"
              onClick={() => openPanel()}
              className="flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-[color:var(--o-line-2)] px-2.5 font-semibold text-[var(--o-text)]"
            >
              {weekCount > 0 && <LiveDot className="h-1.5 w-1.5" />}
              Activity
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <AddToPoolButton size="md" label="Fund" className="flex-1 px-2" />
          <SubmitProposalButton size="md" label="Propose" className="flex-1 px-2 [&>svg]:hidden" />
          <button
            type="button"
            onClick={startTheory}
            className="o-btn o-btn-ghost h-11 flex-1 !gap-1 px-2 text-[14px]"
          >
            <Plus aria-hidden className="hidden h-4 w-4 min-[380px]:block" strokeWidth={2.2} />
            Add theory
          </button>
        </div>
      </div>
    </div>
  );
}

/** Each tab has its own buttons at the top, so the bar looks for them afresh. */
export function TabbedActionDock({ rfp }: { rfp: RfpView }) {
  const { tab } = useRfpTabs();
  return <TabDock key={tab} rfp={rfp} />;
}
