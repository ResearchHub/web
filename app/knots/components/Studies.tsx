import { Eye, Wrench, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/styles';
import { STUDIES, type Study } from '../data/content';
import { WriteLetterButton } from './Actions';
import { Lead, Section, SectionHead } from './Parts';
import { StudyGraphic, StudyGraphicDefs } from './StudyGraphics';

/** One labelled line under a study: what it might show, or what it needs. */
function Detail({
  icon: Icon,
  tone,
  label,
  children,
}: {
  icon: LucideIcon;
  tone: 'warm' | 'cold';
  label: string;
  children: string;
}) {
  return (
    <p className="flex gap-3 text-[15px] leading-[1.55]">
      <Icon
        aria-hidden
        strokeWidth={2}
        className={cn(
          'mt-[3px] h-4 w-4 shrink-0',
          tone === 'warm' ? 'text-[var(--k-amber)]' : 'text-[var(--k-cold)]'
        )}
      />
      <span className="text-[var(--k-soft)]">
        <span className="text-[var(--k-text)]">{label}: </span>
        {children}
      </span>
    </p>
  );
}

/**
 * One study idea: its picture on one side and, on the other, its number and
 * what it asks, what it would do, what it might show and what it likely
 * needs. `flip` puts the picture on the right, so the list alternates down
 * the page.
 */
function StudyRow({ study, flip }: { study: Study; flip: boolean }) {
  return (
    <li
      id={`study-${study.n}`}
      className="grid scroll-mt-24 grid-cols-1 items-center gap-x-10 gap-y-6 tablet:grid-cols-12 content-md:gap-x-16"
    >
      <div className={cn('k-reveal tablet:col-span-6', flip && 'tablet:order-2')}>
        <div className="rounded-[20px] border border-[color:var(--k-line)] bg-[radial-gradient(80%_90%_at_50%_40%,rgb(var(--k-cold-rgb)/0.13),rgb(var(--k-cold-rgb)/0.03)_70%)] px-4 py-5 tablet:px-7 tablet:py-9">
          <StudyGraphic n={study.n} />
        </div>
      </div>
      <div className={cn('tablet:col-span-6', flip && 'tablet:order-1')}>
        <h3 className="k-reveal k-serif text-[clamp(27px,2.7vw,38px)] leading-[1.08]">
          <span className="sr-only">Study </span>
          <span className="text-[var(--k-amber)]">{study.n}.</span> {study.title}
        </h3>
        <p className="k-reveal mt-4 text-[15.5px] leading-[1.62] text-[var(--k-soft)]">
          {study.idea}
        </p>
        <div className="k-reveal mt-5 space-y-2.5">
          <Detail icon={Eye} tone="warm" label="Might show">
            {study.shows}
          </Detail>
          <Detail icon={Wrench} tone="cold" label="Likely needs">
            {study.needs.join(' · ')}
          </Detail>
        </div>
      </div>
    </li>
  );
}

/**
 * The eleven study ideas as one list, in the order they build on one
 * another. Each has its own picture, sides alternating, and its detail is on
 * the page: nothing here sends the reader elsewhere. It ends by inviting a
 * study that is not listed.
 */
export function Studies() {
  return (
    <Section id="studies" labelledBy="studies-title">
      <StudyGraphicDefs />
      <SectionHead id="studies-title">
        What a study could <em>look at.</em>
      </SectionHead>
      <Lead>
        We are looking for scientists to propose studies in a letter of intent. Here are eleven
        ideas that interest us.
      </Lead>
      <ol className="mt-12 space-y-16 tablet:mt-20 tablet:space-y-28">
        {STUDIES.map((study, i) => (
          <StudyRow key={study.n} study={study} flip={i % 2 === 1} />
        ))}
      </ol>

      <div className="mx-auto mt-16 max-w-[40em] border-t border-[color:var(--k-line)] pt-14 text-center tablet:mt-28 tablet:pt-20">
        <h3 className="k-reveal k-serif text-[clamp(27px,2.7vw,38px)] leading-[1.08]">
          Or suggest a new study.
        </h3>
        <p className="k-reveal mx-auto mt-3 max-w-[30em] text-[16px] leading-[1.6] text-[var(--k-soft)]">
          Anything that might help tell what a knot is.
        </p>
        <div className="mt-7 flex justify-center">
          <WriteLetterButton />
        </div>
      </div>
    </Section>
  );
}
