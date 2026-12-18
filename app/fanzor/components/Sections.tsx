import { ArrowRight, Plus } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { formatUsdShort } from '@/components/RfpLanding/liveRfp';
import { TRACK_RECORD } from '@/constants/trackRecord';
import { APPLY_LABEL, DETAILS, FAQ, REFERENCES } from '../data/content';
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

export function CallDetails() {
  return <Questions id="details-title" title="The call in detail" entries={DETAILS} />;
}
export function Faq() {
  return <Questions id="faq-title" title="FAQs" entries={FAQ} />;
}
function Questions({ id, title, entries }: { id: string; title: string; entries: typeof FAQ }) {
  return (
    <Section labelledBy={id} className="border-t border-[color:var(--fz-line)] tablet:py-24">
      <div className="grid grid-cols-1 gap-8 content-md:grid-cols-12 content-md:gap-16">
        <h2
          id={id}
          className="fz-display text-[clamp(36px,4.4vw,60px)] leading-none content-md:col-span-4"
        >
          {title}
        </h2>
        <div className="content-md:col-span-8">
          {entries.map((f) => (
            <details
              key={f.q}
              className="group border-b border-[color:var(--fz-line)] first:border-t"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] leading-snug transition-colors hover:text-[var(--fz-mark)]">
                {f.q}
                <Plus
                  aria-hidden
                  className="fz-plus h-5 w-5 shrink-0 text-[var(--fz-mute)] transition-transform"
                />
              </summary>
              <p className="max-w-[42em] pb-6 pr-10 text-[15px] leading-[1.65] text-[var(--fz-soft)]">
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
      className="border-t border-[color:var(--fz-line)] tablet:py-24"
    >
      <div className="grid grid-cols-1 gap-8 content-md:grid-cols-12 content-md:gap-16">
        <div className="content-md:col-span-4">
          <Logo size={34} variant={ON_DARK ? 'white' : 'default'} />
          <h2
            id="about-title"
            className="fz-display mt-6 text-[clamp(30px,3.2vw,44px)] leading-none"
          >
            About ResearchHub
          </h2>
        </div>
        <div className="content-md:col-span-8">
          <p className="fz-prose max-w-[38em]">
            ResearchHub is an open science platform where researchers publish, peer review, fund and
            discuss scientific research. Its mission is to accelerate the pace of scientific
            research.
          </p>
          <dl className="mt-8 grid grid-cols-3 gap-x-6 border-t border-[color:var(--fz-line)] pt-6">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="fz-display text-[34px] leading-none tabular-nums tablet:text-[40px]">
                  {s.value}
                </dd>
                <dd aria-hidden className="mt-2 text-[13px] text-[var(--fz-mute)]">
                  {s.label}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[12.5px] text-[var(--fz-mute)]">As of {TRACK_RECORD.asOf}</p>
          <a href="/about" className="fz-link group mt-6">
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
      className="border-t border-[color:var(--fz-line)] !py-14 tablet:!py-16"
    >
      <h2 id="references-title" className="fz-label text-[var(--fz-mute)]">
        References
      </h2>
      <ol className="mt-6 grid grid-cols-1 gap-x-12 gap-y-2.5 text-[13px] leading-[1.55] text-[var(--fz-mute)] content-md:grid-cols-2">
        {REFERENCES.map((r, i) => (
          <li
            key={r.label}
            id={`reference-${i + 1}`}
            className="flex scroll-mt-24 gap-3 target:text-[var(--fz-text)]"
          >
            <span className="w-5 shrink-0 font-[family-name:var(--fz-label)] tabular-nums text-[var(--fz-mark)]">
              {i + 1}
            </span>
            {r.url ? (
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[var(--fz-text)]"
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
export function Footer({ rfpHref, from }: { rfpHref: string | null; from?: string }) {
  return (
    <footer className="border-t border-[color:var(--fz-line)] px-5 pb-36 pt-8 text-[12.5px] tablet:pb-28 text-[var(--fz-mute)] tablet:px-10">
      A{' '}
      {rfpHref ? (
        <a
          href={rfpHref}
          className="underline decoration-[color:var(--fz-line-2)] underline-offset-4 transition-colors hover:text-[var(--fz-text)]"
        >
          request for proposals
        </a>
      ) : (
        'request for proposals'
      )}
      {from && ` from ${from}`}, hosted on ResearchHub.
    </footer>
  );
}
