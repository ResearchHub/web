import type { CSSProperties } from 'react';
import { IDEAS, IDEAS_HEAD, IDEA_LINE_LABEL } from '../data/content';
import { Cited, Section, SectionHead } from './Parts';
import { IdeaIcon } from './Pictures';
import { SideScroller } from './SideScroller';

/** A sentence set after a label and a colon: "The door opens." reads "the door opens." */
const afterColon = (sentence: string) => sentence.charAt(0).toLowerCase() + sentence.slice(1);

/**
 * A handful of ideas side by side in one row, scrolled sideways where they
 * do not fit: each an animated picture in its own tile, a lettered plain
 * name (letters, not numbers: they are rival accounts, not steps), one or
 * two sentences and, at most, one labelled line. The headline is the
 * section's only title; nothing sits under the row. On phones a short line
 * says the row swipes: it belongs to the control, and is the only hint on
 * the page.
 */
export function Ideas() {
  return (
    <Section id="ideas" labelledBy="ideas-title">
      <SectionHead id="ideas-title" head={IDEAS_HEAD} />
      <div className="mg-reveal mt-10 tablet:mt-12">
        <SideScroller
          label={`${IDEAS_HEAD.text} ${IDEAS_HEAD.emphasis}`}
          hint="Swipe to see them all"
        >
          <ol className="flex w-max gap-x-9 tablet:gap-x-10">
            {IDEAS.map((idea, i) => (
              <li
                key={idea.id}
                style={{ '--n': i } as CSSProperties}
                className="w-[284px] shrink-0 snap-start tablet:w-[332px]"
              >
                <div className="rounded-[18px] border border-[color:var(--mg-line)] bg-[var(--mg-ground-2)] px-2 py-3">
                  <IdeaIcon id={idea.id} />
                </div>
                <h3 className="mg-display mt-5 text-[27px] leading-[1.06]">
                  <span className="lining-nums text-[var(--mg-mark)]">{idea.figure ?? i + 1}.</span>{' '}
                  {idea.name}
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.6] text-[var(--mg-soft)]">
                  <Cited text={idea.says} />
                </p>
                {IDEA_LINE_LABEL && idea.line && (
                  <p className="mt-3 text-[13.5px] leading-[1.55] text-[var(--mg-mute)]">
                    <span className="text-[var(--mg-text)]">{IDEA_LINE_LABEL}:</span>{' '}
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
