import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  ArrowRight,
  Check,
  FileText,
  SlidersHorizontal,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import {
  RECRUITING_FREE_FOLLOWUPS,
  RECRUITING_FREE_SEARCHES,
  RECRUITING_FREE_VISIBLE_PEOPLE,
  RECRUITING_PASS_PRICE_USD,
} from '@/types/recruiting';
import { cn } from '@/utils/styles';
import { countWord } from '../pass/limitCopy';
import { formatPassPrice } from '../pass/passFormat';
import { PRODUCT_SHORT_NAME } from '../productName';
import { BriefBox } from './BriefBox';
import { EndlessListComparison } from './EndlessListComparison';
import { HowItWorks } from './HowItWorks';
import { BRIEF_SECTION_ID } from './landingIds';
import { LandingHeaderActions, TrialLink } from './LandingActions';
import { LIFE_SCIENCE_RESEARCHERS, PUBLISHED_WORKS, RESEARCHERS, SPECIFICS } from './landingData';
import { LandingHero } from './LandingHero';
import { CHIP, HEADING, SECTION_HEADING } from './landingStyle';

const capitalised = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

const FREE_SEARCHES = capitalised(countWord(RECRUITING_FREE_SEARCHES));
const TRIAL_NOTE = `${FREE_SEARCHES} searches free. No credit card.`;

/** The pass's regular price, struck through beside what it costs at launch. */
const REGULAR_PRICE_USD = 200;

const NAV = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
] as const;

const FREE_LINES: readonly string[] = [
  `${FREE_SEARCHES} searches, with the top ${countWord(RECRUITING_FREE_VISIBLE_PEOPLE)} people on each list`,
  `The same search across all ${RESEARCHERS} researchers`,
  'The papers behind every match',
  `Up to ${countWord(RECRUITING_FREE_FOLLOWUPS)} follow-ups for each search`,
  'CSV export for your applicant tracking system',
];

const PASS_LINES: readonly string[] = [
  'As many searches as you like, within a daily allowance',
  'Up to 100 ranked scientists for each search',
  'Filters you can change: experience, sector, country, institution and last published',
  'Contact email lookup for the people you pick',
  'CSV export of the full list',
  'Cancel any time',
];

const CONTROLS: ReadonlyArray<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: SlidersHorizontal,
    title: 'You set the filters',
    body: 'See how your brief was read. With the pass, change any filter and the list follows.',
  },
  {
    icon: FileText,
    title: 'You see the evidence',
    body: 'Every name comes with the papers that put it on the list, so you can judge the match yourself.',
  },
  {
    icon: UserRound,
    title: 'You make the approach',
    body: 'Nobody is contacted for you. You choose who to reach out to, and how.',
  },
];

const QUESTIONS: ReadonlyArray<{ question: string; answer: string }> = [
  {
    question: 'Where do the people come from?',
    answer: `From published research: ${PUBLISHED_WORKS} works and the ${RESEARCHERS} researchers who wrote them, about ${LIFE_SCIENCE_RESEARCHERS} of them in the life and health sciences. Everyone on your list is there because of papers they wrote, and you can see which ones.`,
  },
  {
    question: 'How is this different from LinkedIn Recruiter?',
    answer: `LinkedIn searches what people say about themselves. ${PRODUCT_SHORT_NAME} searches what they have published, so you can ask for a method or a research area that never shows up in a job title. Most recruiters will use both.`,
  },
  {
    question: 'Will it find scientists who work in industry?',
    answer:
      'Yes, when they have published, including from a company. Someone who has never published, or stopped years ago, is harder to find here, and there is no job history. The sector filter keeps only people whose current employer is a company.',
  },
  {
    question: 'Can I search by location?',
    answer:
      'By country today, from the institution on record, which can be out of date. City and metro area filters are not available yet.',
  },
  {
    question: 'Do I get contact details?',
    answer:
      'With the pass. For the people you pick, we look for a public professional email address.',
  },
  {
    question: 'Does it contact candidates for me?',
    answer: 'No. It finds and ranks people. Who you approach, and how, stays with you.',
  },
  {
    question: 'What happens when my free searches are used up?',
    answer:
      'Nothing is charged, because no card was taken. Your lists stay here to view and export, and you can get the pass when you want to run more.',
  },
];

/**
 * `/recruiting`: the tool demonstrating itself, what makes it different, how it
 * works, what it costs, and a brief box to start from. Public and bare, with
 * its own header and footer. Claims here must match what the recruiting agent
 * and its tools can do.
 */
export function RecruitingLanding() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-gray-50 text-gray-900">
      <LandingHeader />
      <main className="flex-1">
        <LandingHero trialNote={TRIAL_NOTE} />
        {/* Positioned, so it paints over the hero's backdrop where that runs on below. */}
        <div className="relative mx-auto flex flex-col items-center gap-24 px-4 pb-24 pt-28 tablet:px-6 lg:gap-28">
          <LifeSciences />
          <EndlessListComparison />
          <HowItWorks />
          <Section id="control" title="It finds. You decide.">
            <ul className="grid w-full gap-8 tablet:grid-cols-3">
              {CONTROLS.map(({ icon: Icon, title, body }) => (
                <li key={title}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-gray-100">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-2 text-base font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-normal text-gray-600">{body}</p>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="pricing" title="Pricing">
            <div className="grid w-full max-w-[940px] gap-5 tablet:grid-cols-2">
              <PlanCard name="Free trial" price="US$0" per="no credit card" lines={FREE_LINES} />
              <PlanCard
                name="Pass"
                tag="Launch price"
                regularPrice={formatPassPrice(REGULAR_PRICE_USD)}
                price={formatPassPrice(RECRUITING_PASS_PRICE_USD)}
                per="a month"
                lines={PASS_LINES}
                main
              />
            </div>
          </Section>

          <Section id="faq" title="Questions recruiters ask" className="max-w-[820px]">
            <dl className="w-full divide-y divide-gray-100 rounded-[20px] border border-gray-200 bg-white px-5 py-2 tablet:px-7">
              {QUESTIONS.map(({ question, answer }) => (
                <div key={question} className="py-5">
                  <dt className="text-base font-semibold">{question}</dt>
                  <dd className="mt-1.5 text-[15px] leading-[1.55] text-gray-600">{answer}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section
            id={BRIEF_SECTION_ID}
            title="Try it on a role you are working on"
            className="max-w-[760px] gap-5"
          >
            <BriefBox note={TRIAL_NOTE} />
          </Section>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}

function LandingHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white">
      <div className="flex min-h-[60px] items-center gap-2 px-4 tablet:gap-7 tablet:px-6">
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <span className="hidden mobile:block">
            <Logo size={26} loading="eager" />
          </span>
          <span aria-hidden="true" className="hidden h-5 w-px bg-gray-300 mobile:block" />
          <span className="whitespace-nowrap text-[15px] font-semibold">{PRODUCT_SHORT_NAME}</span>
        </a>
        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="flex flex-1 items-center justify-end gap-1 tablet:gap-3">
          <LandingHeaderActions />
        </div>
      </div>
    </header>
  );
}

/** The size of what is searched, and how exact a search of it can be. */
function LifeSciences() {
  return (
    <Section id="life-sciences" title="Built for life sciences">
      <div className="grid w-full items-center gap-8 rounded-[20px] border border-gray-200 bg-white p-6 tablet:p-8 lg:grid-cols-[1fr_2fr] lg:gap-12">
        <div className="space-y-[22px]">
          <Figure
            value={LIFE_SCIENCE_RESEARCHERS}
            label="researchers in the life and health sciences"
          />
          <Figure value={PUBLISHED_WORKS} label="published works searched, in every field" />
        </div>
        <div>
          <p className="text-base font-semibold">Search as specifically as the role is written</p>
          <ul className="mt-4 space-y-4">
            {SPECIFICS.map(({ broad, exact }) => (
              <li key={broad} className="flex flex-wrap items-center gap-2.5">
                <s className="rounded-full bg-gray-100 px-3 py-[5px] text-[13px] font-medium text-gray-600">
                  {broad}
                </s>
                <ArrowRight className="h-[18px] w-[18px] text-gray-400" aria-hidden="true" />
                {exact.map((term) => (
                  <span
                    key={term}
                    className="rounded-full bg-gray-900 px-3 py-[5px] text-[13px] font-medium text-white"
                  >
                    {term}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

function Figure({ value, label }: { readonly value: string; readonly label: string }) {
  return (
    <p>
      <span className={cn(HEADING, 'block text-[44px] leading-none tracking-[-1.2px]')}>
        {value}
      </span>
      <span className="mt-1 block text-sm text-gray-600">{label}</span>
    </p>
  );
}

function Section({
  id,
  title,
  className,
  children,
}: {
  readonly id: string;
  readonly title: string;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(
        'flex w-full max-w-[1100px] scroll-mt-24 flex-col items-center gap-6',
        className
      )}
    >
      <h2 id={headingId} className={SECTION_HEADING}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function PlanCard({
  name,
  tag,
  regularPrice,
  price,
  per,
  lines,
  main = false,
}: {
  readonly name: string;
  readonly tag?: string;
  /** Shown struck through, before the price. */
  readonly regularPrice?: string;
  readonly price: string;
  readonly per: string;
  readonly lines: readonly string[];
  /** The plan that is paid for, set off by its border. */
  readonly main?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-[18px] rounded-[20px] bg-white p-7',
        main ? 'border-2 border-gray-900' : 'border border-gray-200'
      )}
    >
      <div className="flex min-h-6 items-center justify-between gap-2">
        <h3 className="text-base font-semibold">{name}</h3>
        {tag && <span className={cn(CHIP, 'bg-gray-900 font-semibold text-white')}>{tag}</span>}
      </div>
      <p className="flex flex-wrap items-baseline gap-2">
        {regularPrice && (
          <s className="text-xl text-gray-600">
            <span className="sr-only">Regular price </span>
            {regularPrice}
          </s>
        )}
        <span className={cn(HEADING, 'text-5xl leading-none tracking-[-1.4px]')}>{price}</span>
        <span className="text-sm text-gray-600">{per}</span>
      </p>
      <ul className="flex flex-1 flex-col gap-2.5">
        {lines.map((line) => (
          <li key={line} className="flex gap-2.5 text-[15px] leading-[1.45]">
            <Check className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            {line}
          </li>
        ))}
      </ul>
      <TrialLink
        outlined={!main}
        className={cn(
          'mt-2 h-12 rounded-[10px] text-[15px] font-semibold',
          main ? 'bg-primary-600 hover:bg-primary-700' : 'text-gray-900'
        )}
      />
    </div>
  );
}

function LandingFooter() {
  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-3 px-4 py-6 text-sm text-gray-600 tablet:flex-row tablet:items-center tablet:justify-between tablet:px-6">
        <p className="font-semibold text-gray-900">{PRODUCT_SHORT_NAME} by ResearchHub</p>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
          <FooterLink href="/tos">Terms of Service</FooterLink>
          <FooterLink href="/privacy">Privacy Policy</FooterLink>
          <FooterLink href="/">ResearchHub</FooterLink>
        </nav>
      </div>
    </footer>
  );
}

function FooterLink({ href, children }: { readonly href: string; readonly children: ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
    >
      {children}
    </Link>
  );
}
