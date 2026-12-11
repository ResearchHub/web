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
import { HeadlineText, Lead, Section, SectionHead } from './Parts';
import { TimelineIcon } from './Pictures';
import { PictureStage } from './PictureStage';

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
 * scrolls in it writes itself, part by part (`eb-sheet-*`); the server
 * renders it finished. The sheet is paper on any ground: its colours are its
 * own two variables in the stylesheet, `--eb-sheet` and `--eb-sheet-ink`.
 */
function Sheet() {
  return (
    <Sequence className="relative mx-auto w-full max-w-[400px]">
      <div
        role="img"
        aria-label={`A ${DOCUMENT_NAME} in ${APPLY_PARTS.length} parts: ${APPLY_PARTS.map((part) => part.title.toLowerCase()).join(', ')}.`}
        className="relative -rotate-[1.6deg] rounded-[5px] bg-[var(--eb-sheet)] px-7 pb-9 pt-7 text-[var(--eb-sheet-ink)] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.55)] tablet:px-9 tablet:pb-11 tablet:pt-8"
      >
        <div className="flex items-center justify-between border-b border-[color:color-mix(in_srgb,var(--eb-sheet-ink)_15%,transparent)] pb-3">
          <span className="font-[family-name:var(--eb-label)] text-[9.5px] uppercase tracking-[0.12em]">
            {DOCUMENT_NAME}
          </span>
          <span className="rounded-full border border-[color:color-mix(in_srgb,var(--eb-sheet-ink)_40%,transparent)] px-2 py-0.5 font-[family-name:var(--eb-label)] text-[9px] uppercase tracking-[0.1em]">
            {APPLY_LENGTH}
          </span>
        </div>
        {APPLY_PARTS.map((part, p) => (
          <div key={part.title} className="mt-5" style={{ '--p': p } as React.CSSProperties}>
            <p className="eb-sheet-head flex items-baseline gap-2 font-[family-name:var(--eb-display)] text-[19px] font-semibold leading-none">
              <span className="font-[family-name:var(--eb-label)] text-[9.5px] font-normal opacity-60">
                {p + 1}
              </span>
              {part.title}
            </p>
            <div className="mt-2.5 space-y-[7px]">
              {SHEET_LINES[p % SHEET_LINES.length].map((width, l) => (
                <span
                  key={l}
                  className="eb-sheet-line block h-[3px] rounded-full bg-[color-mix(in_srgb,var(--eb-sheet-ink)_20%,transparent)]"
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
 * What happens after applying, as a track with a mark for each step: across
 * the page on wide screens, with each step's picture over its mark, and
 * down the page otherwise, with the picture beside it. A small light runs
 * the track where motion is welcome. Steps carry no dates as labels.
 */
function Timeline() {
  return (
    <div className="relative mt-10 tablet:mt-14">
      <div
        aria-hidden
        className="eb-tl-track absolute bottom-2 left-[6px] top-6 w-px lg:bottom-auto lg:left-0 lg:right-0 lg:top-[94px] lg:h-px lg:w-auto"
      >
        <span className="eb-tl-light" />
      </div>
      <ol className="relative grid grid-cols-1 gap-y-9 lg:grid-cols-4 lg:gap-x-8">
        {TIMELINE.map((step, i) => (
          <PictureStage
            as="li"
            key={step.title}
            seconds={6}
            delay={i * 0.6}
            className="eb-reveal relative pl-10 lg:pl-0 lg:pt-[124px]"
          >
            <TimelineIcon
              step={i}
              className="h-[60px] w-[60px] lg:absolute lg:left-0 lg:top-0 lg:h-[72px] lg:w-[72px]"
            />
            <span
              aria-hidden
              className="absolute left-0 top-[23px] h-[13px] w-[13px] rounded-full bg-[var(--eb-mark)] ring-4 ring-[var(--eb-ground)] lg:top-[88px]"
            />
            <h4 className="eb-display mt-3 text-[25px] leading-[1.08] tablet:text-[27px] lg:mt-0">
              {step.title}
            </h4>
            <p className="mt-2 max-w-[26em] text-[14.5px] leading-[1.5] text-[var(--eb-soft)]">
              {step.text}
            </p>
          </PictureStage>
        ))}
      </ol>
    </div>
  );
}

/**
 * How to apply: the parts of an application, each one thing to do, beside
 * the sheet; then what happens next, as a timeline. "How to apply" in the
 * hero and in the bar at the bottom scrolls here.
 */
export function HowToApply() {
  return (
    <Section id={HOW_TO_APPLY_ID} labelledBy="apply-title">
      <div className="grid grid-cols-1 gap-x-16 gap-y-14 content-md:grid-cols-12 content-md:items-center">
        <div className="content-md:col-span-7">
          <SectionHead id="apply-title" head={APPLY_HEAD} />
          <Lead>{APPLY_LEAD}</Lead>
          <ol className="mt-9 border-t border-[color:var(--eb-line-2)]">
            {APPLY_PARTS.map((part, i) => (
              <li
                key={part.title}
                className="eb-reveal flex gap-5 border-b border-[color:var(--eb-line)] py-5"
              >
                <span className="eb-label w-5 shrink-0 pt-1.5 text-[var(--eb-mark)]">{i + 1}</span>
                <div>
                  <h3 className="eb-display text-[25px] leading-[1.08] tablet:text-[28px]">
                    {part.title}
                  </h3>
                  <p className="mt-1.5 max-w-[34em] text-[14.5px] leading-[1.5] text-[var(--eb-soft)]">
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

      <h3 className="eb-reveal eb-display mt-20 border-t border-[color:var(--eb-line)] pt-12 text-[clamp(30px,3.4vw,48px)] leading-none tablet:mt-28 tablet:pt-16">
        <HeadlineText head={TIMELINE_HEAD} />
      </h3>
      <Timeline />
    </Section>
  );
}
