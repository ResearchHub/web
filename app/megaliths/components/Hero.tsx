import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/utils/styles';
import { BackButton } from '@/app/consciousness/components/BackButton';
import { DEFAULT_HERO, type HeroId } from '../art/heroes';
import { HERO } from '../data/content';
import { RAISE, type RfpView } from '../data/rfp';
import { ApplyButton, DiscussButton, FundButton, HowToApplyLink } from './Actions';
import { AdminMenu } from './AdminMenu';
import { HeroArt } from './HeroArt';
import { HeroCard } from './HeroCard';
import { Cited, HeadlineText, ON_DARK } from './Parts';

/**
 * The hero: the headline, one paragraph, and a box with the funding, who
 * put it up and the page's two buttons, over a figure that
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
/** The scrims for a figure drawn behind the text (see below). */
const SCRIM =
  'pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--mg-ground-rgb)/0.55)_0,rgb(var(--mg-ground-rgb)/0)_9svh,rgb(var(--mg-ground-rgb)/0)_26svh,rgb(var(--mg-ground-rgb)/0.9)_37svh,var(--mg-ground)_44svh)] tablet:bg-[linear-gradient(0deg,var(--mg-ground)_0%,rgb(var(--mg-ground-rgb)/0.72)_8%,rgb(var(--mg-ground-rgb)/0.3)_17%,rgb(var(--mg-ground-rgb)/0)_27%),linear-gradient(90deg,var(--mg-ground)_0%,rgb(var(--mg-ground-rgb)/0.94)_42%,rgb(var(--mg-ground-rgb)/0)_66%)]';

export function Hero({
  rfp,
  hero = DEFAULT_HERO,
  underTabs = false,
}: {
  rfp: RfpView;
  hero?: HeroId;
  underTabs?: boolean;
}) {
  // With the tabs: the filled button on a line of its own, the other two
  // under it, side by side on phones too (smaller, without their icons).
  const second =
    'min-w-0 flex-auto px-2 !gap-1.5 text-[13px] min-[400px]:text-[14px] [&>svg]:hidden tablet:flex-1 tablet:basis-[180px] tablet:px-4 tablet:text-[15px] min-[900px]:[&>svg]:block';
  return (
    <section
      aria-labelledby="megaliths-title"
      className={cn(
        'relative isolate flex min-h-[100svh] flex-col overflow-hidden',
        // From tablet up the bar and tabs lie over the hero's top; on phones
        // they sit above it, so they don't cover the figure.
        underTabs && 'tablet:-mt-[calc(68px+var(--tabs-h))]'
      )}
    >
      <HeroArt key={hero} hero={hero} underTabs={underTabs} />
      {/* Scrims so the type always reads over the figure. On phones, from
          just above where the text starts (measured in screen heights, as the
          text's own start is: the hero is taller than a phone's screen). On
          wider screens, from the left under the whole text column (which is
          58% of the width, so the scrim holds to 42% and is gone by 66%),
          and from below so the figure fades into the page. A figure with an
          edge of its own, kept clear of the text, does not need them. */}
      <div
        aria-hidden
        className={
          hero === 'riso'
            ? // The print has an edge of its own: on phones it stops above the
              // words; from tablet up it only needs clearing under the text.
              'pointer-events-none absolute inset-0 tablet:bg-[linear-gradient(90deg,var(--mg-ground)_0%,rgb(var(--mg-ground-rgb)/0.9)_40%,rgb(var(--mg-ground-rgb)/0)_60%)]'
            : SCRIM
        }
      />

      {!underTabs && (
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 pt-5 tablet:px-10 tablet:pt-6 content-lg:px-16">
          <div className="-ml-2.5 flex items-center gap-1 [--o-text-rgb:var(--mg-text-rgb)] [--o-text:var(--mg-text)]">
            <BackButton />
            <Link href="/" aria-label="ResearchHub home" className="flex h-10 items-center">
              <Logo size={30} variant={ON_DARK ? 'white' : 'default'} />
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            <HowToApplyLink
              placement="hero"
              className="whitespace-nowrap text-[14.5px] text-[var(--mg-text)]"
            />
            <AdminMenu editing={rfp.editing} rfpHref={rfp.rfpHref} />
          </div>
        </header>
      )}

      <div
        className={cn(
          'relative z-10 mt-auto flex w-full flex-col items-center px-5 pb-10 text-center tablet:my-auto tablet:w-[min(780px,58%)] tablet:items-start tablet:px-10 tablet:pb-16 tablet:text-left content-lg:px-16',
          // On phones, just under the figure, which with the tabs starts 4rem higher.
          underTabs && hero === 'riso'
            ? 'pt-[max(calc(41svh-4rem),236px)]'
            : 'pt-[max(41svh,300px)]',
          underTabs ? 'tablet:pt-[calc(96px+var(--tabs-h))]' : 'tablet:pt-28'
        )}
      >
        <h1
          id="megaliths-title"
          className="mg-rise mg-display text-balance text-[clamp(46px,6.1vw,96px)] leading-[0.94]"
          style={{ '--i': 0 } as React.CSSProperties}
        >
          <HeadlineText head={HERO} />
        </h1>

        <p
          className="mg-rise mg-prose mt-6 max-w-[32em] text-[16px] tablet:mt-8 tablet:text-[18.5px]"
          style={{ '--i': 1 } as React.CSSProperties}
        >
          <Cited text={HERO.lead} />
        </p>

        <HeroCard rfp={rfp}>
          {/* The bar at the bottom shows once these scroll away (ActionDock). */}
          <div data-megaliths-hero-cta className="mt-5 flex flex-wrap gap-2 tablet:gap-3">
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
