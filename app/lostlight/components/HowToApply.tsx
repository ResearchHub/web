import { Sequence } from '@/app/consciousness/components/Motion';
import {
  APPLY_HEAD,
  APPLY_LEAD,
  APPLY_LENGTH,
  APPLY_PARTS,
  DOCUMENT_NAME,
  HOW_TO_APPLY_ID,
  TIMELINE,
  TIMELINE_HEAD,
} from '../data/content';
import { ApplyButton } from './Actions';
import { Cited, HeadlineText, Lead, Section, SectionHead } from './Parts';
import { TimelineIcon } from './Icons';

/** How far each drawn line of a part runs, as a share of the sheet's width. */
const SHEET_LINES = [
  [100, 97, 100, 42],
  [100, 71],
  [96, 36],
  [100, 94, 58],
  [100, 64],
];

/**
 * The application itself as one sheet of paper with its parts on it. Once it
 * scrolls in it writes itself, part by part (`ll-sheet-*`); the server
 * renders it finished. The sheet is paper on any ground: its colours are its
 * own two variables in the stylesheet, `--ll-sheet` and `--ll-sheet-ink`.
 */
function Sheet() {
  return (
    <Sequence className="relative mx-auto w-full max-w-[400px]">
      <div
        role="img"
        aria-label={`A ${DOCUMENT_NAME} in ${APPLY_PARTS.length} parts: ${APPLY_PARTS.map((part) => part.title.toLowerCase()).join(', ')}.`}
        className="relative -rotate-[1.6deg] rounded-[22px] bg-[var(--ll-sheet)] px-7 pb-9 pt-7 text-[var(--ll-sheet-ink)] shadow-[0_14px_0_-2px_rgb(var(--ll-accent-rgb)/0.55),0_44px_90px_-30px_rgb(0_0_0/0.6)] tablet:px-9 tablet:pb-11 tablet:pt-8"
      >
        <div className="flex items-center justify-between border-b border-[color:color-mix(in_srgb,var(--ll-sheet-ink)_15%,transparent)] pb-3">
          <span className="font-[family-name:var(--ll-label)] text-[12px] font-semibold uppercase tracking-[0.12em]">
            {DOCUMENT_NAME}
          </span>
          <span className="rounded-full bg-[var(--ll-sheet-ink)] px-2.5 py-0.5 font-[family-name:var(--ll-label)] text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ll-sheet)]">
            {APPLY_LENGTH}
          </span>
        </div>
        {APPLY_PARTS.map((part, p) => (
          <div key={part.title} className="mt-5" style={{ '--p': p } as React.CSSProperties}>
            <p className="ll-sheet-head flex items-baseline gap-2 font-[family-name:var(--ll-display)] text-[17px] font-bold leading-none">
              <span className="font-[family-name:var(--ll-label)] text-[12px] font-semibold opacity-60">
                {p + 1}
              </span>
              {part.title}
            </p>
            <div className="mt-2.5 space-y-[7px]">
              {SHEET_LINES[p % SHEET_LINES.length].map((width, l) => (
                <span
                  key={l}
                  className="ll-sheet-line block h-[5px] rounded-full bg-[color-mix(in_srgb,var(--ll-sheet-ink)_18%,transparent)]"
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

/**
 * The challenge's dates, as a track with a mark for each step: across the
 * page on wide screens, with each step's picture over its mark, and down
 * the page otherwise, with the picture beside it. Each step carries the
 * date or the span the call gives it. A small light runs the track where
 * motion is welcome.
 */
function Timeline() {
  return (
    <div className="relative mt-10 tablet:mt-14">
      <div
        aria-hidden
        className="ll-tl-track absolute bottom-2 left-[5px] top-6 w-[4px] lg:bottom-auto lg:left-0 lg:right-0 lg:top-[106px] lg:h-[4px] lg:w-auto"
      >
        <span className="ll-tl-light" />
      </div>
      <ol className="relative grid grid-cols-1 gap-y-9 lg:grid-cols-4 lg:gap-x-8">
        {TIMELINE.map((step, i) => (
          <li key={step.title} className="ll-reveal relative pl-10 lg:pl-0 lg:pt-[136px]">
            <TimelineIcon
              step={i}
              className="h-[64px] w-[64px] lg:absolute lg:left-0 lg:top-0 lg:h-[80px] lg:w-[80px]"
            />
            <span
              aria-hidden
              className="absolute left-0 top-[25px] h-[14px] w-[14px] rounded-full bg-[var(--ll-mark)] ring-4 ring-[var(--ll-ground)] lg:top-[101px]"
            />
            <p className="ll-label mt-3 text-[var(--ll-mark)] lg:mt-0">{step.when}</p>
            <h4 className="ll-display mt-1 text-[22px] leading-[1.12] tablet:text-[24px]">
              {step.title}
            </h4>
            <p className="mt-2 max-w-[26em] text-[14.5px] leading-[1.5] text-[var(--ll-soft)]">
              {step.text}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * How to enter: the parts of a pre-registration, each one thing to do,
 * beside the sheet; then the challenge's dates, as a timeline. "How to
 * enter" in the hero and in the bar at the bottom scrolls here.
 */
export function HowToApply() {
  return (
    <Section id={HOW_TO_APPLY_ID} labelledBy="apply-title">
      <div className="grid grid-cols-1 gap-x-16 gap-y-14 content-md:grid-cols-12 content-md:items-center">
        <div className="content-md:col-span-7">
          <SectionHead id="apply-title" head={APPLY_HEAD} />
          <Lead>
            <Cited text={APPLY_LEAD} />
          </Lead>
          <ol className="mt-9 border-t-2 border-[color:var(--ll-line-2)]">
            {APPLY_PARTS.map((part, i) => (
              <li
                key={part.title}
                className="ll-reveal flex gap-5 border-b border-[color:var(--ll-line)] py-5"
              >
                <span className="ll-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgb(var(--ll-mark-rgb)/0.16)] text-[15px] text-[var(--ll-mark)]">
                  {i + 1}
                </span>
                <div>
                  <h3 className="ll-display text-[22px] leading-[1.12] tablet:text-[24px]">
                    {part.title}
                  </h3>
                  <p className="mt-1.5 max-w-[34em] text-[14.5px] leading-[1.5] text-[var(--ll-soft)]">
                    {part.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-8">
            <ApplyButton size="lg" />
          </div>
        </div>
        <div className="content-md:col-span-5">
          <Sheet />
        </div>
      </div>

      <h3 className="ll-reveal ll-display mt-20 border-t-2 border-[color:var(--ll-line)] pt-12 text-[clamp(30px,3.4vw,46px)] !font-extrabold leading-none tablet:mt-28 tablet:pt-16">
        <HeadlineText head={TIMELINE_HEAD} />
      </h3>
      <Timeline />
    </Section>
  );
}
