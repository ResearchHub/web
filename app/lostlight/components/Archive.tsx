import { ARCHIVE_HEAD, ARCHIVE_POINTS } from '../data/content';
import { Cited, Section, SectionHead } from './Parts';
import { ArchivePicture } from './Pictures';

/**
 * Why the answer has to come from the archives: three short statements
 * beside one picture of a drawer of plates. A second setup section, because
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
    </Section>
  );
}
