import type { CSSProperties } from 'react';
import { IDEAS, IDEAS_HEAD, IDEA_LINE_LABEL } from '../data/content';
import { Cited, Section, SectionHead } from './Parts';
import { IdeaIcon } from './Pictures';
import { SideScroller } from './SideScroller';

/** A sentence set after a label and a colon: "The door opens." reads "the door opens." */
const afterColon = (sentence: string) => sentence.charAt(0).toLowerCase() + sentence.slice(1);

/**
 * A handful of ideas side by side in one row, sharing the column's whole
 * width when they fit and scrolled sideways where they do not: each a
 * numeral and a small animated icon, a plain name, one or two sentences
 * and, at most, one labelled line. The headline is the
 * section's only title; nothing sits under the row. On phones a short line
 * says the row swipes: it belongs to the control, and is the only hint on
 * the page.
 */
export function Ideas() {
  return (
    <Section id="ideas" labelledBy="ideas-title">
      <SectionHead id="ideas-title" head={IDEAS_HEAD} />
      <div className="bp-reveal mt-10 tablet:mt-12">
        <SideScroller
          label={`${IDEAS_HEAD.text} ${IDEAS_HEAD.emphasis}`}
          hint="Swipe to see them all"
        >
          <ol className="flex w-max min-w-full gap-x-9 tablet:gap-x-12">
            {IDEAS.map((idea, i) => (
              <li
                key={idea.id}
                style={{ '--n': i } as CSSProperties}
                className="w-[236px] shrink-0 grow snap-start tablet:w-[248px]"
              >
                <div className="flex items-end gap-6">
                  <span className="bp-display block text-[56px] italic lining-nums leading-[0.8] text-[var(--bp-mark)]">
                    {idea.figure ?? i + 1}
                  </span>
                  <IdeaIcon id={idea.id} />
                </div>
                <h3 className="bp-display mt-5 text-[27px] leading-[1.06]">{idea.name}</h3>
                <p className="mt-2.5 text-[15px] leading-[1.6] text-[var(--bp-soft)]">
                  <Cited text={idea.says} />
                </p>
                {IDEA_LINE_LABEL && idea.line && (
                  <p className="mt-3 text-[13.5px] leading-[1.55] text-[var(--bp-mute)]">
                    <span className="text-[var(--bp-text)]">{IDEA_LINE_LABEL}:</span>{' '}
                    <Cited text={afterColon(idea.line)} />
                  </p>
                )}
              </li>
            ))}
          </ol>
        </SideScroller>
      </div>
    </Section>
  );
}
