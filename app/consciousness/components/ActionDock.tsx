'use client';

import { Plus } from 'lucide-react';
import { useRfpTabs } from '@/components/RfpLanding/tabs/RfpTabsContext';
import { useActionDock } from '@/components/RfpLanding/tabs/useActionDock';
import { formatDateShort, formatUsd, formatUsdShort, type RfpView } from '../data/rfp';
import { AddToPoolButton, SubmitProposalButton, useOrchActions } from './OrchActions';
import { BackerFaces, PoolBar } from './PoolPanel';

/** The buttons the bar repeats: the hero's, and the pool's on the Proposals tab. */
const HERO_CTA = '[data-orch-hero-cta]';

/**
 * Both actions and the pool's progress, pinned to the bottom of the screen,
 * on the page shown before its RFP is loaded. It shows once the hero's
 * buttons (marked `data-orch-hero-cta`) have scrolled away and stays for the
 * rest of the page (`useActionDock`). A floating bar on wide screens, a
 * full-width bar on phones.
 */
export function ActionDock({ rfp }: { rfp: RfpView }) {
  const { props } = useActionDock(HERO_CTA);
  const pool = rfp;

  return (
    <div {...props}>
      {/* Wide screens: a floating bar. */}
      <div className="pointer-events-auto hidden w-full max-w-[920px] items-center gap-4 rounded-full border border-[color:rgb(var(--o-gold-rgb)/0.3)] bg-[rgb(var(--o-ink2-rgb)/0.96)] py-2.5 pl-2.5 pr-2.5 shadow-[0_18px_50px_-14px_rgb(var(--o-text-rgb)/0.45),0_0_0_4px_rgb(var(--o-gold-rgb)/0.06)] tablet:flex">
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
      <div className="pointer-events-auto w-full border-t border-[color:rgb(var(--o-gold-rgb)/0.3)] bg-[rgb(var(--o-ink2-rgb)/0.97)] px-4 pb-[max(calc(10px+env(safe-area-inset-bottom)),var(--covered-bottom,0px))] pt-2.5 shadow-[0_-12px_32px_-12px_rgb(var(--o-text-rgb)/0.3)] tablet:hidden">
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
 * so three actions still read as one calm line. Its place, and when it shows,
 * are the tabs' (`useActionDock`).
 */
export function TabbedActionDock({ rfp }: { rfp: RfpView }) {
  const { props } = useActionDock(HERO_CTA);
  const { startDiscussion } = useRfpTabs();
  const { submitProposal } = useOrchActions();

  return (
    <div {...props}>
      <div className="pointer-events-auto hidden w-full max-w-[900px] shrink-0 items-center gap-2 min-[960px]:gap-4 rounded-full border border-[color:rgb(var(--o-gold-rgb)/0.3)] bg-[rgb(var(--o-ink2-rgb)/0.96)] py-2.5 pl-5 pr-2.5 shadow-[0_18px_50px_-14px_rgb(var(--o-text-rgb)/0.45),0_0_0_4px_rgb(var(--o-gold-rgb)/0.06)] tablet:flex">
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
          <button type="button" onClick={startDiscussion} className={QUIET}>
            <Plus aria-hidden className="h-4 w-4" strokeWidth={2.2} />
            Add your theory
          </button>
          <button type="button" onClick={submitProposal} className={QUIET}>
            Submit a proposal
          </button>
          <AddToPoolButton size="md" className="ml-2" />
        </div>
      </div>

      <div className="pointer-events-auto w-full border-t border-[color:rgb(var(--o-gold-rgb)/0.3)] bg-[rgb(var(--o-ink2-rgb)/0.97)] px-4 pb-[max(calc(10px+env(safe-area-inset-bottom)),var(--covered-bottom,0px))] pt-2.5 shadow-[0_-12px_32px_-12px_rgb(var(--o-text-rgb)/0.3)] tablet:hidden">
        <div className="mb-2 flex min-h-7 items-center gap-2.5 text-[12px] text-[var(--o-mute)]">
          <BackerFaces rfp={rfp} size={22} max={3} />
          <span className="shrink-0">
            <span className="font-semibold tabular-nums text-[var(--o-text)]">
              {formatUsdShort(rfp.raisedUsd)}
            </span>{' '}
            of {formatUsdShort(rfp.goalUsd)}
          </span>
          <PoolBar rfp={rfp} className="h-1 flex-1" />
        </div>
        <div className="flex gap-2">
          <AddToPoolButton size="md" label="Fund" className="flex-1 px-2" />
          <SubmitProposalButton size="md" label="Propose" className="flex-1 px-2 [&>svg]:hidden" />
          <button
            type="button"
            onClick={startDiscussion}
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
