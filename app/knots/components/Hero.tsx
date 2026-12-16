import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { BackButton } from '@/app/consciousness/components/BackButton';
import { cn } from '@/utils/styles';
import { DEFAULT_HERO, HEROES, type HeroId, type HeroLayout } from '../art/heroes';
import type { RfpView } from '../data/rfp';
import { DiscussButton, FundButton, HowToApplyLink, WriteLetterButton } from './Actions';
import { AdminMenu } from './AdminMenu';
import { HeroArt } from './HeroArt';
import { HeroCard } from './HeroCard';

/**
 * How each composition sets the hero from tablet up (`HeroLayout`). On phones
 * all three are the same: the figure across the top, the text under it.
 */
const LAYOUT: Record<
  HeroLayout,
  {
    section: string;
    /** Keeps the type readable over the figure. */
    scrim: string;
    block: string;
    /** The block's top from tablet up under the tabs, which lie over the hero's top. */
    underTabs: string;
    title: string;
  }
> = {
  centre: {
    section: '',
    scrim:
      'tablet:bg-[radial-gradient(ellipse_50%_44%_at_50%_45%,rgb(var(--k-night-rgb)/0.93)_0%,rgb(var(--k-night-rgb)/0.78)_50%,rgb(var(--k-night-rgb)/0)_100%),linear-gradient(0deg,var(--k-night)_0%,rgb(var(--k-night-rgb)/0.92)_16%,rgb(var(--k-night-rgb)/0)_36%)]',
    block: 'mx-auto max-w-[1240px] tablet:my-auto tablet:px-10 tablet:pb-16 tablet:pt-28',
    underTabs: 'tablet:pt-[calc(96px+var(--tabs-h))]',
    title: 'text-[clamp(46px,7vw,108px)]',
  },
  split: {
    section: '',
    // From the left under the text, and from below so the figure fades into the page.
    scrim:
      'tablet:bg-[linear-gradient(0deg,var(--k-night)_0%,rgb(var(--k-night-rgb)/0.72)_8%,rgb(var(--k-night-rgb)/0.3)_17%,rgb(var(--k-night-rgb)/0)_27%),linear-gradient(90deg,var(--k-night)_0%,rgb(var(--k-night-rgb)/0.9)_30%,rgb(var(--k-night-rgb)/0)_58%)]',
    block:
      'tablet:my-auto tablet:w-[min(780px,58%)] tablet:items-start tablet:px-10 tablet:pb-16 tablet:pt-28 tablet:text-left content-lg:px-16',
    underTabs: 'tablet:pt-[calc(96px+var(--tabs-h))]',
    title: 'text-[clamp(46px,6.1vw,96px)]',
  },
  band: {
    // Tall enough, on a short window, that the figure's band clears the text.
    section: 'tablet:min-h-[max(100svh,880px)]',
    scrim: 'tablet:bg-none',
    block: 'mx-auto max-w-[1240px] tablet:mt-0 tablet:px-10 tablet:pb-[236px] tablet:pt-[104px]',
    underTabs: 'tablet:pt-[calc(88px+var(--tabs-h))]',
    title: 'text-[clamp(46px,6.3vw,96px)]',
  },
};

/**
 * The hero: the question, over a figure that does what the page is about,
 * and a box with what has been raised, who funds the call and the page's
 * two buttons. Back and home sit at the top left and "How to apply" at the
 * top right, with the RFP's "More" menu beside it for those who may edit
 * it. Which figure, and so how the hero is composed, is `hero`
 * (`art/heroes.ts`). On phones the figure takes the top of the screen and
 * the text follows below it.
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
  const info = HEROES[hero];
  const layout = LAYOUT[info.layout];
  // With the tabs: the letter on a line of its own, the other two under it,
  // side by side on phones too (smaller, without their icons).
  const second =
    'min-w-0 flex-auto px-3 !gap-1.5 text-[13.5px] min-[380px]:text-[14px] [&>svg]:hidden tablet:flex-1 tablet:basis-[180px] tablet:px-4 tablet:text-[15px] min-[900px]:[&>svg]:block';
  return (
    <section
      aria-labelledby="knots-title"
      className={cn(
        'relative isolate flex min-h-[100svh] flex-col overflow-hidden',
        layout.section,
        // From tablet up the bar and tabs lie over the hero's top; on phones
        // they sit above it, so they don't cover the figure.
        underTabs && 'tablet:-mt-[calc(68px+var(--tabs-h))]'
      )}
    >
      <HeroArt key={hero} hero={hero} />
      {/* Scrims so the type always reads over the figure: from below on
          phones, and as the composition needs on wider screens. */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--k-night-rgb)/0.55)_0%,rgb(var(--k-night-rgb)/0)_12%,rgb(var(--k-night-rgb)/0)_27%,rgb(var(--k-night-rgb)/0.9)_41%,var(--k-night)_52%)]',
          layout.scrim
        )}
      />

      {!underTabs && (
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 pt-5 tablet:px-10 tablet:pt-6 content-lg:px-16">
          <div className="-ml-2.5 flex items-center gap-1 [--o-text-rgb:var(--k-text-rgb)] [--o-text:var(--k-text)]">
            <BackButton />
            <Link href="/" aria-label="ResearchHub home" className="flex h-10 items-center">
              <Logo size={30} variant="white" />
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            <HowToApplyLink
              placement="hero"
              className="whitespace-nowrap text-[14.5px] text-[var(--k-text)]"
            />
            <AdminMenu editing={rfp.editing} rfpHref={rfp.rfpHref} />
          </div>
        </header>
      )}

      <div
        className={cn(
          'relative z-10 mt-auto flex w-full flex-col items-center px-5 pb-10 pt-[max(41svh,300px)] text-center',
          layout.block,
          underTabs && layout.underTabs
        )}
      >
        <h1
          id="knots-title"
          className={cn('k-rise k-serif text-balance', layout.title, 'leading-[0.94]')}
          style={{ '--i': 0 } as React.CSSProperties}
        >
          What does a foam roller{' '}
          {info.layout === 'centre' && <br className="hidden tablet:block" />}
          {/* `--k-letters` is the word's length: its box keeps the width of
              its widest moment, so the breath never re-wraps the headline. */}
          <em
            className="k-breathe inline-block"
            style={{ '--k-letters': 'release?'.length } as React.CSSProperties}
          >
            release?
          </em>
        </h1>

        <p
          className="k-rise k-prose mt-6 max-w-[35em] text-[16px] tablet:mt-8 tablet:text-[18.5px]"
          style={{ '--i': 1 } as React.CSSProperties}
        >
          Some knots in the body can hold for years, then let go in seconds, with a release the
          person feels at once. As far as anyone knows, that moment has never been recorded. This
          call funds studies that could find out what such a knot is.
        </p>

        <HeroCard rfp={rfp}>
          <div data-knots-hero-cta className="mt-5 flex flex-wrap gap-2 tablet:gap-3">
            <WriteLetterButton
              size="lg"
              className={underTabs ? 'w-full' : 'min-w-0 flex-1 basis-[220px] px-4'}
            />
            <FundButton
              size="lg"
              className={underTabs ? second : 'min-w-0 flex-1 basis-[180px] px-4'}
            />
            {underTabs && <DiscussButton size="lg" className={second} />}
          </div>
        </HeroCard>
      </div>
    </section>
  );
}
