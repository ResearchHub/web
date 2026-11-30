import { Sequence } from '@/app/consciousness/components/Motion';
import { HOW_TO_APPLY_ID, LETTER_PARTS, LOG_LINES, NEXT_STEPS, WEIGHED } from '../data/content';
import { WriteLetterButton } from './Actions';
import { Lead, Section, SectionHead } from './Parts';

/** How many lines each part of the sheet is drawn with, and how far the last runs. */
const SHEET_LINES = [
  [100, 94, 58],
  [100, 97, 100, 42],
  [100, 71],
  [96, 36],
];

/**
 * The letter itself: one sheet, four parts, a page or less. Once it scrolls
 * in it writes itself, part by part (knots.css, `k-sheet-*`); the server
 * renders it finished.
 */
function Sheet() {
  return (
    <Sequence className="relative mx-auto w-full max-w-[400px]">
      <div
        aria-hidden
        className="absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,rgb(var(--k-warm-rgb)/0.32),transparent)] blur-2xl"
      />
      <div
        role="img"
        aria-label="A one-page letter in four parts: your reading of the list, what you would do, who would do it, and time and cost."
        className="relative -rotate-[1.6deg] rounded-[5px] bg-[#f6f0e6] px-7 pb-9 pt-7 text-[#1d1711] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.9)] tablet:px-9 tablet:pb-11 tablet:pt-8"
      >
        <div className="flex items-center justify-between border-b border-[#1d1711]/15 pb-3">
          <span className="font-[family-name:var(--k-mono)] text-[9.5px] uppercase tracking-[0.12em]">
            Letter of intent
          </span>
          <span className="rounded-full border border-[#1d1711]/40 px-2 py-0.5 font-[family-name:var(--k-mono)] text-[9px] uppercase tracking-[0.1em]">
            1 page or less
          </span>
        </div>
        {LETTER_PARTS.map((part, p) => (
          <div key={part.title} className="mt-5" style={{ '--p': p } as React.CSSProperties}>
            <p className="k-sheet-head flex items-baseline gap-2 font-[family-name:var(--k-serif)] text-[19px] font-semibold leading-none">
              <span className="font-[family-name:var(--k-mono)] text-[9.5px] font-normal text-[#b3491c]">
                {p + 1}
              </span>
              {part.title}
            </p>
            <div className="mt-2.5 space-y-[7px]">
              {SHEET_LINES[p].map((width, l) => (
                <span
                  key={l}
                  className="k-sheet-line block h-[3px] rounded-full bg-[#1d1711]/20"
                  style={{ width: `${width}%`, '--l': l } as React.CSSProperties}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Sequence>
  );
}

/** The public log the funder hopes funded work will keep, line by line. */
function PublicLog() {
  return (
    <div className="rounded-[14px] border border-[color:var(--k-line)] bg-[var(--k-night-2)] p-5 tablet:p-6">
      <p className="k-mono flex items-center justify-between text-[var(--k-mute)]">
        <span>Public log · an example</span>
        <span aria-hidden className="flex gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--k-cold)]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--k-rose)]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--k-amber)]" />
        </span>
      </p>
      <ul className="mt-4 space-y-2.5 font-[family-name:var(--k-mono)] text-[12.5px] leading-snug text-[var(--k-soft)] tablet:text-[13.5px]">
        {LOG_LINES.map((line, i) => (
          <li
            key={line}
            className="k-log-line flex gap-3"
            style={{ '--i': i } as React.CSSProperties}
          >
            <span aria-hidden className="text-[var(--k-amber)]">
              ›
            </span>
            {line}
          </li>
        ))}
      </ul>
      <span aria-hidden className="k-caret mt-2.5 block h-3.5 w-[7px] bg-[var(--k-amber)]" />
    </div>
  );
}

/**
 * How to apply: a letter of intent, a page or less. The sheet and its four
 * parts, how letters are weighed, what happens after one is posted, and what
 * is hoped for from funded work. The dock's "How to apply" scrolls here.
 */
export function Letter() {
  return (
    <Section id={HOW_TO_APPLY_ID} labelledBy="apply-title">
      <div className="grid grid-cols-1 gap-x-16 gap-y-14 content-md:grid-cols-12 content-md:items-center">
        <div className="content-md:col-span-7">
          <SectionHead id="apply-title">
            How to <em>apply.</em>
          </SectionHead>
          <Lead>One page is enough. Write a letter of intent on one study, or on part of one.</Lead>
          <ol className="mt-9 border-t border-[color:var(--k-line-2)]">
            {LETTER_PARTS.map((part, i) => (
              <li
                key={part.title}
                className="k-reveal flex gap-5 border-b border-[color:var(--k-line)] py-5"
              >
                <span className="k-mono w-5 shrink-0 pt-1.5 text-[var(--k-warm)]">{i + 1}</span>
                <div>
                  <h3 className="k-serif text-[25px] leading-[1.08] tablet:text-[28px]">
                    {part.title}
                  </h3>
                  <p className="mt-1.5 max-w-[34em] text-[14.5px] leading-[1.5] text-[var(--k-soft)]">
                    {part.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-8">
            <WriteLetterButton size="lg" />
          </div>
        </div>
        <div className="content-md:col-span-5">
          <Sheet />
        </div>
      </div>

      <div className="mt-20 grid grid-cols-1 gap-x-16 gap-y-14 border-t border-[color:var(--k-line)] pt-12 content-md:grid-cols-12 tablet:mt-28 tablet:pt-16">
        <div className="content-md:col-span-5">
          <h3 className="k-mono text-[var(--k-mute)]">How letters are weighed</h3>
          <ul className="mt-5 space-y-6">
            {WEIGHED.map((w) => (
              <li key={w.title} className="k-reveal">
                <p className="k-serif text-[26px] leading-[1.05] tablet:text-[30px]">{w.title}</p>
                <p className="mt-1.5 max-w-[26em] text-[14.5px] leading-[1.5] text-[var(--k-soft)]">
                  {w.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
        <div className="content-md:col-span-7">
          <h3 className="k-mono text-[var(--k-mute)]">What happens next</h3>
          <ol className="mt-5 grid grid-cols-1 gap-x-6 gap-y-7 mobile:grid-cols-2">
            {NEXT_STEPS.map((step, i) => (
              <li key={step.title} className="k-reveal relative pl-12">
                <span
                  aria-hidden
                  className="k-serif absolute left-0 top-0 flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--k-warm)] text-[19px] leading-none text-[var(--k-amber)]"
                >
                  {i + 1}
                </span>
                <p className="text-[16px] font-medium leading-snug text-[var(--k-text)]">
                  {step.title}
                </p>
                <p className="mt-1 text-[14px] leading-[1.5] text-[var(--k-soft)]">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="k-reveal mt-10 grid grid-cols-1 gap-6 tablet:grid-cols-2 tablet:items-center">
            <p className="text-[14.5px] leading-[1.6] text-[var(--k-soft)]">
              It is hoped that funded work will register its plan in public before data are
              collected, report whatever the result, share its data and code, and keep a simple
              public log. Frequent one-liners are ideal. These weigh in selection.
            </p>
            <PublicLog />
          </div>
        </div>
      </div>
    </Section>
  );
}
