import { cn } from '@/utils/styles';
import {
  ARCHIVE_HEAD,
  ARCHIVE_POINTS,
  COLLECTIONS,
  COLLECTIONS_LEAD,
  COLLECTIONS_TITLE,
} from '../data/content';
import { Cited, Section, SectionHead } from './Parts';
import { ArchivePicture } from './Pictures';

const MOST = Math.max(...COLLECTIONS.map((c) => c.plates));

/**
 * The call's chart of plate archives: one bar per collection, as long as
 * what it reports holding, with the count in the call's own words. The one
 * archive already scanned in full is drawn in teal. Each name links to
 * where its count comes from.
 */
function Collections() {
  return (
    <div className="ll-reveal ll-card mt-14 p-6 tablet:mt-20 tablet:p-10">
      <h3 className="ll-display text-[25px] leading-[1.1] tablet:text-[30px]">
        {COLLECTIONS_TITLE}
      </h3>
      <p className="mt-2 max-w-[40em] text-[15px] leading-[1.55] text-[var(--ll-soft)]">
        {COLLECTIONS_LEAD}
      </p>
      <ol className="mt-7 space-y-3 tablet:space-y-2.5">
        {COLLECTIONS.map((c) => (
          <li
            key={c.name}
            className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 tablet:grid-cols-[210px_minmax(0,1fr)_230px]"
          >
            <a
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[14.5px] font-semibold leading-tight text-[var(--ll-text)] underline decoration-transparent underline-offset-4 transition-colors hover:decoration-[color:var(--ll-mark)]"
            >
              {c.name}
              <span className="font-normal text-[var(--ll-mute)]">, {c.place}</span>
            </a>
            <span
              aria-hidden
              className="order-3 col-span-2 block h-3.5 overflow-hidden rounded-full bg-[rgb(var(--ll-text-rgb)/0.08)] tablet:order-none tablet:col-span-1"
            >
              <span
                className={cn(
                  'block h-full rounded-full',
                  c.note ? 'bg-[var(--ll-teal)]' : 'bg-[var(--ll-violet)]'
                )}
                style={{ width: `${Math.max(1.5, (c.plates / MOST) * 100)}%` }}
              />
            </span>
            <span className="text-right text-[13.5px] tabular-nums text-[var(--ll-soft)] tablet:text-left">
              {c.says}
              {c.note && <span className="text-[var(--ll-teal)]"> · {c.note}</span>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * Why the answer has to come from the archives: three short statements
 * beside one picture of a drawer of plates, then where the plates are. A
 * second setup section, because the call's case for scanning the world's
 * plates is a different kind of material from the row's clues.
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
                <h3 className="ll-display text-[23px] leading-[1.12] tablet:text-[26px]">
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
          <div className="mx-auto max-w-[440px] overflow-hidden rounded-[32px]">
            <ArchivePicture />
          </div>
        </div>
      </div>
      <Collections />
    </Section>
  );
}
