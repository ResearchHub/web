'use client';

import { formatUsd, formatUsdShort } from '@/components/RfpLanding/liveRfp';
import { useOptionalRfpTabs } from '@/components/RfpLanding/tabs/RfpTabsContext';
import { useActionDock } from '@/components/RfpLanding/tabs/useActionDock';
import { cn } from '@/utils/styles';
import { APPLY_SHORT, CALL_NAME, FUND_SHORT } from '../data/content';
import { RAISE, callStatus, type RfpView } from '../data/rfp';
import { ApplyButton, DiscussButton, FundButton, HowToApplyLink } from './Actions';
import { Faces } from './Faces';
import { Track } from './Track';

/**
 * "$100,000 in funding", "$125,000 raised toward $1M" on a raise, or the
 * call's name before its RFP is loaded.
 */
function Money({ rfp, short = false }: { rfp: RfpView; short?: boolean }) {
  if (rfp.grantId == null) {
    return <span className="font-semibold text-[var(--mg-text)]">{CALL_NAME}</span>;
  }
  const amount = RAISE ? rfp.raisedUsd : rfp.totalUsd;
  return (
    <>
      <span className="font-semibold tabular-nums text-[var(--mg-text)]">
        {short ? formatUsdShort(amount) : formatUsd(amount)}
      </span>{' '}
      {RAISE ? `raised toward ${formatUsdShort(RAISE.goalUsd)}` : 'in funding'}
    </>
  );
}

function Status({ rfp }: { rfp: RfpView }) {
  return (
    <span className={cn(rfp.status === 'OPEN' && 'font-medium text-[var(--mg-accent)]')}>
      {callStatus(rfp)}
    </span>
  );
}

/**
 * The page's two actions and the money, pinned to the bottom of the screen:
 * who has given, how much there is (on its track, for a raise), whether
 * the call is open, "How to apply", and both buttons, the filled one last on
 * wide screens and first on phones. With the tabs, "Join the discussion"
 * takes the link's place, and on phones the three buttons share the row. It
 * shows once the hero's buttons (marked `data-megaliths-hero-cta`, or the
 * Proposals tab's) have scrolled away and stays for the rest of the tab
 * (`useActionDock`). A floating bar on wide screens, a full-width bar on
 * phones.
 */
export function ActionDock({ rfp }: { rfp: RfpView }) {
  const { props } = useActionDock('[data-megaliths-hero-cta]');
  // With the tabs, "How to apply" is in the bar above them, and the
  // discussion takes its place here.
  const tabs = useOptionalRfpTabs() != null;
  const loaded = rfp.grantId != null;

  return (
    <div {...props}>
      {/* Wide screens: a floating bar. Solid, not frosted: a blur over the
          moving hero repaints on every frame. */}
      <div className="pointer-events-auto hidden w-full max-w-[920px] shrink-0 items-center gap-3.5 rounded-full border border-[color:var(--mg-line-2)] bg-[var(--mg-ground)] py-2 pl-3 pr-2 shadow-[0_22px_60px_-20px_rgb(0_0_0/0.45)] tablet:flex">
        <Faces rfp={rfp} size={32} />
        <div className="min-w-0 flex-1 pl-0.5">
          <p className="truncate text-[14.5px] text-[var(--mg-soft)]">
            <Money rfp={rfp} />
            <span className="mx-2 opacity-50">·</span>
            <Status rfp={rfp} />
          </p>
          {RAISE && loaded && <Track rfp={rfp} raise={RAISE} className="mt-1.5 max-w-[280px]" />}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {tabs ? (
            <DiscussButton quiet size="md" className="hidden px-3 min-[1100px]:inline-flex" />
          ) : (
            // Below 1024px there is room for the amount and status or for this link, not both.
            <HowToApplyLink
              placement="dock"
              className="mr-2 hidden whitespace-nowrap lg:inline-flex"
            />
          )}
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
      <div className="pointer-events-auto w-full border-t border-[color:var(--mg-line-2)] bg-[var(--mg-ground)] px-4 pb-[max(calc(10px+env(safe-area-inset-bottom)),var(--covered-bottom,0px))] pt-2.5 tablet:hidden">
        <div className="mb-2 flex items-center justify-between gap-3 text-[13px] text-[var(--mg-soft)]">
          <span className="flex min-w-0 items-center gap-2">
            <Faces rfp={rfp} size={22} />
            <span className="truncate">
              <Money rfp={rfp} short={RAISE != null} />
            </span>
          </span>
          <Status rfp={rfp} />
        </div>
        {RAISE && loaded && <Track rfp={rfp} raise={RAISE} className="mb-2.5" />}
        {/* With the tabs, three short buttons of one width. */}
        <div className="flex gap-2">
          {RAISE ? (
            <>
              <FundButton
                size="md"
                label={tabs ? FUND_SHORT : undefined}
                className={cn('min-w-0 px-3', tabs ? 'flex-1' : 'flex-[3]')}
              />
              <ApplyButton
                size="md"
                label={APPLY_SHORT}
                className={cn('px-3', tabs ? 'flex-1' : 'flex-[2]')}
              />
            </>
          ) : (
            <>
              <ApplyButton
                size="md"
                label={tabs ? APPLY_SHORT : undefined}
                className={cn('min-w-0 px-3', tabs ? 'flex-1' : 'flex-[3]')}
              />
              <FundButton
                size="md"
                label={FUND_SHORT}
                className={cn('px-3', tabs ? 'flex-1' : 'flex-[2]')}
              />
            </>
          )}
          <DiscussButton size="md" label="Discuss" className="min-w-0 flex-1 px-3" />
        </div>
      </div>
    </div>
  );
}
