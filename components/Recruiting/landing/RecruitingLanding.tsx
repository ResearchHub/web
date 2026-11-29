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

const STEPS: ReadonlyArray<{ title: string; body: string }> = [
  {
    title: 'Describe the role',
    body: 'Write the brief in the chat as you would to a colleague: the field, the skills, the seniority and where the person should be.',
  },
  {
    title: 'Get one ranked list',
    body: 'The agent searches the published research and builds one list of researchers, best fit first. Each person comes with a reason they fit and the papers behind it.',
  },
  {
    title: 'Refine it and export',
    body: 'Ask for changes in the chat, such as “only people in Europe” or “more recent papers”, or remove people by hand. Then export the list as a CSV.',
  },
];

/**
 * `/recruiting`: what ResearchHub Recruiting does, how it works, an example
 * search, and the way in. Public and bare, with its own header and footer.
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
            Find researchers through the work they’ve published.
          </h1>
          <p className="mt-5 max-w-[640px] text-base leading-relaxed text-gray-600 tablet:text-lg">
            Describe a role in a chat. ResearchHub Recruiting builds a ranked list of researchers
            who fit it, and every person on the list is backed by their published papers.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <GetStartedButton />
            <p className="text-sm text-gray-500">{FREE_TRIAL}</p>
          </div>
        </section>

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

        <Section
          id="example"
          title="An example search"
          intro="A brief, and the list the agent built from it, as the tool shows it."
          tinted
        >
          <div className="mt-8">
            <ExampleSearch />
          </div>
        </Section>

        <Section id="pricing" title="Pricing">
          <div className="mt-8 grid max-w-[800px] gap-4 tablet:grid-cols-2 tablet:gap-6">
            <PlanCard name="Free" price="US$0" lines={FREE_LINES} />
            <PlanCard
              name="Pass"
              price={`${formatPassPrice(RECRUITING_PASS_PRICE_USD)} for ${passDaysLabel(RECRUITING_PASS_DAYS)}`}
              lines={[
                'Paid once, and not renewed.',
                'The full list for every search, and as many searches as you like within a daily allowance.',
                'Filters you can change, follow-ups, and email lookup for the people on your lists.',
              ]}
            />
          </div>
        </Section>

        <Section id="backed-by-papers" title="Every person is backed by their papers">
          <div className="mt-4 grid gap-8 tablet:grid-cols-[minmax(0,1fr)_auto] tablet:items-end">
            <p className="max-w-[680px] text-base leading-relaxed text-gray-600">
              Each row says why the person fits and lists the papers that show it, so you can open
              the work and judge for yourself. The data comes from the open research literature.
            </p>
            <div>
              <GetStartedButton />
            </div>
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
