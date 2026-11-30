import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { BackButton } from '@/app/consciousness/components/BackButton';
import { cn } from '@/utils/styles';
import type { RfpView } from '../data/rfp';
import { FundButton, HowToApplyLink, WriteLetterButton } from './Actions';
import { AdminMenu } from './AdminMenu';
import { HeroArt } from './HeroArt';
import { HeroCard } from './HeroCard';

/**
 * The hero: the question, over a figure that does what the page is about
 * (`HeroArt`), and a box with what has been raised, who funds the call and
 * the page's two buttons. Back and home sit at the top left and "How to
 * apply" at the top right, with the RFP's "More" menu beside it for those who
 * may edit it. From tablet up the text is set left and the figure right; on
 * phones the figure takes the top of the screen and the text follows below
 * it.
 */
export function Hero({ rfp }: { rfp: RfpView }) {
  return (
    <section
      aria-labelledby="knots-title"
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden"
    >
      <HeroArt />
      {/* Scrims so the type always reads over the figure: from below on
          phones; on wider screens from the left under the text, and from
          below so the figure fades into the page. */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--k-night-rgb)/0.55)_0%,rgb(var(--k-night-rgb)/0)_12%,rgb(var(--k-night-rgb)/0)_27%,rgb(var(--k-night-rgb)/0.9)_41%,var(--k-night)_52%)]',
          'tablet:bg-[linear-gradient(0deg,var(--k-night)_0%,rgb(var(--k-night-rgb)/0.72)_8%,rgb(var(--k-night-rgb)/0.3)_17%,rgb(var(--k-night-rgb)/0)_27%),linear-gradient(90deg,var(--k-night)_0%,rgb(var(--k-night-rgb)/0.9)_30%,rgb(var(--k-night-rgb)/0)_58%)]'
        )}
      />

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

      <div
        className={cn(
          'relative z-10 mt-auto flex w-full flex-col items-center px-5 pb-10 pt-[max(41svh,300px)] text-center',
          'tablet:my-auto tablet:w-[min(780px,58%)] tablet:items-start tablet:px-10 tablet:pb-16 tablet:pt-28 tablet:text-left content-lg:px-16'
        )}
      >
        <h1
          id="knots-title"
          className="k-rise k-serif text-balance text-[clamp(46px,6.1vw,96px)] leading-[0.94]"
          style={{ '--i': 0 } as React.CSSProperties}
        >
          What does a foam roller{' '}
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
            <WriteLetterButton size="lg" className="min-w-0 flex-1 basis-[220px] px-4" />
            <FundButton size="lg" className="min-w-0 flex-1 basis-[180px] px-4" />
          </div>
        </HeroCard>
      </div>
    </section>
  );
}
