import {
  ARCHIVE_HEAD,
  ARCHIVE_POINTS,
  COLLECTIONS,
  COLLECTIONS_LEAD,
  COLLECTIONS_TITLE,
  LOSSES_LEAD,
  LOSSES_TITLE,
} from '../data/content';
import { LossesFigure } from './LossesFigure';
import { Cited, Section, SectionHead } from './Parts';
import { ArchivePicture } from './Pictures';

const MOST = Math.max(...COLLECTIONS.map((c) => c.plates));

/**
 * The call's chart of plate archives: one bar per collection, as long as
 * what it reports holding, with the count in the call's own words. Each
 * name links to where its count comes from.
 */
function Collections() {
  return (
    <div>
      <h3 className="ll-reveal ll-display text-[clamp(28px,2.8vw,40px)] leading-[1.05]">
        {COLLECTIONS_TITLE}
      </h3>
      <p className="ll-reveal mt-2 max-w-[40em] text-[15px] leading-[1.55] text-[var(--ll-soft)]">
        {COLLECTIONS_LEAD}
      </p>
      <ol className="mt-7 space-y-3 tablet:space-y-2">
        {COLLECTIONS.map((c) => (
          <li
            key={c.name}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 tablet:grid-cols-[220px_minmax(0,1fr)_150px]"
          >
            <a
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[14.5px] font-medium leading-tight underline decoration-transparent underline-offset-4 transition-colors hover:decoration-[color:var(--ll-mark)]"
            >
              {c.name}
              <span className="font-normal text-[var(--ll-mute)]">, {c.place}</span>
            </a>
            <span
              aria-hidden
              className="order-3 col-span-2 block h-2.5 overflow-hidden rounded-full bg-[rgb(var(--ll-text-rgb)/0.08)] tablet:order-none tablet:col-span-1"
            >
              <span
                className="block h-full rounded-full bg-[var(--ll-mark)]"
                style={{ width: `${Math.max(1.5, (c.plates / MOST) * 100)}%` }}
              />
            </span>
            <span className="text-right text-[13.5px] tabular-nums text-[var(--ll-soft)] tablet:text-left">
              {c.says}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** How the plates are lost, over the years: a lead, then the figure. */
function Losses() {
  return (
    <div className="mt-14 border-t border-[color:var(--ll-line)] pt-12 tablet:mt-16 tablet:pt-14">
      <h3 className="ll-reveal ll-display text-[clamp(28px,2.8vw,40px)] leading-[1.05]">
        {LOSSES_TITLE}
      </h3>
      <p className="ll-reveal mb-9 mt-2 max-w-[40em] text-[15px] leading-[1.55] text-[var(--ll-soft)]">
        <Cited text={LOSSES_LEAD} />
      </p>
      <LossesFigure />
    </div>
  );
}

/**
 * Why the answer has to come from the archives: three short statements
 * beside one picture of a drawer of plates; then, on one card, where the
 * plates are and how they are being lost. A second setup section, because
 * the call's case for scanning the world's plates is a different kind of
 * material from the row's clues.
 */
export function Archive() {
  return (
    <Section id="archives" labelledBy="archives-title">
      <div className="grid grid-cols-1 items-center gap-x-16 gap-y-10 content-md:grid-cols-12">
        <div className="content-md:col-span-7">
          <SectionHead id="archives-title" head={ARCHIVE_HEAD} />
          <ol className="mt-10 space-y-7">
            {ARCHIVE_POINTS.map((point) => (
              <li key={point.title} className="ll-reveal max-w-[34em]">
                <h3 className="ll-display text-[25px] leading-[1.1] tablet:text-[28px]">
                  {point.title}
                </h3>
                <p className="mt-1.5 text-[15.5px] leading-[1.6] text-[var(--ll-soft)]">
                  <Cited text={point.text} />
                </p>
              </li>
            ))}
          </ol>
        </div>
        <div className="ll-reveal content-md:col-span-5">
          <div className="rounded-[20px] border border-[color:var(--ll-line)] bg-[var(--ll-ground-2)] px-5 py-6 tablet:px-8 tablet:py-9">
            <ArchivePicture />
          </div>
        </div>
      </div>
      <div className="mt-14 rounded-[20px] border border-[color:var(--ll-line)] bg-[var(--ll-ground-2)] px-5 py-8 tablet:mt-20 tablet:px-10 tablet:py-12">
        <Collections />
        <Losses />
      </div>
    </Section>
  );
}
