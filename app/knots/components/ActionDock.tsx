'use client';

import { AuthorTooltip } from '@/components/ui/AuthorTooltip';
import { Avatar } from '@/components/ui/Avatar';
import { formatUsd } from '@/components/RfpLanding/liveRfp';
import { useOptionalRfpTabs } from '@/components/RfpLanding/tabs/RfpTabsContext';
import { useActionDock } from '@/components/RfpLanding/tabs/useActionDock';
import { cn } from '@/utils/styles';
import { callStatus, type RfpView } from '../data/rfp';
import { DiscussButton, FundButton, HowToApplyLink, WriteLetterButton } from './Actions';

/**
 * Who has put money in: the faces of the pool's backers, overlapping, or the
 * funder's logo while no one else has given.
 */
function Faces({ rfp, size }: { rfp: RfpView; size: number }) {
  if (rfp.backers.length > 0) {
    return (
      <span className="flex shrink-0 -space-x-2">
        {rfp.backers.slice(0, 4).map((backer) => (
          <span
            key={backer.id}
            className="relative flex rounded-full ring-2 ring-[var(--k-night)] hover:z-10"
          >
            <AuthorTooltip authorId={backer.authorId} placement="top">
              <Avatar
                src={backer.avatarUrl}
                alt={backer.name}
                size={size}
                authorId={backer.authorId}
                disableTooltip
              />
            </AuthorTooltip>
          </span>
        ))}
      </span>
    );
  }
  if (!rfp.funder?.logoUrl) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small logo from the API's storage
    <img
      src={rfp.funder.logoUrl}
      alt={rfp.funder.name}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 rounded-full bg-[var(--k-night-3)] object-cover ring-1 ring-[rgb(var(--k-text-rgb)/0.28)]"
    />
  );
}

/** "$250,000 raised", or the call's name before its RFP is loaded; then whether it is open. */
function Raised({ rfp }: { rfp: RfpView }) {
  return (
    <>
      {rfp.grantId == null ? (
        <span className="font-semibold text-[var(--k-text)]">Knots of Existence</span>
      ) : (
        <>
          <span className="font-semibold tabular-nums text-[var(--k-text)]">
            {formatUsd(rfp.totalUsd)}
          </span>{' '}
          raised
        </>
      )}
    </>
  );
}

function Status({ rfp }: { rfp: RfpView }) {
  return (
    <span className={cn(rfp.status === 'OPEN' && 'font-medium text-[var(--k-amber)]')}>
      {callStatus(rfp)}
    </span>
  );
}

/**
 * The page's two actions and the pool, pinned to the bottom of the screen,
 * as on the other RFP pages: who has given, what has been raised, whether
 * the call is open, "How to apply", and both buttons. With the tabs, "Join
 * the discussion" takes the link's place, and on phones the three buttons
 * share the row. It shows once the hero's buttons (marked
 * `data-knots-hero-cta`, or the Proposals tab's) have scrolled away and stays
 * for the rest of the tab (`useActionDock`). A floating bar on wide screens,
 * a full-width bar on phones.
 */
export function ActionDock({ rfp }: { rfp: RfpView }) {
  const { props } = useActionDock('[data-knots-hero-cta]');
  // With the tabs, "How to apply" is in the bar above them, and the
  // discussion takes its place here.
  const tabs = useOptionalRfpTabs() != null;

  return (
    <div {...props}>
      {/* Wide screens: a floating bar. Solid, not frosted: a blur over the
          moving hero repaints on every frame. */}
      <div className="pointer-events-auto hidden w-full max-w-[900px] shrink-0 items-center gap-3.5 rounded-full border border-[color:var(--k-line-2)] bg-[var(--k-night-2)] py-2 pl-3 pr-2 shadow-[0_22px_60px_-20px_rgb(0_0_0/0.9)] tablet:flex">
        <Faces rfp={rfp} size={32} />
        <p className="min-w-0 flex-1 truncate pl-0.5 text-[14.5px] text-[var(--k-soft)]">
          <Raised rfp={rfp} />
          <span className="mx-2 opacity-50">·</span>
          <Status rfp={rfp} />
        </p>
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
          <FundButton size="md" />
          <WriteLetterButton size="md" />
        </div>
      </div>

      {/* Phones: a full-width bar. */}
      <div className="pointer-events-auto w-full border-t border-[color:var(--k-line-2)] bg-[var(--k-night-2)] px-4 pb-[max(calc(10px+env(safe-area-inset-bottom)),var(--covered-bottom,0px))] pt-2.5 tablet:hidden">
        {/* A div, not a p: the faces are avatars in tooltips, which are divs. */}
        <div className="mb-2 flex items-center justify-between gap-3 text-[13px] text-[var(--k-soft)]">
          <span className="flex min-w-0 items-center gap-2">
            <Faces rfp={rfp} size={22} />
            <span className="truncate">
              <Raised rfp={rfp} />
            </span>
          </span>
          <Status rfp={rfp} />
        </div>
        {/* With the tabs, three short buttons, each as wide as its words. */}
        <div className="flex gap-2">
          <WriteLetterButton
            size="md"
            label={tabs ? 'Write a letter' : undefined}
            className={cn('min-w-0 px-3', tabs ? 'flex-auto' : 'flex-[3]')}
          />
          <FundButton
            size="md"
            label="Fund"
            className={cn('px-3', tabs ? 'flex-auto' : 'flex-[2]')}
          />
          <DiscussButton size="md" label="Discuss" className="min-w-0 flex-auto px-3" />
        </div>
      </div>
    </div>
  );
}
