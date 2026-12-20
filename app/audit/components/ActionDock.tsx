'use client';

import { useOptionalRfpTabs } from '@/components/RfpLanding/tabs/RfpTabsContext';
import { useActionDock } from '@/components/RfpLanding/tabs/useActionDock';
import { cn } from '@/utils/styles';
import { formatDateShort, formatUsd, formatUsdShort, type RfpView } from '../data/rfp';
import { AddToPoolButton, DiscussButton, HowToApplyLink, SubmitProposalButton } from './Actions';
import { BackerFaces, PoolBar } from './Pool';

/**
 * Both actions and the pool's progress, pinned to the bottom of the screen,
 * as on /consciousness. With the tabs, "Join the discussion" takes the
 * how-to-apply link's place, and on phones a third button opens it. It
 * shows once the hero's buttons (marked `data-audit-hero-cta`, or the
 * Proposals tab's) have scrolled away and stays for the rest of the tab
 * (`useActionDock`). A floating bar on wide screens, a full-width bar on
 * phones.
 */
export function ActionDock({ rfp }: { rfp: RfpView }) {
  const { props } = useActionDock('[data-audit-hero-cta]');
  // With the tabs, how to apply is in the bar above them.
  const tabs = useOptionalRfpTabs() != null;

  return (
    <div {...props}>
      {/* Wide screens: a floating bar. Solid, not frosted: a blur over the
          moving hero repaints on every frame. */}
      <div className="pointer-events-auto hidden w-full max-w-[920px] shrink-0 items-center gap-4 rounded-[10px] border border-[color:var(--a-ink)] bg-[var(--a-sheet)] py-2.5 pl-3 pr-2.5 shadow-[0_18px_50px_-18px_rgb(var(--a-ink-rgb)/0.5)] tablet:flex">
        <BackerFaces rfp={rfp} size={30} max={4} />
        <div className="min-w-0 flex-1 pl-1">
          <p className="truncate text-[14.5px] leading-tight text-[var(--a-soft)]">
            <span className="font-semibold tabular-nums text-[var(--a-ink)]">
              {formatUsd(rfp.raisedUsd)}
            </span>{' '}
            raised toward {formatUsdShort(rfp.goalUsd)}
            <span className="mx-2 opacity-50">·</span>
            Phase 1 ends {formatDateShort(rfp.goalBy)}
          </p>
          <PoolBar rfp={rfp} className="mt-2 h-1.5 max-w-[300px]" />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {tabs ? (
            <DiscussButton quiet size="md" className="hidden px-3 min-[1100px]:inline-flex" />
          ) : (
            <HowToApplyLink placement="dock" className="mr-2 whitespace-nowrap" />
          )}
          <SubmitProposalButton size="md" />
          <AddToPoolButton size="md" />
        </div>
      </div>

      {/* Phones: a full-width bar. */}
      <div className="pointer-events-auto w-full border-t border-[color:var(--a-ink)] bg-[var(--a-sheet)] px-4 pb-[max(calc(10px+env(safe-area-inset-bottom)),var(--covered-bottom,0px))] pt-2.5 shadow-[0_-12px_32px_-14px_rgb(var(--a-ink-rgb)/0.35)] tablet:hidden">
        <p className="mb-2 flex items-center justify-between text-[12px] text-[var(--a-mute)]">
          <span>
            <span className="font-semibold tabular-nums text-[var(--a-ink)]">
              {formatUsdShort(rfp.raisedUsd)}
            </span>{' '}
            raised toward {formatUsdShort(rfp.goalUsd)}
          </span>
          {!tabs && <HowToApplyLink placement="dock" className="text-[12px]" />}
        </p>
        <PoolBar rfp={rfp} className="mb-2.5 h-1" />
        {/* With the tabs, three short buttons, each as wide as its words. */}
        <div className="flex gap-2">
          <AddToPoolButton
            size="md"
            label={tabs ? 'Fund' : undefined}
            className={cn('px-3', tabs ? 'flex-auto' : 'flex-[3]')}
          />
          <SubmitProposalButton
            size="md"
            className={cn('px-3', tabs ? 'flex-auto' : 'flex-[2]')}
            label="Propose"
          />
          <DiscussButton size="md" label="Discuss" className="min-w-0 flex-auto px-3" />
        </div>
      </div>
    </div>
  );
}
