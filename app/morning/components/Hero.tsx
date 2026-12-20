import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { BackButton } from '@/app/consciousness/components/BackButton';
import { cn } from '@/utils/styles';
import { DEFAULT_HERO, type HeroId } from '../art/heroes';
import { HERO } from '../data/content';
import { RAISE, type RfpView } from '../data/rfp';
import { ApplyButton, DiscussButton, FundButton, HowToApplyLink } from './Actions';
import { AdminMenu } from './AdminMenu';
import { BackedBy } from './BackedBy';
import { HeroArt } from './HeroArt';
import { HeroCard } from './HeroCard';
import { Cited, HeadlineText, ON_DARK } from './Parts';

/**
 * The hero: the headline, one paragraph, and a box with what has been
 * raised, who has backed it and the page's two buttons, over a figure that
 * does what the call is about. Back and home sit at the top left and "How to
 * apply" at the top right, with the RFP's "More" menu beside it for those
 * who may edit it. From tablet up the text is on the left and the figure on
 * the right; on phones the figure takes the top of the screen and the text
 * follows below it. The filled button comes first: apply, or fund on a page
 * that raises toward a goal. A funder that put up money of its own is named
 * above the headline (`BackedBy`). Nothing else goes here: no caption on
 * the figure, no strip of terms under the box.
 *
 * `underTabs`: once the RFP is loaded the page is tabs (`RfpTabs`), whose bar
 * and tab row lie over the hero's top in place of its own header, and a
 * third button opens the discussion.
 */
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
    'min-w-0 flex-auto px-3 !gap-1.5 text-[13.5px] min-[380px]:text-[14px] [&>svg]:hidden tablet:flex-1 tablet:basis-[180px] tablet:px-4 tablet:text-[15px] min-[900px]:[&>svg]:block';
  return (
    <section
      aria-labelledby="morning-title"
      className={cn(
        'relative isolate flex min-h-[100svh] flex-col overflow-hidden',
        // From tablet up the bar and tabs lie over the hero's top; on phones
        // they sit above it, so they don't cover the figure.
        underTabs && 'tablet:-mt-[calc(68px+var(--tabs-h))]'
      )}
    >
      <HeroArt key={hero} hero={hero} />
      {!underTabs && (
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 pt-5 tablet:px-10 tablet:pt-6 content-lg:px-16">
          <div className="-ml-2.5 flex items-center gap-1 [--o-text-rgb:var(--ra-text-rgb)] [--o-text:var(--ra-text)]">
            <BackButton />
            <Link href="/" aria-label="ResearchHub home" className="flex h-10 items-center">
              <Logo size={30} variant={ON_DARK ? 'white' : 'default'} />
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            <HowToApplyLink
              placement="hero"
              className="whitespace-nowrap text-[14.5px] text-[var(--ra-text)]"
            />
            <AdminMenu editing={rfp.editing} rfpHref={rfp.rfpHref} />
          </div>
        </header>
      )}

      <div
        className={cn(
          'relative z-10 mt-auto flex w-full flex-col items-center px-5 pb-10 pt-[28svh] text-center tablet:my-auto tablet:w-[min(780px,58%)] tablet:items-start tablet:px-10 tablet:pb-8 tablet:text-left content-lg:px-16',
          underTabs ? 'tablet:pt-[calc(96px+var(--tabs-h))]' : 'tablet:pt-28'
        )}
      >
        <BackedBy rfp={rfp} />
        <h1
          id="morning-title"
          className="ra-rise ra-display text-balance ra-title leading-[1.03]"
          style={{ '--i': 0 } as React.CSSProperties}
        >
          <HeadlineText head={HERO} />
        </h1>

        <p
          className="ra-rise ra-prose mt-3 max-w-[32em] text-[16px] tablet:mt-5 tablet:text-[18.5px]"
          style={{ '--i': 1 } as React.CSSProperties}
        >
          <Cited text={HERO.lead} />
        </p>

        <HeroCard rfp={rfp}>
          {/* The bar at the bottom shows once these scroll away (ActionDock). */}
          <div data-morning-hero-cta className="mt-4 flex flex-wrap gap-2 tablet:gap-3">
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
