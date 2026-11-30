import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { BackButton } from '@/app/consciousness/components/BackButton';
import { formatUsd } from '@/components/RfpLanding/liveRfp';
import { cn } from '@/utils/styles';
import { DEFAULT_HERO, HEROES, type HeroId, type HeroLayout } from '../art/heroes';
import { callStatus, type RfpView } from '../data/rfp';
import { StudiesLink, WriteLetterButton } from './Actions';
import { HeroArt } from './HeroArt';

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
    /** Rows of inline things: the status line and the buttons. */
    row: string;
    title: string;
  }
> = {
  centre: {
    section: '',
    scrim:
      'tablet:bg-[radial-gradient(ellipse_50%_44%_at_50%_45%,rgb(var(--k-night-rgb)/0.93)_0%,rgb(var(--k-night-rgb)/0.78)_50%,rgb(var(--k-night-rgb)/0)_100%),linear-gradient(0deg,var(--k-night)_0%,rgb(var(--k-night-rgb)/0.92)_16%,rgb(var(--k-night-rgb)/0)_36%)]',
    block: 'mx-auto max-w-[1240px] tablet:my-auto tablet:px-10 tablet:pb-16 tablet:pt-28',
    row: '',
    title: 'text-[clamp(46px,7vw,108px)]',
  },
  split: {
    section: '',
    // From the left under the text, and from below so the figure fades into the page.
    scrim:
      'tablet:bg-[linear-gradient(0deg,var(--k-night)_0%,rgb(var(--k-night-rgb)/0.72)_8%,rgb(var(--k-night-rgb)/0.3)_17%,rgb(var(--k-night-rgb)/0)_27%),linear-gradient(90deg,var(--k-night)_0%,rgb(var(--k-night-rgb)/0.9)_30%,rgb(var(--k-night-rgb)/0)_58%)]',
    block:
      'tablet:my-auto tablet:w-[min(780px,58%)] tablet:items-start tablet:px-10 tablet:pb-16 tablet:pt-28 tablet:text-left content-lg:px-16',
    row: 'tablet:justify-start',
    title: 'text-[clamp(46px,6.1vw,96px)]',
  },
  band: {
    // Tall enough, on a short window, that the figure's band clears the text.
    section: 'tablet:min-h-[max(100svh,880px)]',
    scrim: 'tablet:bg-none',
    block: 'mx-auto max-w-[1240px] tablet:mt-0 tablet:px-10 tablet:pb-[236px] tablet:pt-[104px]',
    row: '',
    title: 'text-[clamp(46px,6.3vw,96px)]',
  },
};

/**
 * Who pays for the studies and how much they put up, from the live RFP: the
 * funder's logo, the amount and their name. Nothing without a loaded RFP.
 */
function FunderCredit({ rfp, className }: { rfp: RfpView; className?: string }) {
  if (!rfp.funder) return null;
  return (
    <div
      className={cn('k-rise flex items-center gap-4 text-left', className)}
      style={{ '--i': 3 } as React.CSSProperties}
    >
      {rfp.funder.logoUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- a small logo from the API's storage
        <img
          src={rfp.funder.logoUrl}
          alt=""
          width={68}
          height={68}
          className="h-[68px] w-[68px] shrink-0 rounded-full bg-[var(--k-night-3)] object-cover ring-1 ring-[rgb(var(--k-text-rgb)/0.28)]"
        />
      )}
      <p className="text-[14.5px] leading-snug text-[var(--k-soft)]">
        {rfp.amountUsd > 0 && (
          <span className="k-serif block text-[38px] lining-nums leading-none tabular-nums text-[var(--k-text)] tablet:text-[44px]">
            {formatUsd(rfp.amountUsd)}
          </span>
        )}
        <span className={cn('block', rfp.amountUsd > 0 && 'mt-2')}>
          Funded by <span className="font-semibold text-[var(--k-text)]">{rfp.funder.name}</span>
        </span>
      </p>
    </div>
  );
}

/**
 * The hero: the question, over a figure that does what the page is about.
 * Back and home sit at the top left and the full call at the top right.
 * Which figure, and so how the hero is composed, is `hero` (`art/heroes.ts`).
 * On phones the figure takes the top of the screen and the text follows
 * below it.
 */
export function Hero({ rfp, hero = DEFAULT_HERO }: { rfp: RfpView; hero?: HeroId }) {
  const info = HEROES[hero];
  const layout = LAYOUT[info.layout];
  const letters =
    rfp.proposalCount > 0
      ? ` · ${rfp.proposalCount} ${rfp.proposalCount === 1 ? 'letter' : 'letters'} so far`
      : '';
  return (
    <section
      aria-labelledby="knots-title"
      className={cn(
        'relative isolate flex min-h-[100svh] flex-col overflow-hidden',
        layout.section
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

      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 pt-5 tablet:px-10 tablet:pt-6 content-lg:px-16">
        <div className="-ml-2.5 flex items-center gap-1 [--o-text-rgb:var(--k-text-rgb)] [--o-text:var(--k-text)]">
          <BackButton />
          <Link href="/" aria-label="ResearchHub home" className="flex h-10 items-center">
            <Logo size={30} variant="white" />
          </Link>
        </div>
        {/* The call in full is the RFP's own page on ResearchHub, once it has one. */}
        {rfp.rfpHref && (
          <a
            href={rfp.rfpHref}
            className="inline-flex items-center gap-1 whitespace-nowrap text-[14.5px] font-medium text-[var(--k-text)] underline decoration-[color:var(--k-line-2)] underline-offset-4 hover:decoration-current"
          >
            <span className="tablet:hidden">Full call</span>
            <span className="hidden tablet:inline">Read the full call</span>
            <ArrowUpRight aria-hidden className="h-4 w-4" strokeWidth={2} />
          </a>
        )}
      </header>

      <div
        className={cn(
          'relative z-10 mt-auto flex w-full flex-col items-center px-5 pb-10 pt-[max(41svh,300px)] text-center',
          layout.block
        )}
      >
        <p
          className={cn(
            'k-rise k-mono flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[var(--k-soft)]',
            layout.row
          )}
          style={{ '--i': 0 } as React.CSSProperties}
        >
          <span>Knots of Existence</span>
          <span aria-hidden className="h-3 w-px bg-[var(--k-line-2)]" />
          <span className="flex items-center gap-2 text-[var(--k-amber)]">
            <span aria-hidden className="relative flex h-2 w-2">
              <span className="k-status-dot absolute inset-0 rounded-full bg-[var(--k-amber)]" />
              <span className="relative h-2 w-2 rounded-full bg-[var(--k-amber)]" />
            </span>
            {callStatus(rfp)}
            {letters}
          </span>
        </p>

        <h1
          id="knots-title"
          className={cn('k-rise k-serif mt-6 tablet:mt-7', layout.title, 'leading-[0.94]')}
          style={{ '--i': 1 } as React.CSSProperties}
        >
          What does a foam roller{' '}
          {info.layout === 'centre' && <br className="hidden tablet:block" />}
          <em className="k-breathe inline-block">release?</em>
        </h1>

        <p
          className="k-rise k-prose mt-6 max-w-[35em] text-[16px] tablet:mt-8 tablet:text-[18.5px]"
          style={{ '--i': 2 } as React.CSSProperties}
        >
          Some knots in the body can hold for years, then let go in seconds, with a release the
          person feels at once. As far as anyone knows, that moment has never been recorded. This
          call funds studies that could find out what such a knot is.
        </p>

        <FunderCredit rfp={rfp} className="mt-7 tablet:mt-9" />

        <div
          data-knots-hero-cta
          className={cn(
            'k-rise mt-7 flex w-full flex-col items-center justify-center gap-3 mobile:w-auto mobile:flex-row tablet:mt-8',
            layout.row
          )}
          style={{ '--i': 4 } as React.CSSProperties}
        >
          <WriteLetterButton size="lg" className="w-full mobile:w-auto" />
          <StudiesLink size="lg" className="w-full mobile:w-auto" />
        </div>
      </div>
    </section>
  );
}
