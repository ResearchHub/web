import { ArrowRight, Plus } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { formatUsdShort } from '@/components/RfpLanding/liveRfp';
import { TRACK_RECORD } from '@/app/giving/lib/trackRecord';
import { FAQ, REFERENCES, WRITE_LETTER_LABEL } from '../data/content';
import { WriteLetterLink } from './Actions';
import { DEFAULT_SEVEN, SEVEN, type SevenId } from '../art/seven';
import { Explanations } from './Explanations';
import { ExplanationsFilms } from './ExplanationsFilms';
import { ExplanationsGuided } from './ExplanationsGuided';
import { ExplanationsLikenesses, ExplanationsPlainList } from './ExplanationsPlain';
import { ExplanationsRecorder } from './ExplanationsRecorder';
import { ExplanationsRow } from './ExplanationsRow';
import { Lead, Section, SectionHead } from './Parts';
import { SevenSwitcher } from './SevenSwitcher';

/* Seven ideas -------------------------------------------------------------- */

/** The figure for the seven accounts, as one of its candidates (`art/seven.ts`). */
function SevenFigure({ variant }: { variant: SevenId }) {
  switch (variant) {
    case 'living':
      return <Explanations living />;
    case 'recorder':
      return <ExplanationsRecorder />;
    case 'films':
      return <ExplanationsFilms />;
    case 'list':
      return <ExplanationsPlainList />;
    case 'likenesses':
      return <ExplanationsLikenesses />;
    case 'guided':
      return <ExplanationsGuided />;
    case 'row':
      return <ExplanationsRow />;
    default:
      return <Explanations />;
  }
}

/**
 * What a knot might be: seven accounts, and the one moment that would tell
 * them apart. `variant` is which figure shows them; `review` adds the
 * switcher between the candidates.
 */
export function Seven({
  variant = DEFAULT_SEVEN,
  review = false,
}: {
  variant?: SevenId;
  review?: boolean;
}) {
  // The figures written for a general reader take a plainer headline too.
  const plain = SEVEN[variant].plain;
  return (
    <Section id="explanations" labelledBy="explanations-title">
      {plain ? (
        <SectionHead id="explanations-title">
          Seven ideas about what a <em>knot is.</em>
        </SectionHead>
      ) : (
        <>
          <SectionHead id="explanations-title">
            Seven explanations. Seven different <em>traces.</em>
          </SectionHead>
          <Lead>
            No mechanism is established. Each account expects an instrument to see something
            different at the moment a knot lets go, from a flood of flow to the skin to nothing in
            the tissue at all. As far as is known, no one has recorded it.
          </Lead>
        </>
      )}
      {review && <SevenSwitcher current={variant} />}
      <SevenFigure key={variant} variant={variant} />
    </Section>
  );
}

/* FAQ, about, references ---------------------------------------------------- */

/** A FAQ answer; where it names the page's main button, those words do what the button does. */
function Answer({ text }: { text: string }) {
  const at = text.indexOf(WRITE_LETTER_LABEL);
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <WriteLetterLink>{WRITE_LETTER_LABEL}</WriteLetterLink>
      {text.slice(at + WRITE_LETTER_LABEL.length)}
    </>
  );
}

/** A few short questions, as on /consciousness: one line each, opened for a short answer. */
export function Faq() {
  return (
    <Section labelledBy="faq-title" className="border-t border-[color:var(--k-line)] tablet:py-24">
      <div className="grid grid-cols-1 gap-8 content-md:grid-cols-12 content-md:gap-16">
        <h2
          id="faq-title"
          className="k-serif text-[clamp(36px,4.4vw,60px)] leading-none content-md:col-span-4"
        >
          FAQs
        </h2>
        <div className="content-md:col-span-8">
          {FAQ.map((f) => (
            <details
              key={f.q}
              className="group border-b border-[color:var(--k-line)] first:border-t"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[18px] leading-snug transition-colors hover:text-[var(--k-amber)]">
                {f.q}
                <Plus
                  aria-hidden
                  className="k-plus h-5 w-5 shrink-0 text-[var(--k-mute)] transition-transform"
                />
              </summary>
              <p className="max-w-[42em] pb-6 pr-10 text-[15px] leading-[1.65] text-[var(--k-soft)]">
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
 * and /about); the figures are the dated track record the Giving page shows.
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
      className="border-t border-[color:var(--k-line)] tablet:py-24"
    >
      <div className="grid grid-cols-1 gap-8 content-md:grid-cols-12 content-md:gap-16">
        <div className="content-md:col-span-4">
          <Logo size={34} variant="white" />
          <h2 id="about-title" className="k-serif mt-6 text-[clamp(30px,3.2vw,44px)] leading-none">
            About ResearchHub
          </h2>
        </div>
        <div className="content-md:col-span-8">
          <p className="k-prose max-w-[38em]">
            ResearchHub is an open science platform where researchers publish, peer review, fund and
            discuss scientific research. Its mission is to accelerate the pace of scientific
            research.
          </p>
          <dl className="mt-8 grid grid-cols-3 gap-x-6 border-t border-[color:var(--k-line)] pt-6">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="k-serif text-[34px] leading-none tabular-nums tablet:text-[40px]">
                  {s.value}
                </dd>
                <dd aria-hidden className="mt-2 text-[13px] text-[var(--k-mute)]">
                  {s.label}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[12.5px] text-[var(--k-mute)]">As of {TRACK_RECORD.asOf}</p>
          <a href="/about" className="k-link group mt-6">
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

export function References() {
  return (
    <Section
      labelledBy="references-title"
      className="border-t border-[color:var(--k-line)] !py-14 tablet:!py-16"
    >
      <h2 id="references-title" className="k-mono text-[var(--k-mute)]">
        References
      </h2>
      <ol className="mt-6 grid grid-cols-1 gap-x-12 gap-y-2.5 text-[13px] leading-[1.55] text-[var(--k-mute)] content-md:grid-cols-2">
        {REFERENCES.map((r, i) => (
          <li key={r.label} className="flex gap-3">
            <span className="w-5 shrink-0 font-[family-name:var(--k-mono)] tabular-nums text-[var(--k-warm)]">
              {i + 1}
            </span>
            {r.url ? (
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[var(--k-text)]"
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

/** The page's last line. Its "request for proposals" is the way to the call in full (`rfpHref`, the RFP's own page). */
export function KnotsFooter({ rfpHref }: { rfpHref: string | null }) {
  return (
    <footer className="border-t border-[color:var(--k-line)] px-5 py-8 text-[12.5px] text-[var(--k-mute)] tablet:px-10">
      A{' '}
      {rfpHref ? (
        <a
          href={rfpHref}
          className="underline decoration-[color:var(--k-line-2)] underline-offset-4 transition-colors hover:text-[var(--k-text)]"
        >
          request for proposals
        </a>
      ) : (
        'request for proposals'
      )}{' '}
      from Knots of Existence, hosted on ResearchHub.
    </footer>
  );
}
