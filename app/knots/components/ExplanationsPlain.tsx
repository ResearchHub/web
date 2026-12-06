import { Lightbulb, Unlock, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/styles';
import { EXPLANATIONS, type Explanation } from '../data/content';
import { Likeness } from './ExplanationLikenesses';
import { FilmDefs, MechanismFilm } from './ExplanationsFilms';

/**
 * The seven accounts for a general reader, two ways. Both use the plain
 * wording (`plain` on each account) and keep the account's own name in small
 * type, so a specialist can still find it.
 */

export const PANEL =
  'rounded-[20px] border border-[color:var(--k-line)] bg-[radial-gradient(80%_90%_at_50%_40%,rgb(var(--k-cold-rgb)/0.13),rgb(var(--k-cold-rgb)/0.03)_70%)]';

export const NOTE =
  'Each idea is summarised from the project’s own site, in plainer words than its authors use. The pictures and likenesses are ours, to help a general reader; they are schematic and are not measurements.';

/** The account's own name and where it comes from, small. */
export function Source({ account, className }: { account: Explanation; className?: string }) {
  return (
    <p className={cn('k-mono text-[10px] leading-[1.5] text-[var(--k-mute)]', className)}>
      Known as {account.name}
      <span className="mx-1.5 opacity-50">·</span>
      {account.from}
    </p>
  );
}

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
 * One list, like the study ideas: each idea a row, a labelled picture of it
 * in the body on one side and, on the other, what it says, what it is like
 * and what would happen when a knot lets go. Sides alternate.
 */
export function ExplanationsPlainList() {
  return (
    <div className="mt-12 tablet:mt-20">
      <FilmDefs />
      <ol className="space-y-16 tablet:space-y-24">
        {EXPLANATIONS.map((account, i) => (
          <li
            key={account.id}
            className="grid grid-cols-1 items-center gap-x-10 gap-y-6 tablet:grid-cols-12 content-md:gap-x-16"
          >
            <div className={cn('k-reveal tablet:col-span-6', i % 2 === 1 && 'tablet:order-2')}>
              <div className={cn(PANEL, 'px-3 py-4 tablet:px-6 tablet:py-7')}>
                <MechanismFilm id={account.id} labelled />
              </div>
            </div>
            <div className={cn('tablet:col-span-6', i % 2 === 1 && 'tablet:order-1')}>
              <h3 className="k-reveal k-serif text-[clamp(27px,2.7vw,38px)] leading-[1.08]">
                <span className="sr-only">Idea </span>
                <span className="text-[var(--k-amber)]">{i + 1}.</span> {account.plain.name}
              </h3>
              <Source account={account} className="k-reveal mt-2" />
              <p className="k-reveal mt-4 text-[15.5px] leading-[1.62] text-[var(--k-soft)]">
                {account.plain.says}
              </p>
              <div className="k-reveal mt-5 space-y-2.5">
                <Detail icon={Lightbulb} tone="cold" label="It is like">
                  {`${account.plain.like}.`}
                </Detail>
                <Detail icon={Unlock} tone="warm" label="When it lets go">
                  {account.plain.after}
                </Detail>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-12 text-[12.5px] leading-[1.55] text-[var(--k-mute)]">{NOTE}</p>
    </div>
  );
}

/**
 * Seven cards, each led by an everyday likeness that holds and lets go: a
 * kinked hose, a light left on. Under it the idea in a sentence and what
 * would happen at a release. An eighth says no one has recorded one.
 */
export function ExplanationsLikenesses() {
  return (
    <div className="k-reveal mt-12 tablet:mt-16">
      <FilmDefs />
      {/* On phones the cards sit in a row to swipe through; wider, a grid. */}
      <ol className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] mobile:mx-0 mobile:grid mobile:grid-cols-2 mobile:gap-4 mobile:overflow-visible mobile:px-0 mobile:pb-0 content-md:grid-cols-4 [&::-webkit-scrollbar]:hidden">
        {EXPLANATIONS.map((account, i) => (
          <li
            key={account.id}
            className="flex w-[80%] shrink-0 snap-center flex-col overflow-hidden rounded-[14px] border border-[color:var(--k-line)] bg-[var(--k-night-2)] mobile:w-auto"
          >
            <div className="border-b border-[color:var(--k-line)] bg-[radial-gradient(80%_90%_at_50%_40%,rgb(var(--k-cold-rgb)/0.13),rgb(var(--k-cold-rgb)/0.03)_70%)] px-3 py-3">
              <Likeness id={account.id} />
            </div>
            <div className="flex flex-1 flex-col p-4 tablet:p-5">
              <p className="k-mono text-[10px] text-[var(--k-mute)]">
                {String(i + 1).padStart(2, '0')}
                <span className="mx-1.5 opacity-50">·</span>
                Like {account.plain.like}
              </p>
              <h3 className="k-serif mt-2 text-[26px] leading-[1.04] tablet:text-[28px]">
                {account.plain.name}
              </h3>
              <p className="mt-2.5 text-[13.5px] leading-[1.5] text-[var(--k-soft)]">
                {account.plain.says}
              </p>
              <div className="mt-auto pt-5">
                <p className="k-mono border-t border-[color:var(--k-line)] pt-3 text-[9.5px] text-[var(--k-mute)]">
                  When it lets go
                </p>
                <p className="k-serif mt-1 text-[21px] leading-[1.08]">
                  <em>{account.plain.after}</em>
                </p>
                <Source account={account} className="mt-3 text-[9.5px]" />
              </div>
            </div>
          </li>
        ))}
        <li className="flex w-[80%] shrink-0 snap-center flex-col rounded-[14px] border border-dashed border-[color:var(--k-line-2)] p-4 mobile:w-auto tablet:p-5">
          <p className="k-mono text-[10px] text-[var(--k-amber)]">Which is it?</p>
          <p className="k-serif mt-3 text-[30px] leading-[1.04] tablet:text-[34px]">
            Each would look different at the moment a knot lets go. No one has <em>recorded it.</em>
          </p>
          <p className="mt-auto pt-5 text-[13.5px] leading-[1.5] text-[var(--k-soft)]">
            That is what this call is for.
          </p>
        </li>
      </ol>
      <p className="mt-5 text-[12.5px] leading-[1.55] text-[var(--k-mute)]">{NOTE}</p>
    </div>
  );
}
