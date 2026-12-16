import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/utils/styles';
import { BackButton } from '@/app/consciousness/components/BackButton';
import { HERO } from '../data/content';
import { RAISE, type RfpView } from '../data/rfp';
import { ApplyButton, DiscussButton, FundButton, HowToApplyLink } from './Actions';
import { AdminMenu } from './AdminMenu';
import { HeroArt } from './HeroArt';
import { HeroCard } from './HeroCard';
import { Cited, HeadlineText } from './Parts';

/**
 * The hero: the headline, one paragraph, and a box with what has been
 * raised, who funds the call and the page's two buttons, over a figure that
 * does what the call is about. Back and home sit at the top left and "How to
 * apply" at the top right, with the RFP's "More" menu beside it for those
 * who may edit it. From tablet up the text is on the left and the figure on
 * the right; on phones the figure takes the top of the screen and the text
 * follows below it. The filled button comes first: apply, or fund on a page
 * that raises toward a goal. Nothing else goes here: no line above the
 * headline, no caption on the figure, no strip of terms under the box.
 *
 * `underTabs`: once the RFP is loaded the page is tabs (`RfpTabs`), whose bar
 * and tab row lie over the hero's top in place of its own header, and a
 * third button opens the discussion.
 */
export function Hero({ rfp, underTabs = false }: { rfp: RfpView; underTabs?: boolean }) {
  // With the tabs: the filled button on a line of its own, the other two
  // under it, side by side on phones too (smaller, without their icons).
  const second =
    'min-w-0 flex-auto px-3 !gap-1.5 text-[13.5px] min-[380px]:text-[14px] [&>svg]:hidden tablet:flex-1 tablet:basis-[180px] tablet:px-4 tablet:text-[15px] min-[900px]:[&>svg]:block';
  return (
    <section
      aria-labelledby="lostlight-title"
      className={cn(
        'll-night relative isolate flex min-h-[100svh] flex-col overflow-hidden',
        // From tablet up the bar and tabs lie over the hero's top; on phones
        // they sit above it, so they don't cover the figure.
        underTabs && 'tablet:-mt-[calc(68px+var(--tabs-h))]'
      )}
    >
      <HeroArt />
      {/* Scrims so the type reads over the sky. On phones, from where the
          text starts (in screen heights: the hero is taller than a phone's
          screen). From tablet up, under the text column (58% of the width,
          held to 40%, gone by 62%), and along the bottom. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--ll-ground-rgb)/0.5)_0,rgb(var(--ll-ground-rgb)/0)_10svh,rgb(var(--ll-ground-rgb)/0)_37svh,var(--ll-ground)_43svh)] tablet:bg-[linear-gradient(0deg,var(--ll-ground)_0%,rgb(var(--ll-ground-rgb)/0)_10%),linear-gradient(90deg,rgb(var(--ll-ground-rgb)/0.82)_0%,rgb(var(--ll-ground-rgb)/0.6)_40%,rgb(var(--ll-ground-rgb)/0)_62%)]"
      />

      {!underTabs && (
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
      )}

      <div
        className={cn(
          'relative z-10 mt-auto flex w-full flex-col items-center px-5 pb-10 pt-[max(41svh,300px)] text-center tablet:my-auto tablet:w-[min(780px,58%)] tablet:items-start tablet:px-10 tablet:pb-16 tablet:text-left content-lg:px-16',
          underTabs ? 'tablet:pt-[calc(96px+var(--tabs-h))]' : 'tablet:pt-28'
        )}
      >
        <h1
          id="lostlight-title"
          className="ll-rise ll-display text-balance text-[clamp(46px,6.1vw,96px)] leading-[0.94]"
          style={{ '--i': 0 } as React.CSSProperties}
        >
          <HeadlineText head={HERO} />
        </h1>

        <p
          className="ll-rise ll-prose mt-6 max-w-[32em] text-[16px] tablet:mt-8 tablet:text-[18.5px]"
          style={{ '--i': 1 } as React.CSSProperties}
        >
          <Cited text={HERO.lead} />
        </p>

        <HeroCard rfp={rfp}>
          {/* The bar at the bottom shows once these scroll away (ActionDock). */}
          <div data-lostlight-hero-cta className="mt-5 flex flex-wrap gap-2 tablet:gap-3">
            {RAISE ? (
              <>
                <FundButton
                  size="lg"
                  className={underTabs ? 'w-full' : 'min-w-0 flex-1 basis-[200px] px-4'}
                />
                <ApplyButton size="lg" className={second} />
              </>
            ) : (
              <>
                <ApplyButton
                  size="lg"
                  className={underTabs ? 'w-full' : 'min-w-0 flex-1 basis-[220px] px-4'}
                />
                <FundButton size="lg" className={second} />
              </>
            )}
            {underTabs && <DiscussButton size="lg" className={second} />}
          </div>
        </HeroCard>
      </div>
    </section>
  );
}
