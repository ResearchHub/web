import { ArrowRight, CalendarDays, Plus } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { formatUsdShort } from '@/components/RfpLanding/liveRfp';
import { TRACK_RECORD } from '@/constants/trackRecord';
import {
  APPLY_LABEL,
  CALL_FROM,
  DETAILS,
  DETAILS_TITLE,
  FAQ,
  REFERENCES,
  TALK,
} from '../data/content';
import { TALK_TO_TEAM } from '../data/rfp';
import { ApplyLink } from './Actions';
import { Cited, ON_DARK, Section } from './Parts';

/** A FAQ answer; where it names the page's main button, those words do what the button does. */
function Answer({ text }: { text: string }) {
  const at = text.indexOf(APPLY_LABEL);
  if (at < 0) return <Cited text={text} />;
  return (
    <>
      <Cited text={text.slice(0, at)} />
      <ApplyLink>{APPLY_LABEL}</ApplyLink>
      <Cited text={text.slice(at + APPLY_LABEL.length)} />
    </>
  );
}

/**
 * A way to reach the team, on a page that raises toward a goal: a heading,
 * one or two sentences on who should get in touch, and a button to a
 * booking page. Not shown when the page has no booking link.
 */
export function TalkToUs() {
  if (!TALK_TO_TEAM) return null;
  return (
    <Section id="talk-to-us" labelledBy="talk-title" className="tablet:py-24">
      <div className="grid grid-cols-1 gap-8 rounded-[24px] border border-[color:var(--eb-line)] bg-[var(--eb-ground-2)] p-7 content-md:grid-cols-12 content-md:items-center content-md:gap-12 tablet:p-12">
        <div className="content-md:col-span-8">
          <h2 id="talk-title" className="eb-display text-[clamp(30px,3.6vw,48px)] leading-[1.06]">
            {TALK.title}
          </h2>
          <p className="eb-prose mt-4 max-w-[33em]">{TALK.text}</p>
        </div>
        <div className="flex content-md:col-span-4 content-md:justify-end">
          <a
            href={TALK_TO_TEAM.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="eb-btn eb-btn-line h-12 w-full px-6 text-[15px] content-md:w-auto"
          >
            <CalendarDays aria-hidden className="h-4 w-4" strokeWidth={2.2} />
            {TALK.button}
          </a>
        </div>
      </div>
    </Section>
  );
}

/**
 * A few short questions, set as on /consciousness: the heading on the left,
 * one line per question on the right, each opened for a short answer.
 */
/**
 * The call's own sections for someone about to apply (who may apply, what
 * each award's design should have, what is hoped to be published, when and
 * how the gift is paid): closed until opened, and built like the FAQs under
 * it. The amounts are not here; they are in plain view on the list.
 */
export function Details() {
  return (
    <Section
      id="details"
      labelledBy="details-title"
      className="border-t border-[color:var(--eb-line)] tablet:py-24"
    >
      <div className="grid grid-cols-1 gap-8 content-md:grid-cols-12 content-md:gap-16">
        <h2
          id="details-title"
          className="eb-display text-[clamp(36px,4.4vw,60px)] leading-none content-md:col-span-4"
        >
          {DETAILS_TITLE}
        </h2>
        <div className="content-md:col-span-8">
          {DETAILS.map((detail) => (
            <details
              key={detail.title}
              className="group border-b border-[color:var(--eb-line)] first:border-t"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] leading-snug transition-colors hover:text-[var(--eb-mark)]">
                {detail.title}
                <Plus
                  aria-hidden
                  className="eb-plus h-5 w-5 shrink-0 text-[var(--eb-mute)] transition-transform"
                />
              </summary>
              <div className="max-w-[44em] space-y-4 pb-7 pr-10 text-[15px] leading-[1.65] text-[var(--eb-soft)]">
                {detail.body.map((part, i) =>
                  typeof part === 'string' ? (
                    <p key={i}>
                      <Cited text={part} />
                    </p>
                  ) : (
                    <ul key={i} className="list-disc space-y-2.5 pl-5 marker:text-[var(--eb-mute)]">
                      {part.map((point) => (
                        <li key={point}>
                          <Cited text={point} />
                        </li>
                      ))}
                    </ul>
                  )
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}

export function Faq() {
  return (
    <Section labelledBy="faq-title" className="border-t border-[color:var(--eb-line)] tablet:py-24">
      <div className="grid grid-cols-1 gap-8 content-md:grid-cols-12 content-md:gap-16">
        <h2
          id="faq-title"
          className="eb-display text-[clamp(36px,4.4vw,60px)] leading-none content-md:col-span-4"
        >
          FAQs
        </h2>
        <div className="content-md:col-span-8">
          {FAQ.map((f) => (
            <details
              key={f.q}
              className="group border-b border-[color:var(--eb-line)] first:border-t"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] leading-snug transition-colors hover:text-[var(--eb-mark)]">
                {f.q}
                <Plus
                  aria-hidden
                  className="eb-plus h-5 w-5 shrink-0 text-[var(--eb-mute)] transition-transform"
                />
              </summary>
              <p className="max-w-[42em] pb-6 pr-10 text-[15px] leading-[1.65] text-[var(--eb-soft)]">
                <Answer text={f.a} />
              </p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}

/**
 * Who hosts the call. The description is ResearchHub's own (researchhub.com
 * and /about) and is the same on every RFP page; the figures are the dated
 * track record in `constants/trackRecord.ts`.
 */
export function AboutResearchHub() {
  const stats = [
    { value: formatUsdShort(TRACK_RECORD.contributedUsd), label: 'Contributed since 2024' },
    {
      value: TRACK_RECORD.proposalsFunded.toLocaleString('en-US'),
      label: 'Proposals fully funded',
    },
    { value: TRACK_RECORD.peerReviews.toLocaleString('en-US'), label: 'Peer reviews' },
  ];
  return (
    <Section
      labelledBy="about-title"
      className="border-t border-[color:var(--eb-line)] tablet:py-24"
    >
      <div className="grid grid-cols-1 gap-8 content-md:grid-cols-12 content-md:gap-16">
        <div className="content-md:col-span-4">
          <Logo size={34} variant={ON_DARK ? 'white' : 'default'} />
          <h2
            id="about-title"
            className="eb-display mt-6 text-[clamp(30px,3.2vw,44px)] leading-none"
          >
            About ResearchHub
          </h2>
        </div>
        <div className="content-md:col-span-8">
          <p className="eb-prose max-w-[38em]">
            ResearchHub is an open science platform where researchers publish, peer review, fund and
            discuss scientific research. Its mission is to accelerate the pace of scientific
            research.
          </p>
          <dl className="mt-8 grid grid-cols-3 gap-x-6 border-t border-[color:var(--eb-line)] pt-6">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="eb-display text-[34px] leading-none tabular-nums tablet:text-[40px]">
                  {s.value}
                </dd>
                <dd aria-hidden className="mt-2 text-[13px] text-[var(--eb-mute)]">
                  {s.label}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[12.5px] text-[var(--eb-mute)]">As of {TRACK_RECORD.asOf}</p>
          <a href="/about" className="eb-link group mt-6">
            Read more about ResearchHub
            <ArrowRight
              aria-hidden
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            />
          </a>
        </div>
      </div>
    </Section>
  );
}

/**
 * What the page's words rest on, small, in two columns. A sentence cites an
 * entry by its key (`Cited`), which links to it here. Not shown when there
 * is nothing to list.
 */
export function References() {
  if (REFERENCES.length === 0) return null;
  return (
    <Section
      labelledBy="references-title"
      className="border-t border-[color:var(--eb-line)] !py-14 tablet:!py-16"
    >
      <h2 id="references-title" className="eb-label text-[var(--eb-mute)]">
        References
      </h2>
      <ol className="mt-6 grid grid-cols-1 gap-x-12 gap-y-2.5 text-[13px] leading-[1.55] text-[var(--eb-mute)] content-md:grid-cols-2">
        {REFERENCES.map((r, i) => (
          <li
            key={r.label}
            id={`reference-${i + 1}`}
            className="flex scroll-mt-24 gap-3 target:text-[var(--eb-text)]"
          >
            <span className="w-5 shrink-0 font-[family-name:var(--eb-label)] tabular-nums text-[var(--eb-mark)]">
              {i + 1}
            </span>
            {r.url ? (
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[var(--eb-text)]"
              >
                {r.label}
              </a>
            ) : (
              <span>{r.label}</span>
            )}
          </li>
        ))}
      </ol>
    </Section>
  );
}

/**
 * The page's last line. Its "request for proposals" is the one way to the
 * call in full (`rfpHref`, the RFP's own page on ResearchHub).
 */
export function Footer({ rfpHref }: { rfpHref: string | null }) {
  return (
    <footer className="border-t border-[color:var(--eb-line)] px-5 py-8 text-[12.5px] text-[var(--eb-mute)] tablet:px-10">
      A{' '}
      {rfpHref ? (
        <a
          href={rfpHref}
          className="underline decoration-[color:var(--eb-line-2)] underline-offset-4 transition-colors hover:text-[var(--eb-text)]"
        >
          request for proposals
        </a>
      ) : (
        'request for proposals'
      )}{' '}
      from {CALL_FROM}, hosted on ResearchHub.
    </footer>
  );
}
