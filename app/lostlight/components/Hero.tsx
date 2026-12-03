import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { formatUsd } from '@/components/RfpLanding/liveRfp';
import { Logo } from '@/components/ui/Logo';
import { BackButton } from '@/app/consciousness/components/BackButton';
import { PlatesHero } from '../art/plates';
import { HERO, HERO_KICKER, PRIZE_TOTAL_USD } from '../data/content';
import { RAISE, type RfpView } from '../data/rfp';
import { ApplyButton, FundButton, HowToApplyLink } from './Actions';
import { AdminMenu } from './AdminMenu';
import { HeroCard } from './HeroCard';
import { Cited, HeadlineText } from './Parts';

/* A scrim so the type reads: the figure keeps to its own side, so this only
   quiets whatever runs under the text column from tablet up (the sky's
   stars, the ridge). */
const SCRIM =
  'tablet:bg-[linear-gradient(90deg,rgb(var(--ll-ground-rgb)/0.9)_0%,rgb(var(--ll-ground-rgb)/0.78)_30%,rgb(var(--ll-ground-rgb)/0)_58%)]';

/**
 * The hero: what this is and what it pays (a line above the headline), the
 * headline, one paragraph, and a box with the three prizes, who funds them,
 * the closing date and the page's two buttons, beside a figure that does
 * what the call is about. Back and home sit at the top left and "How to
 * enter" at the top right, with the RFP's "More" menu beside it for those
 * who may edit it. From tablet up the text is on the left and the figure on
 * the right; on phones the figure takes the top of the screen and the text
 * follows below it. The filled button comes first: enter, or fund on a page
 * that raises toward a goal.
 *
 * The figure (`art/plates.tsx`: the 1950 plate and one taken six days later,
 * side by side) is SVG, drawn by the server at its telling moment and set
 * moving once its script runs. With reduced motion (or
 * `?lostlight-motion=reduce`) it keeps that one frame, and
 * `?lostlight-t=<seconds>` holds it at another moment of its play.
 */
export function Hero({ rfp }: { rfp: RfpView }) {
  return (
    <section
      aria-labelledby="lostlight-title"
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden"
    >
      <PlatesHero />
      <div aria-hidden className={`pointer-events-none absolute inset-0 ${SCRIM}`} />

      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 pt-5 tablet:px-10 tablet:pt-6 content-lg:px-16">
        <div className="-ml-2.5 flex items-center gap-1 [--o-text-rgb:var(--ll-text-rgb)] [--o-text:var(--ll-text)]">
          <BackButton />
          <Link href="/" aria-label="ResearchHub home" className="flex h-10 items-center">
            <Logo size={30} variant="white" />
          </Link>
        </div>
        <div className="flex items-center gap-1.5">
          <HowToApplyLink
            placement="hero"
            className="whitespace-nowrap text-[14.5px] text-[var(--ll-text)]"
          />
          <AdminMenu editing={rfp.editing} rfpHref={rfp.rfpHref} />
        </div>
      </header>

      <div className="relative z-10 mt-auto flex w-full flex-col items-center px-5 pb-10 pt-[max(42svh,300px)] text-center tablet:my-auto tablet:w-[min(760px,56%)] tablet:items-start tablet:px-10 tablet:pb-14 tablet:pt-24 tablet:text-left content-lg:px-16">
        <p
          className="ll-rise ll-label mb-3.5 inline-flex tablet:mb-5 items-center gap-2 rounded-full bg-[rgb(var(--ll-accent-rgb)/0.14)] px-3.5 py-1.5 text-[var(--ll-accent)] ring-1 ring-inset ring-[rgb(var(--ll-accent-rgb)/0.45)]"
          style={{ '--i': 0 } as React.CSSProperties}
        >
          <Trophy aria-hidden className="h-4 w-4" strokeWidth={2.4} />
          {HERO_KICKER} · {formatUsd(PRIZE_TOTAL_USD)} in prizes
        </p>
        <h1
          id="lostlight-title"
          className="ll-rise ll-display text-balance text-[clamp(40px,5.2vw,80px)] leading-[0.98]"
          style={{ '--i': 1 } as React.CSSProperties}
        >
          <HeadlineText head={HERO} />
        </h1>

        <p
          className="ll-rise ll-prose mt-4 max-w-[32em] text-[16px] tablet:mt-6 tablet:text-[18px]"
          style={{ '--i': 2 } as React.CSSProperties}
        >
          <Cited text={HERO.lead} />
        </p>

        <HeroCard rfp={rfp}>
          {/* The bar at the bottom shows once these scroll away (ActionDock). */}
          <div data-lostlight-hero-cta className="mt-4 flex flex-wrap gap-2.5 tablet:gap-3">
            {RAISE ? (
              <>
                <FundButton size="lg" className="min-w-0 flex-1 basis-[200px] px-4" />
                <ApplyButton size="lg" className="min-w-0 flex-1 basis-[200px] px-4" />
              </>
            ) : (
              <>
                <ApplyButton size="lg" className="min-w-0 flex-1 basis-[200px] px-4" />
                <FundButton size="lg" className="min-w-0 flex-1 basis-[200px] px-4" />
              </>
            )}
          </div>
        </HeroCard>
      </div>
    </section>
  );
}
