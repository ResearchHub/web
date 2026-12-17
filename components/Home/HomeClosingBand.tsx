'use client';

import { useState } from 'react';
import { ShaderBackdrop } from '@/components/Auth/takeover/ShaderBackdrop';
import { Button } from '@/components/ui/Button';
import { useAuthModalContext } from '@/contexts/AuthModalContext';
import { cn } from '@/utils/styles';
import { CLOSING_BAND_SHADER } from './closingBandShader';
import { useHomeAnalytics } from './homeAnalytics';
import { useSeenOnce } from './useSeenOnce';

/** The dark ground the closing band's shader draws on, which the footer under it keeps. */
export const CLOSING_GROUND = 'bg-[#02040c]';

/**
 * The end of the homepage, about the hero's height: an invitation to join, in
 * a line, then Sign up, over waves of signal. The shader starts once the band
 * is near the view (until then, and without WebGL2, its dark ground shows),
 * draws only while on screen, and bends toward the mouse. Other pages that end
 * the same way pass `logSignUp={false}`, so Sign up there isn't counted as the
 * homepage's.
 */
export function HomeClosingBand({ logSignUp = true }: { readonly logSignUp?: boolean } = {}) {
  const analytics = useHomeAnalytics();
  const { showAuthModal } = useAuthModalContext();
  const [near, setNear] = useState(false);
  const ref = useSeenOnce<HTMLElement>(() => setNear(true), '400px 0px');

  return (
    <section
      ref={ref}
      aria-labelledby="home-closing-title"
      className={cn(
        'relative isolate flex min-h-[320px] items-center justify-center overflow-hidden px-4 py-16 text-center tablet:!min-h-[360px] tablet:!px-8',
        CLOSING_GROUND
      )}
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
        <div className="mt-6 flex justify-center tablet:!mt-7">
          <Button
            variant="inverse"
            onClick={() => {
              if (logSignUp) analytics.ctaClicked('sign_up');
              showAuthModal();
            }}
            className="h-11 px-7 text-[15px] tablet:!h-12 tablet:!px-9 tablet:!text-base"
          >
            Sign up
          </Button>
        </div>
      </div>
    </section>
  );
}
