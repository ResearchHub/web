import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  RECRUITING_FREE_FOLLOWUPS,
  RECRUITING_FREE_SEARCHES,
  RECRUITING_FREE_VISIBLE_PEOPLE,
  RECRUITING_PASS_DAYS,
  RECRUITING_PASS_PRICE_USD,
} from '@/types/recruiting';
import { countWord } from '../pass/limitCopy';
import { formatPassPrice, passDaysLabel } from '../pass/passFormat';
import { PRODUCT_SHORT_NAME } from '../productName';
import { ProductName } from '../RecruitingTopBar';
import { ExampleSearch } from './ExampleSearch';
import { GetStartedButton, LandingHeaderAction } from './LandingActions';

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
    <div className="flex min-h-screen flex-col bg-white text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className={`${CONTAINER} flex h-12 items-center gap-3`}>
          <ProductName />
          <div className="flex-1" />
          <LandingHeaderAction />
        </div>
      </header>

      <main className="flex-1">
        <section className={`${CONTAINER} pb-14 pt-14 tablet:pb-20 tablet:pt-24`}>
          <h1 className="max-w-[760px] text-3xl font-semibold tracking-tight text-gray-900 tablet:text-[44px] tablet:leading-[1.15]">
            Find scientists by the methods they’ve published, not the keywords on a profile.
          </h1>
          <p className="mt-5 max-w-[640px] text-base leading-relaxed text-gray-600 tablet:text-lg">
            Describe the role in plain words, down to the technique. {PRODUCT_SHORT_NAME} builds a
            ranked list of researchers who fit it, each with the reason and the papers that show it.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <GetStartedButton />
            <p className="text-sm text-gray-500">{FREE_TRIAL} No job description needed.</p>
          </div>
        </section>

        <Section
          id="example"
          title="An example search"
          intro="An illustrative brief and list, laid out as the tool shows them."
          tinted
        >
          <div className="mt-8">
            <ExampleSearch />
          </div>
        </Section>

        <Section id="why-papers" title="Why start from papers">
          <dl className="mt-8 grid gap-8 tablet:grid-cols-2 tablet:gap-x-10">
            {REASONS.map((reason) => (
              <div key={reason.title}>
                <dt className="text-base font-semibold text-gray-900">{reason.title}</dt>
                <dd className="mt-2 max-w-[480px] text-sm leading-relaxed text-gray-600">
                  {reason.body}
                </dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="how-it-works" title="How it works">
          <ol className="mt-8 grid gap-8 tablet:grid-cols-3 tablet:gap-10">
            {STEPS.map((step, index) => (
              <li key={step.title}>
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-300 text-sm font-semibold text-gray-700"
                >
                  {index + 1}
                </span>
                <h3 className="mt-4 text-base font-semibold text-gray-900">
                  <span className="sr-only">Step {index + 1}: </span>
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{step.body}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="fit" title="Where it fits, and where it doesn’t" tinted>
          <div className="mt-8 grid gap-8 tablet:grid-cols-2 tablet:gap-x-10">
            <FitList title="A good fit" items={GOOD_FIT} />
            <FitList title="Know before you start" items={POOR_FIT} />
          </div>
        </Section>

        <Section id="pricing" title="Pricing">
          <div className="mt-8 grid max-w-[800px] gap-4 tablet:grid-cols-2 tablet:gap-6">
            <PlanCard name="Free" price="US$0" lines={FREE_LINES} />
            <PlanCard
              name="Pass"
              price={`${formatPassPrice(RECRUITING_PASS_PRICE_USD)} for ${passDaysLabel(RECRUITING_PASS_DAYS)}`}
              lines={[
                'Paid once. No subscription or annual contract.',
                'The full list for every search, and as many searches as you like within a daily allowance.',
                'Filters you can change, follow-ups, and email lookup for the people on your lists.',
              ]}
            />
          </div>
        </Section>
      </main>

      <footer className="border-t border-gray-200">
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
  tinted = false,
  children,
}: {
  readonly id: string;
  readonly title: string;
  readonly intro?: string;
  readonly tinted?: boolean;
  readonly children: ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section
      aria-labelledby={headingId}
      className={`border-t border-gray-200 ${tinted ? 'bg-gray-50' : 'bg-white'}`}
    >
      <div className={`${CONTAINER} py-14 tablet:py-20`}>
        <h2 id={headingId} className="text-2xl font-semibold tracking-tight text-gray-900">
          {title}
        </h2>
        {intro && <p className="mt-2 max-w-[680px] text-base text-gray-600">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

function FitList({ title, items }: { readonly title: string; readonly items: readonly string[] }) {
  return (
    <div>
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
      <ul className="mt-3 max-w-[480px] list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600">
        {items.map((item) => (
          <li key={item}>{item}</li>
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
    <div className="flex flex-col rounded-xl border border-gray-200 bg-white p-6">
      <h3 className="text-base font-semibold text-gray-900">{name}</h3>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">{price}</p>
      <div className="mt-3 flex-1 space-y-1.5 text-sm leading-relaxed text-gray-600">
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <div className="mt-6">
        <GetStartedButton />
      </div>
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
