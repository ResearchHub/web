import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { AdminMenu } from '@/components/RfpLanding/AdminMenu';
import { BackButton } from '@/app/consciousness/components/BackButton';
import { cn } from '@/utils/styles';
import { AddToPoolButton, DiscussButton, HowToApplyLink, SubmitProposalButton } from './Actions';
import { Collaborator } from './Collaborator';
import { HeroArt } from './HeroArt';
import { HeroCard } from './HeroCard';
import type { RfpView } from '../data/rfp';

/**
 * The hero's two buttons, filling the card's width. Narrow screens drop the
 * icons so both labels fit side by side; from tablet up the two are equal.
 */
const CARD_CTA =
  'flex-auto px-3 text-[13.5px] !gap-1.5 min-[380px]:text-[14px] [&>svg]:hidden tablet:flex-1 tablet:text-[15px] min-[900px]:[&>svg]:block';

/**
 * `underTabs`: once the RFP is loaded the page is tabs (`RfpTabs`), whose bar
 * and tab row lie over the hero's top in place of its own header, and a
 * third button opens the discussion.
 */
export function Hero({ rfp, underTabs = false }: { rfp: RfpView; underTabs?: boolean }) {
  return (
    <section
      aria-labelledby="audit-title"
      className={cn(
        'relative isolate flex min-h-[100svh] flex-col overflow-hidden',
        // From tablet up the bar and tabs lie over the hero's top; on phones
        // they sit above it, so they don't cover the figure.
        underTabs && 'tablet:-mt-[calc(68px+var(--tabs-h))]'
      )}
    >
      <HeroArt />
      {/* Scrims so the type always reads over the figure: behind the header
          on phones (the text block below brings its own), from the left on
          wider screens. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--a-paper-rgb)/0.92)_0%,rgb(var(--a-paper-rgb)/0)_13%)] tablet:bg-[linear-gradient(90deg,var(--a-paper)_0%,rgb(var(--a-paper-rgb)/0.9)_26%,rgb(var(--a-paper-rgb)/0)_50%),linear-gradient(0deg,var(--a-paper)_0%,rgb(var(--a-paper-rgb)/0)_14%)]"
      />

      {!underTabs && (
        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 pt-5 tablet:px-10 tablet:pt-6 content-lg:px-16">
          <div className="-ml-2.5 flex items-center gap-1 [--o-text-rgb:var(--a-ink-rgb)] [--o-text:var(--a-ink)]">
            <BackButton />
            <Link href="/" aria-label="ResearchHub home" className="flex h-10 items-center">
              <Logo size={30} />
            </Link>
          </div>
          <div className="flex items-center gap-1.5">
            <a
              href="#proposal"
              className="whitespace-nowrap text-[14.5px] font-medium text-[var(--a-ink)] underline decoration-[color:var(--a-line-2)] underline-offset-4 hover:decoration-current"
            >
              <span className="tablet:hidden">How it works</span>
              <span className="hidden tablet:inline">See how the audit works</span>
            </a>
            <AdminMenu
              work={rfp.menuWork}
              rfpHref={rfp.rfpHref}
              className="text-[var(--a-ink)] hover:bg-[rgb(var(--a-ink-rgb)/0.08)]"
            />
          </div>
        </header>
      )}

      <div
        className={cn(
          'relative z-10 mt-auto px-5 pb-12 pt-[var(--text-top)] [--text-top:max(33svh,min(70vw,300px))] tablet:my-auto tablet:w-[min(780px,62%)] tablet:px-10 content-lg:px-16',
          underTabs ? 'tablet:pb-12 tablet:pt-[calc(93px+var(--tabs-h))]' : 'tablet:py-24'
        )}
      >
        {/* On phones the figure fades out just above the text, wherever the
            text starts. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 top-[calc(var(--text-top)-72px)] -z-10 bg-[linear-gradient(180deg,rgb(var(--a-paper-rgb)/0)_0px,rgb(var(--a-paper-rgb)/0.9)_64px,var(--a-paper)_150px)] tablet:hidden"
        />
        <Collaborator />
        <h1
          id="audit-title"
          className="a-rise a-serif max-w-[10.5em] text-[clamp(38px,4.9vw,72px)] leading-[0.98]"
        >
          Fund the audit of biomedical <em>research.</em>
        </h1>

        <p className="a-rise a-prose mt-6 max-w-[31em] !text-[17px] tablet:!text-[19px]">
          We’re raising funds to use AI to check biomedical papers for errors and pay experts to
          verify what it finds. OpenAlex will help provide funding credits for the audits.
        </p>

        <HeroCard rfp={rfp}>
          <div data-audit-hero-cta className="mt-5 flex w-full flex-wrap gap-2 tablet:gap-3">
            <AddToPoolButton size="lg" className={underTabs ? 'w-full' : CARD_CTA} />
            <SubmitProposalButton size="lg" className={CARD_CTA} />
            {underTabs && <DiscussButton size="lg" className={CARD_CTA} />}
          </div>
          <HowToApplyLink placement="hero" className="mt-3.5" />
        </HeroCard>
      </div>
    </section>
  );
}
