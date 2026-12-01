import type { CSSProperties } from 'react';
import { IDEAS, IDEAS_HEAD, IDEAS_LEAD, IDEA_LINE_LABEL } from '../data/content';
import { Cited, Lead, Section, SectionHead } from './Parts';
import { IdeaIcon } from './Pictures';
import { SideScroller } from './SideScroller';

/** A sentence set after a label and a colon: "The door opens." reads "the door opens." */
const afterColon = (sentence: string) => sentence.charAt(0).toLowerCase() + sentence.slice(1);

/**
 * A handful of ideas side by side in one row, scrolled sideways where they
 * do not fit: each a numeral and a small animated icon, a plain name, one or
 * two sentences and, at most, one labelled line. The headline is the
 * section's only title; nothing sits under the row. On phones a short line
 * says the row swipes: it belongs to the control, and is the only hint on
 * the page.
 */
export function Ideas() {
  return (
    <Section id="ideas" labelledBy="ideas-title">
      <SectionHead id="ideas-title" head={IDEAS_HEAD} />
      {IDEAS_LEAD && (
        <Lead>
          <Cited text={IDEAS_LEAD} />
        </Lead>
      )}
      <div className="ll-reveal mt-10 tablet:mt-12">
        <SideScroller
          label={`${IDEAS_HEAD.text} ${IDEAS_HEAD.emphasis}`}
          hint="Swipe to see them all"
        >
          <ol className="flex w-max gap-x-9 tablet:gap-x-10">
            {IDEAS.map((idea, i) => (
              <li
                key={idea.id}
                style={{ '--n': i } as CSSProperties}
                className="w-[236px] shrink-0 snap-start tablet:w-[248px]"
              >
                <div className="flex items-end justify-between gap-4">
                  <span className="ll-display block text-[56px] italic lining-nums leading-[0.8] text-[var(--ll-mark)]">
                    {idea.figure ?? i + 1}
                  </span>
                  <IdeaIcon id={idea.id} />
                </div>
                <h3 className="ll-display mt-5 text-[27px] leading-[1.06]">{idea.name}</h3>
                <p className="mt-2.5 text-[15px] leading-[1.6] text-[var(--ll-soft)]">
                  <Cited text={idea.says} />
                </p>
                {IDEA_LINE_LABEL && idea.line && (
                  <p className="mt-3 text-[13.5px] leading-[1.55] text-[var(--ll-mute)]">
                    <span className="text-[var(--ll-text)]">{IDEA_LINE_LABEL}:</span>{' '}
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
