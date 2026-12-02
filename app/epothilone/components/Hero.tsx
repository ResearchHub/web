import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { BackButton } from '@/app/consciousness/components/BackButton';
import { DEFAULT_HERO, type HeroId } from '../art/heroes';
import { HERO } from '../data/content';
import { RAISE, type RfpView } from '../data/rfp';
import { ApplyButton, FundButton, HowToApplyLink } from './Actions';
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
 * the figure (it names the dosed mouse's jar itself: `HeroArt`), no strip of
 * terms under the box.
 */
export function Hero({ rfp, hero = DEFAULT_HERO }: { rfp: RfpView; hero?: HeroId }) {
  return (
    <section
      aria-labelledby="epothilone-title"
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden"
    >
      <HeroArt key={hero} hero={hero} />
      {/* No scrims: the figure is one object with an edge of its own, placed
          clear of the text at every width (see `figureBox` in art/place.ts). */}

      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 pt-5 tablet:px-10 tablet:pt-6 content-lg:px-16">
        <div className="-ml-2.5 flex items-center gap-1 [--o-text-rgb:var(--eb-text-rgb)] [--o-text:var(--eb-text)]">
          <BackButton />
          <Link href="/" aria-label="ResearchHub home" className="flex h-10 items-center">
            <Logo size={30} variant={ON_DARK ? 'white' : 'default'} />
          </Link>
        </div>
        <div className="flex items-center gap-1.5">
          <HowToApplyLink
            placement="hero"
            className="whitespace-nowrap text-[14.5px] text-[var(--eb-text)]"
          />
          <AdminMenu editing={rfp.editing} rfpHref={rfp.rfpHref} />
        </div>
      </header>

      <div className="relative z-10 mt-auto flex w-full flex-col items-center px-5 pb-10 pt-[max(41svh,300px)] text-center tablet:my-auto tablet:w-[min(780px,58%)] tablet:items-start tablet:px-10 tablet:pb-16 tablet:pt-28 tablet:text-left content-lg:px-16">
        <BackedBy rfp={rfp} />
        <h1
          id="epothilone-title"
          className="eb-rise eb-display text-balance text-[clamp(43px,5.6vw,88px)] leading-[0.94]"
          style={{ '--i': 0 } as React.CSSProperties}
        >
          <HeadlineText head={HERO} />
        </h1>

        <p
          className="eb-rise eb-prose mt-6 max-w-[32em] text-[16px] tablet:mt-8 tablet:text-[18.5px]"
          style={{ '--i': 1 } as React.CSSProperties}
        >
          <Cited text={HERO.lead} />
        </p>

        <HeroCard rfp={rfp}>
          {/* The bar at the bottom shows once these scroll away (ActionDock). */}
          <div data-epothilone-hero-cta className="mt-5 flex flex-wrap gap-2 tablet:gap-3">
            {RAISE ? (
              <>
                <FundButton size="lg" className="min-w-0 flex-1 basis-[200px] px-4" />
                <ApplyButton size="lg" className="min-w-0 flex-1 basis-[200px] px-4" />
              </>
            ) : (
              <>
                <ApplyButton size="lg" className="min-w-0 flex-1 basis-[220px] px-4" />
                <FundButton size="lg" className="min-w-0 flex-1 basis-[180px] px-4" />
              </>
            )}
          </div>
        </HeroCard>
      </div>
    </section>
  );
}
