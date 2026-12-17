import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { LandingPageFooter } from '@/components/landing/LandingPageFooter';
import { SITE_CONFIG } from '@/lib/metadata';
import { generateFAQStructuredData } from '@/lib/structured-data';
import { AboutContainer } from '@/app/about/components/AboutContainer';
import { Eyebrow } from '@/app/about/components/Eyebrow';
import { MonoLabel } from '@/app/about/components/MonoLabel';
import { SectionHeader } from '@/app/about/components/SectionHeader';
import {
  CAUSES,
  FAQ,
  FRAMEWORK,
  PAGE_DESCRIPTION,
  PAGE_TITLE,
  STATS,
  STATS_AS_OF,
  WAYS_TO_GIVE,
} from './content';

const PAGE_URL = `${SITE_CONFIG.url}/effective-altruism`;

/** Names the topic for search engines and agents, alongside the FAQ. */
const webPageData = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  '@id': PAGE_URL,
  url: PAGE_URL,
  name: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  about: [
    {
      '@type': 'Thing',
      name: 'Effective altruism',
      sameAs: 'https://en.wikipedia.org/wiki/Effective_altruism',
    },
    {
      '@type': 'Thing',
      name: 'Metascience',
      sameAs: 'https://en.wikipedia.org/wiki/Metascience',
    },
  ],
  audience: { '@type': 'Audience', audienceType: 'Effective altruists and science donors' },
  publisher: { '@type': 'Organization', name: SITE_CONFIG.name, url: SITE_CONFIG.url },
};

/**
 * For donors who give with effective altruism in mind, and for the AI agents
 * they ask where to give: what ResearchHub funds, how it measures up to the
 * questions they ask of a gift, and where it doesn't fit. Static, so every
 * word is in the server-rendered HTML.
 */
export default function EffectiveAltruismPage() {
  return (
    <>
      <JsonLd data={webPageData} />
      <JsonLd data={generateFAQStructuredData(FAQ)} />

      <section className="bg-primary-500 text-white">
        <AboutContainer className="pt-28 sm:pt-32 lg:pt-40 pb-12 sm:pb-16 md:pb-20">
          <Eyebrow tone="onDark" className="mb-6">
            For effective altruists
          </Eyebrow>
          <h1
            className="max-w-4xl font-normal tracking-[-0.025em] leading-[1.02] text-[clamp(34px,7vw,80px)]"
            style={{ textWrap: 'balance' }}
          >
            Fund neglected science, <span className="italic font-light">and see what it did.</span>
          </h1>
          <p className="mt-5 md:mt-7 max-w-2xl text-base sm:text-[17px] md:text-[20px] leading-[1.6] text-white/95">
            ResearchHub is an open marketplace for research funding. You fund a specific,
            preregistered study, read its peer review before you give, and follow its results on the
            same page.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/fund"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-[15px] font-medium text-primary-600 hover:bg-white/90"
            >
              See open calls <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/proposals"
              className="inline-flex items-center gap-2 rounded-full border border-white/40 px-5 py-3 text-[15px] font-medium text-white hover:bg-white/10"
            >
              Browse proposals
            </Link>
          </div>

          <div className="mt-12 md:mt-16 grid grid-cols-3 gap-4 sm:gap-8 border-t border-white/25 pt-8">
            {STATS.map((stat) => (
              <div key={stat.label}>
                <div className="leading-none tracking-[-0.02em] font-medium text-[clamp(20px,4.5vw,40px)]">
                  {stat.value}
                </div>
                <MonoLabel className="mt-2 block text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-white/85">
                  {stat.label}
                </MonoLabel>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-white/70">As of {STATS_AS_OF}</p>
        </AboutContainer>
      </section>

      <section className="py-14 sm:py-20 md:py-24">
        <AboutContainer className="grid gap-8 md:grid-cols-12 md:gap-10">
          <SectionHeader
            eyebrow="The questions you ask of a gift"
            title="How a ResearchHub gift measures up"
            lead="Effective altruists weigh a cause by how important, neglected and tractable it is, and a gift by what it changes. Here is how those questions apply."
            className="md:col-span-5"
          />
          <dl className="md:col-span-7 divide-y divide-gray-200 border-y border-gray-200">
            {FRAMEWORK.map((item) => (
              <div key={item.term} className="grid gap-1 py-5 sm:grid-cols-[150px_1fr] sm:gap-6">
                <dt className="text-[17px] font-medium text-gray-900">{item.term}</dt>
                <dd className="text-[15px] sm:text-base leading-[1.6] text-gray-600">
                  {item.text}
                </dd>
              </div>
            ))}
          </dl>
        </AboutContainer>
      </section>

      <section className="py-14 sm:py-20 md:py-24 bg-gray-50">
        <AboutContainer>
          <SectionHeader
            eyebrow="Open now"
            title="Neglected questions you can fund"
            lead="A few of the open calls. Each one funds independent work that would otherwise be hard to pay for."
            className="max-w-3xl"
          />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2">
            {CAUSES.map((cause) => (
              <li key={cause.href}>
                <Link
                  href={cause.href}
                  className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-6 transition-colors hover:border-primary-300"
                >
                  <h3 className="text-lg font-medium text-gray-900">{cause.title}</h3>
                  <p className="mt-2 flex-1 text-[15px] leading-[1.6] text-gray-600">
                    {cause.text}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary-600">
                    See the call
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/fund"
            className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-medium text-primary-600 hover:text-primary-700"
          >
            All requests for proposals <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </AboutContainer>
      </section>

      <section className="py-14 sm:py-20 md:py-24">
        <AboutContainer>
          <SectionHeader
            eyebrow="Ways to give"
            title="Give the way you already do"
            className="max-w-3xl"
          />
          <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {WAYS_TO_GIVE.map((way) => (
              <li key={way.title} className="border-t border-gray-200 pt-5">
                <h3 className="text-lg font-medium text-gray-900">
                  {way.href ? (
                    <Link href={way.href} className="hover:text-primary-600">
                      {way.title}
                    </Link>
                  ) : (
                    way.title
                  )}
                </h3>
                <p className="mt-2 text-[15px] leading-[1.6] text-gray-600">{way.text}</p>
              </li>
            ))}
          </ul>
        </AboutContainer>
      </section>

      <section className="py-14 sm:py-20 md:py-24 bg-gray-50">
        <AboutContainer className="grid gap-8 md:grid-cols-12 md:gap-10">
          <SectionHeader eyebrow="Questions" title="Common questions" className="md:col-span-4" />
          <div className="md:col-span-8 divide-y divide-gray-200 border-y border-gray-200">
            {FAQ.map((item) => (
              <div key={item.question} className="py-6">
                <h3 className="text-[17px] font-medium text-gray-900">{item.question}</h3>
                <p className="mt-2 text-[15px] sm:text-base leading-[1.65] text-gray-600">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </AboutContainer>
      </section>

      <LandingPageFooter />
    </>
  );
}
