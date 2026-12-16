'use client';

import { useEffect, useState } from 'react';
import { AuthorTooltip } from '@/components/ui/AuthorTooltip';
import { Avatar } from '@/components/ui/Avatar';
import { formatUsd } from '@/components/RfpLanding/liveRfp';
import { cn } from '@/utils/styles';
import { callStatus, type RfpView } from '../data/rfp';
import { FundButton, HowToApplyLink, WriteLetterButton } from './Actions';

/**
 * Whether the hero's buttons have scrolled away above the top of the screen.
 * Buttons that start below the first screen (a short phone, or large text)
 * have not been passed yet, so the bar does not cover the box they sit in.
 * It is measured on scroll and resize, once a frame: a jump straight from
 * the foot of the page to its top crosses the buttons without ever showing
 * them, which an observer of their visibility would miss.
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
 * the call is open, "How to apply", and both buttons. It shows once the
 * hero's buttons (marked `data-knots-hero-cta`) have scrolled away above the
 * top of the screen and stays for the rest of the page. A floating bar on
 * wide screens, a full-width bar on phones.
 */
export function ActionDock({ rfp }: { rfp: RfpView }) {
  const shown = usePassed('[data-knots-hero-cta]');

  return (
    <div
      className={cn(
        'pointer-events-none sticky bottom-0 z-40 flex justify-center transition-[transform,opacity] duration-500 ease-out tablet:bottom-5 tablet:px-6',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-[130%] opacity-0'
      )}
      aria-hidden={!shown}
      inert={!shown}
    >
      {/* Wide screens: a floating bar. */}
      <div className="pointer-events-auto hidden w-full max-w-[900px] items-center gap-3.5 rounded-full border border-[color:var(--k-line-2)] bg-[rgb(var(--k-night-rgb)/0.82)] py-2 pl-3 pr-2 shadow-[0_22px_60px_-20px_rgb(0_0_0/0.9)] backdrop-blur-xl tablet:flex">
        <Faces rfp={rfp} size={32} />
        <p className="min-w-0 flex-1 truncate pl-0.5 text-[14.5px] text-[var(--k-soft)]">
          <Raised rfp={rfp} />
          <span className="mx-2 opacity-50">·</span>
          <Status rfp={rfp} />
        </p>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {/* Below 1024px there is room for the amount and status or for this link, not both. */}
          <HowToApplyLink
            placement="dock"
            className="mr-2 hidden whitespace-nowrap lg:inline-flex"
          />
          <FundButton size="md" />
          <WriteLetterButton size="md" />
        </div>
      </div>

      {/* Phones: a full-width bar. */}
      <div className="pointer-events-auto w-full border-t border-[color:var(--k-line-2)] bg-[rgb(var(--k-night-rgb)/0.94)] px-4 pb-[max(calc(10px+env(safe-area-inset-bottom)),var(--covered-bottom,0px))] pt-2.5 backdrop-blur-xl tablet:hidden">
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
        <div className="flex gap-2">
          <WriteLetterButton size="md" className="min-w-0 flex-[3] px-3" />
          <FundButton size="md" label="Fund" className="flex-[2] px-3" />
        </div>
      </div>
    </div>
  );
}
