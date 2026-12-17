import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { BackButton } from '@/app/consciousness/components/BackButton';
import { cn } from '@/utils/styles';
import { DEFAULT_HERO, type HeroId } from '../art/heroes';
import { DISCUSSION_COPY } from '@/components/RfpLanding/tabs/discussion/copy';
import { DISCUSS_SHORT, FUND_LABEL, FUND_SHORT, HERO } from '../data/content';
import { type RfpView } from '../data/rfp';
import { ApplyButton, DiscussButton, FundButton, HowToApplyLink } from './Actions';
import { AdminMenu } from './AdminMenu';
import { BackedBy } from './BackedBy';
import { HeroArt } from './HeroArt';
import { HeroCard } from './HeroCard';
import { Cited, HeadlineText, ON_DARK } from './Parts';

function responsiveLabel(label: string, compact: string) {
  return (
    <>
      <span className="hidden min-[360px]:inline">{label}</span>
      <span className="min-[360px]:hidden">{compact}</span>
    </>
  );
}

/**
 * The hero: the headline, one paragraph, and a box with what has been
 * raised, who has backed it and the page's two buttons, over a figure that
 * does what the call is about. Back and home sit at the top left and "How to
 * apply" at the top right, with the RFP's "More" menu beside it for those
 * who may edit it. From tablet up the text is on the left and the figure on
 * the right; on phones the figure takes the top of the screen and the text
 * follows below it. A funder that put up money of its own is named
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
  // Keep both secondary actions on one line, even on a 320px screen.
  const second = underTabs
    ? 'min-w-0 flex-1 px-1 !gap-1.5 text-[13px] min-[380px]:text-[14px] min-[900px]:text-[15px] min-[360px]:[&>svg]:hidden min-[900px]:[&>svg]:block'
    : 'min-w-0 flex-1 basis-[180px] px-3';
  return (
    <section
      aria-labelledby="fanzor-title"
      className={cn(
        'fz-hero relative isolate flex flex-col overflow-hidden tablet:min-h-[100svh]',
        // From tablet up the bar and tabs lie over the hero's top; on phones
        // they sit above it, so they don't cover the figure.
        underTabs && 'tablet:-mt-[calc(68px+var(--tabs-h))]'
      )}
    >
      <HeroArt key={hero} hero={hero} />

      {!underTabs && (
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 pt-5 tablet:px-10 tablet:pt-6 content-lg:px-16">
          <div className="-ml-2.5 flex items-center gap-1 [--o-text-rgb:var(--fz-text-rgb)] [--o-text:var(--fz-text)]">
            <BackButton />
            <Link href="/" aria-label="ResearchHub home" className="flex h-10 items-center">
              <Logo size={30} variant={ON_DARK ? 'white' : 'default'} />
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            <HowToApplyLink
              placement="hero"
              className="whitespace-nowrap text-[14.5px] text-[var(--fz-text)]"
            />
            <AdminMenu editing={rfp.editing} rfpHref={rfp.rfpHref} />
          </div>
        </header>
      )}

      <div
        className={cn(
          'fz-intro relative z-10 flex w-full flex-col items-center px-5 pb-8 text-center tablet:my-auto tablet:w-[min(820px,57%)] tablet:items-start tablet:px-10 tablet:pb-12 tablet:text-left content-lg:px-16',
          underTabs
            ? 'pt-[var(--fz-height)] tablet:pt-[calc(94px+var(--tabs-h))]'
            : 'pt-[calc(var(--fz-height)+var(--fz-offset))] tablet:pt-28'
        )}
      >
        <BackedBy rfp={rfp} />
        <h1
          id="fanzor-title"
          className="fz-rise fz-display text-[clamp(39px,12vw,62px)] leading-[0.98] tablet:text-[clamp(51px,6.6vw,110px)]"
          style={{ '--i': 0 } as React.CSSProperties}
        >
          <HeadlineText head={HERO} />
        </h1>

        <p
          className="fz-rise fz-prose mt-3 max-w-[31em] tablet:mt-6"
          style={{ '--i': 1 } as React.CSSProperties}
        >
          <Cited text={HERO.lead} />
        </p>

        <HeroCard rfp={rfp}>
          {/* The bar at the bottom shows once these scroll away (ActionDock). */}
          <div data-fanzor-hero-cta className="mt-4 flex flex-wrap gap-2 tablet:gap-3">
            <ApplyButton
              size="lg"
              className={underTabs ? 'w-full' : 'min-w-0 flex-1 basis-[220px] px-4'}
            />
            <FundButton
              size="lg"
              label={underTabs ? responsiveLabel(FUND_LABEL, FUND_SHORT) : FUND_LABEL}
              className={second}
            />

            {underTabs && (
              <DiscussButton
                size="lg"
                label={responsiveLabel(DISCUSSION_COPY.start, DISCUSS_SHORT)}
                className={second}
              />
            )}
          </div>
        </HeroCard>
      </div>
    </section>
  );
}
