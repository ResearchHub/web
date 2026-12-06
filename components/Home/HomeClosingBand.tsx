'use client';

import { useState } from 'react';
import Link from 'next/link';
import { newDraftTarget, workspaceHref } from '@/components/AIMode/workspaceUrl';
import { ShaderBackdrop } from '@/components/Auth/takeover/ShaderBackdrop';
import { buttonVariants } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import { CLOSING_BAND_SHADER } from './closingBandShader';
import { useHomeAnalytics } from './homeAnalytics';
import { useSeenOnce } from './useSeenOnce';

const CTA_SIZE = 'h-11 px-5 text-[15px] tablet:!h-12 tablet:!px-7 tablet:!text-base';
const POST_PROPOSAL_HREF = workspaceHref(newDraftTarget('need_funding'));

/**
 * The end of the homepage, about the hero's height: an invitation to join, in
 * a line, then Fund a proposal and Post a proposal, over waves of signal. The
 * shader starts once the band is near the view (until then, and without
 * WebGL2, its dark ground shows), draws only while on screen, and bends toward
 * the mouse.
 */
export function HomeClosingBand() {
  const analytics = useHomeAnalytics();
  const [near, setNear] = useState(false);
  const ref = useSeenOnce<HTMLElement>(() => setNear(true), '400px 0px');

  return (
    <section
      ref={ref}
      aria-labelledby="home-closing-title"
      className="relative isolate flex min-h-[320px] items-center justify-center overflow-hidden bg-[#02040c] px-4 py-16 text-center tablet:!min-h-[360px] tablet:!px-8"
    >
      {near && (
        <ShaderBackdrop
          backdrop={CLOSING_BAND_SHADER}
          layout="band"
          interactive
          className="absolute inset-0 -z-10"
        />
      )}
      {/* A soft shade behind the words, so they read over the brightest light. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(2,4,12,0.72)_0%,rgba(2,4,12,0.35)_45%,transparent_75%)]"
      />
      <div className="max-w-[640px]">
        <h2
          id="home-closing-title"
          className="text-balance font-serif text-[30px] font-medium leading-[1.08] tracking-tight text-white tablet:!text-[42px]"
        >
          The fastest way to <em className="text-primary-300">fund science.</em>
        </h2>
        <p className="mt-3 text-pretty text-[15.5px] leading-normal text-white/75 tablet:!text-[17px]">
          Join the researchers and funders shaping what science discovers next.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 tablet:!mt-7">
          <Link
            href="/fund/proposals"
            onClick={() => analytics.ctaClicked('fund_a_proposal')}
            className={cn(buttonVariants({ variant: 'inverse' }), CTA_SIZE)}
          >
            Fund a proposal
          </Link>
          <Link
            href={POST_PROPOSAL_HREF}
            onClick={() => analytics.ctaClicked('post_a_proposal')}
            className={cn(
              buttonVariants({ variant: 'ghost' }),
              CTA_SIZE,
              'border border-white/30 text-white hover:bg-white/10 focus-visible:ring-white focus-visible:ring-offset-[#02040c]'
            )}
          >
            Post a proposal
          </Link>
        </div>
      </div>
    </section>
  );
}
