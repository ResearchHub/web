import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/utils/styles';
import {
  RECRUITING_FREE_FOLLOWUPS,
  RECRUITING_FREE_SEARCHES,
  RECRUITING_FREE_VISIBLE_PEOPLE,
  RECRUITING_PASS_PRICE_USD,
} from '@/types/recruiting';
import { countWord } from '../pass/limitCopy';
import { formatPassPrice } from '../pass/passFormat';
import { PRODUCT_SHORT_NAME } from '../productName';
import { ProductName } from '../RecruitingTopBar';
import { HEADING, Highlight, PaperGround } from './editorial';
import { ExampleSearch } from './ExampleSearch';
import { GetStartedButton, LandingHeaderAction } from './LandingActions';
import { MarkedPapers } from './MarkedPapers';

const CONTAINER = 'mx-auto w-full max-w-[1120px] px-4 tablet:px-6';

const capitalised = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

const FREE_TRIAL = `Free to try: ${countWord(RECRUITING_FREE_SEARCHES)} searches, with the top ${countWord(RECRUITING_FREE_VISIBLE_PEOPLE)} people for each.`;

const FREE_LINES: readonly string[] = [
  `${capitalised(countWord(RECRUITING_FREE_SEARCHES))} searches, with the top ${countWord(RECRUITING_FREE_VISIBLE_PEOPLE)} people on each list.`,
  `Filters read from your brief, and up to ${countWord(RECRUITING_FREE_FOLLOWUPS)} follow-ups for each search.`,
];

/** What searching papers changes for a recruiter used to searching profiles. */
const REASONS: ReadonlyArray<{ title: string; body: string }> = [
  {
    title: 'Search down to the method',
    body: 'Ask for the technique, the model system and the setting, not only the field. People are matched on what their papers describe.',
  },
  {
    title: 'No keywords to guess',
    body: 'Write the role in plain words, with no boolean strings. That helps most when the role is outside your own background, such as a computational one.',
  },
  {
    title: 'Dated evidence',
    body: 'A profile shows what someone last typed into it. Key papers come with their year, and you can ask for people who published on the topic recently.',
  },
  {
    title: 'Check before you reach out',
    body: 'Each person has a one-line reason they fit and up to three papers behind it, so you can judge the match before you send a message.',
  },
];

const STEPS: ReadonlyArray<{ title: string; body: string }> = [
  {
    title: 'Describe the role',
    body: 'Your notes from a call with the hiring manager are enough. If there is a job description, paste it, link to it or attach it.',
  },
  {
    title: 'Get one ranked list',
    body: 'The agent searches the published research and builds a list of about 25 people, or up to 100 if you ask, best fit first. It tells you what it assumed, so you can correct it.',
  },
  {
    title: 'Refine it and export',
    body: 'Say what is a must and what is only a preference: “prefer people in the US, but keep strong fits elsewhere”. Remove people by hand, then export a CSV to share or take to your ATS.',
  },
];

/** Where the data is strong and where it is thin, said plainly. */
const GOOD_FIT: readonly string[] = [
  'Scientific roles where people publish: R&D, translational, computational.',
  'Specialist searches, where a job title says little about the methods someone knows.',
  'Recruiting from universities, institutes and company teams that publish.',
];

const POOR_FIT: readonly string[] = [
  'People in industry who have stopped publishing are thin or missing, and there is no job history.',
  'Location is the institution and country on record, which can be out of date. There is no city or metro filter.',
  'It finds people. Screening notes, outreach and pipeline stay in the tools you use now.',
];

/**
 * `/recruiting`: what Scientist Finder does, an example search, why it
 * starts from papers, how it works, where it does not fit, and the way in.
 * Public and bare, with its own header and footer. Claims here must match what
 * the recruiting agent and its tools can do.
 */
export function RecruitingLanding() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-white text-gray-900">
      {/* Over the hero, so its paper runs to the top of the page. */}
      <header className="absolute inset-x-0 top-0 z-10">
        <div className={`${CONTAINER} flex h-16 items-center gap-3`}>
          <ProductName />
          <div className="flex-1" />
          <LandingHeaderAction />
        </div>
      </header>

      <main className="flex-1">
        <div className="relative isolate overflow-hidden pt-16">
          <PaperGround />
          <section className={`${CONTAINER} pb-14 pt-12 text-center tablet:pb-16 tablet:pt-20`}>
            <h1
              className={cn(
                HEADING,
                'mx-auto max-w-[880px] text-balance text-[2.5rem] leading-[1.06] tablet:text-[4rem]'
              )}
            >
              Find scientists by the <Highlight>methods they’ve published</Highlight>.
            </h1>
            <p className="mx-auto mt-6 max-w-[620px] text-pretty text-[17px] leading-relaxed text-[#4a4339] tablet:text-lg">
              Describe the role in plain words, down to the technique. {PRODUCT_SHORT_NAME} builds a
              ranked list of researchers who fit it, each with the reason and the papers that show
              it.
            </p>
            <GetStartedButton className="mt-8 bg-primary-600 hover:bg-primary-700" />
            <p className="mt-4 text-sm text-[#6b6358]">{FREE_TRIAL} No job description needed.</p>
          </section>
          <MarkedPapers />
        </div>

        <Section
          id="example"
          title="One brief in, one list out"
          intro="An illustrative brief and list, laid out as the tool shows them."
        >
          <div className="mt-10">
            <ExampleSearch />
          </div>
        </Section>

        <Section
          id="why-papers"
          title="Papers, not profile keywords"
          intro="What someone has published says what they can do, and when they last did it."
          aside
        >
          <dl className="divide-y divide-gray-200 border-y border-gray-200">
            {REASONS.map((reason) => (
              <div key={reason.title} className="py-6">
                <dt className="text-lg font-semibold tracking-tight">{reason.title}</dt>
                <dd className="mt-1.5 max-w-[560px] text-base leading-relaxed text-gray-600">
                  {reason.body}
                </dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="how-it-works" title="Start from your call notes" paper>
          <ol className="mt-10 grid gap-10 tablet:mt-14 tablet:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-t-2 border-gray-900 pt-4">
                <span
                  aria-hidden="true"
                  className={cn(HEADING, 'block text-5xl leading-none text-primary-600')}
                >
                  {index + 1}
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">
                  <span className="sr-only">Step {index + 1}: </span>
                  {step.title}
                </h3>
                <p className="mt-2 text-pretty leading-relaxed text-[#4a4339]">{step.body}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="fit" title="Where it fits, and where it doesn’t">
          <div className="mt-10 grid gap-10 tablet:grid-cols-2 tablet:gap-16">
            <FitList title="A good fit" items={GOOD_FIT} />
            <FitList title="Know before you start" items={POOR_FIT} />
          </div>
        </Section>

        <Section id="pricing" title="Pricing" paper>
          <div className="mt-10 grid gap-5 tablet:grid-cols-2 tablet:gap-6">
            <PlanCard name="Free" price="US$0" lines={FREE_LINES} />
            <PlanCard
              name="Pass"
              price={`${formatPassPrice(RECRUITING_PASS_PRICE_USD)} a month`}
              lines={[
                'Renews every month until you cancel. No annual contract.',
                'The full list for every search, and as many searches as you like within a daily allowance.',
                'Filters you can change, follow-ups, and email lookup for the people on your lists.',
              ]}
            />
          </div>
        </Section>
      </main>

      <footer className="bg-white">
        <div
          className={`${CONTAINER} flex flex-col gap-3 py-6 text-sm text-gray-500 tablet:flex-row tablet:items-center`}
        >
          <ProductName className="text-sm" />
          <div className="flex-1" />
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
            <FooterLink href="/tos">Terms of Service</FooterLink>
            <FooterLink href="/privacy">Privacy Policy</FooterLink>
            <FooterLink href="/">ResearchHub</FooterLink>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function Section({
  id,
  title,
  intro,
  paper = false,
  aside = false,
  children,
}: {
  readonly id: string;
  readonly title: string;
  readonly intro?: string;
  /** On the cream ground, like the hero. */
  readonly paper?: boolean;
  /** The heading in a column of its own beside the content, where there is room. */
  readonly aside?: boolean;
  readonly children: ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section aria-labelledby={headingId} className="relative isolate">
      {paper && <PaperGround />}
      <div
        className={cn(
          CONTAINER,
          'py-16 tablet:py-24',
          aside && 'grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16'
        )}
      >
        <div>
          <h2
            id={headingId}
            className={cn(
              HEADING,
              'max-w-[720px] text-balance text-[2rem] leading-[1.1] tablet:text-[2.75rem]'
            )}
          >
            {title}
          </h2>
          {intro && (
            <p className="mt-4 max-w-[560px] text-pretty text-[17px] leading-relaxed text-gray-600">
              {intro}
            </p>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}

function FitList({ title, items }: { readonly title: string; readonly items: readonly string[] }) {
  return (
    <div>
      <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
      <ul className="mt-3 divide-y divide-gray-200 leading-relaxed text-gray-600">
        {items.map((item) => (
          <li key={item} className="py-3">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PlanCard({
  name,
  price,
  lines,
}: {
  readonly name: string;
  readonly price: string;
  readonly lines: readonly string[];
}) {
  return (
    <div className="flex flex-col rounded-md bg-white p-6 shadow-[0_18px_44px_-24px_rgb(84_62_20/0.45),0_1px_3px_rgb(84_62_20/0.12)] tablet:p-8">
      <h3 className="text-base font-semibold">{name}</h3>
      <p className={cn(HEADING, 'mt-2 text-[2rem] leading-tight')}>{price}</p>
      <div className="mt-3 flex-1 space-y-1.5 leading-relaxed text-gray-600">
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <GetStartedButton className="mt-6 self-start bg-primary-600 hover:bg-primary-700" />
    </div>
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
