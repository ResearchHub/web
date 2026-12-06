import type { CSSProperties } from 'react';
import { EXPLANATIONS } from '../data/content';
import { IdeaIcon } from './IdeaIcons';
import { SideScroller } from './SideScroller';

/** A sentence set after a label and a colon: "The vessel opens." reads "the vessel opens." */
const afterColon = (sentence: string) => sentence.charAt(0).toLowerCase() + sentence.slice(1);

/**
 * The seven ideas side by side in one row, scrolled sideways where they do
 * not fit, laid out as the open problem is on /consciousness: a numeral and
 * a flat icon, the idea's plain name, what it says and, smaller, what would
 * happen when a knot lets go.
 */
export function ExplanationsRow() {
  return (
    <div className="k-reveal mt-10 tablet:mt-12">
      <SideScroller label="Seven ideas about what a knot is" hint="Swipe to see all seven">
        <ol className="flex w-max gap-x-9 tablet:gap-x-10">
          {EXPLANATIONS.map((account, i) => (
            <li
              key={account.id}
              style={{ '--i': i } as CSSProperties}
              className="w-[236px] shrink-0 snap-start tablet:w-[248px]"
            >
              <div className="flex items-end justify-between gap-4">
                <span className="k-serif block text-[56px] italic lining-nums leading-[0.8] text-[var(--k-amber)]">
                  <span className="sr-only">Idea </span>
                  {i + 1}
                </span>
                <IdeaIcon id={account.id} />
              </div>
              <h3 className="k-serif mt-5 text-[27px] leading-[1.06]">{account.plain.name}</h3>
              <p className="mt-2.5 text-[15px] leading-[1.6] text-[var(--k-soft)]">
                {account.plain.says}
              </p>
              <p className="mt-3 text-[13.5px] leading-[1.55] text-[var(--k-mute)]">
                <span className="text-[var(--k-text)]">When it lets go:</span>{' '}
                {afterColon(account.plain.after)}
              </p>
            </li>
          ))}
        </ol>
      </SideScroller>
    </div>
  );
}
