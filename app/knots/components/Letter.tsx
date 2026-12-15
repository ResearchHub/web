import { Sequence } from '@/app/consciousness/components/Motion';
import { HOW_TO_APPLY_ID, LETTER_PARTS, TIMELINE } from '../data/content';
import { WriteLetterButton } from './Actions';
import { Lead, Section, SectionHead } from './Parts';
import { TimelineIcon } from './TimelineIcons';

/** How many lines each part of the sheet is drawn with, and how far the last runs. */
const SHEET_LINES = [
  [100, 97, 100, 42],
  [100, 64],
  [100, 71],
  [96, 36],
  [100, 94, 58],
];

/**
 * The letter itself: one sheet, one block per part, a page or less. Once it scrolls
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
        aria-label={`A one-page letter in ${LETTER_PARTS.length} parts: ${LETTER_PARTS.map((part) => part.title.toLowerCase()).join(', ')}.`}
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

/** Each step's colour, cool at the start of the track and warm by its end. */
const STEP_HEAT = ['var(--k-cold)', 'var(--k-violet)', 'var(--k-rose)', 'var(--k-amber)'];

/**
 * From a posted letter to a funded study, as a track with a mark for each
 * step: across the page on wide screens, with each step's picture over its
 * mark, and down the page otherwise, with the picture beside it. A small
 * light runs the track where motion is welcome (knots.css, `k-tl-*`).
 */
function Timeline() {
  return (
    <div className="relative mt-10 tablet:mt-14">
      <div
        aria-hidden
        className="k-tl-track absolute bottom-2 left-[6px] top-6 w-px lg:bottom-auto lg:left-0 lg:right-0 lg:top-[94px] lg:h-px lg:w-auto"
      >
        <span className="k-tl-light" />
      </div>
      <ol className="relative grid grid-cols-1 gap-y-9 lg:grid-cols-4 lg:gap-x-8">
        {TIMELINE.map((step, i) => (
          <li key={step.title} className="k-reveal relative pl-10 lg:pl-0 lg:pt-[124px]">
            <TimelineIcon
              step={i}
              color={STEP_HEAT[i]}
              className="h-[60px] w-[60px] lg:absolute lg:left-0 lg:top-0 lg:h-[72px] lg:w-[72px]"
            />
            <span
              aria-hidden
              className="absolute left-0 top-[23px] h-[13px] w-[13px] rounded-full ring-4 ring-[var(--k-night)] lg:top-[88px]"
              style={{ background: STEP_HEAT[i] }}
            />
            <h4 className="k-serif mt-3 text-[25px] leading-[1.08] tablet:text-[27px] lg:mt-0">
              {step.title}
            </h4>
            <p className="mt-2 max-w-[26em] text-[14.5px] leading-[1.5] text-[var(--k-soft)]">
              {step.text}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * How to apply: a letter of intent, a page or less. The sheet and the five
 * things to write, then "Decisions and timeline": what happens after a
 * letter is posted, as a timeline. "How to apply" in the hero and the dock
 * scrolls here.
 */
export function Letter() {
  return (
    // The sheet's glow reaches past a phone's edge; clip it so the page can't scroll sideways.
    <Section id={HOW_TO_APPLY_ID} labelledBy="apply-title" className="overflow-x-clip">
      <div className="grid grid-cols-1 gap-x-16 gap-y-14 content-md:grid-cols-12 content-md:items-center">
        <div className="content-md:col-span-7">
          <SectionHead id="apply-title">
            How to <em>apply.</em>
          </SectionHead>
          <Lead>
            A letter of intent is a one-page brief, with enough detail to get the funder excited.
            One study, or part of one, is plenty.
          </Lead>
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

      <h3 className="k-reveal k-serif mt-20 border-t border-[color:var(--k-line)] pt-12 text-[clamp(30px,3.4vw,48px)] leading-none tablet:mt-28 tablet:pt-16">
        Decisions and <em>timeline.</em>
      </h3>
      <Timeline />
    </Section>
  );
}
