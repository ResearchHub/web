import { IDEAS, IDEAS_HEAD, IDEA_LINE_LABEL } from '../data/content';
import { Cited, Section, SectionHead } from './Parts';
import { IdeaIcon } from './Pictures';
import { PictureStage } from './PictureStage';
import { SideScroller } from './SideScroller';

/** A sentence set after a label and a colon: "The door opens." reads "the door opens." */
const afterColon = (sentence: string) => sentence.charAt(0).toLowerCase() + sentence.slice(1);

/**
 * A handful of ideas side by side in one row, scrolled sideways where they
 * do not fit: each a numeral and a small picture that plays (the card runs
 * it: `PictureStage`), a plain name, one or two sentences and, at most, one
 * labelled line. The headline is the
 * section's only title; nothing sits under the row. On phones a short line
 * says the row swipes: it belongs to the control, and is the only hint on
 * the page.
 */
export function Ideas() {
  return (
    <Section id="ideas" labelledBy="ideas-title">
      <SectionHead id="ideas-title" head={IDEAS_HEAD} />
      <div className="eb-reveal mt-10 tablet:mt-12">
        <SideScroller
          label={`${IDEAS_HEAD.text} ${IDEAS_HEAD.emphasis}`}
          hint="Swipe to see them all"
        >
          <ol className="flex w-max gap-x-9 tablet:gap-x-10">
            {IDEAS.map((idea, i) => (
              <PictureStage
                as="li"
                key={idea.id}
                delay={i * 0.7}
                className="w-[236px] shrink-0 snap-start tablet:w-[248px]"
              >
                <div className="flex items-end justify-between gap-4">
                  <span className="eb-display block text-[56px] italic lining-nums leading-[0.8] text-[var(--eb-mark)]">
                    {idea.figure ?? i + 1}
                  </span>
                  <IdeaIcon id={idea.id} />
                </div>
                <h3 className="eb-display mt-5 text-[27px] leading-[1.06]">{idea.name}</h3>
                <p className="mt-2.5 text-[15px] leading-[1.6] text-[var(--eb-soft)]">
                  <Cited text={idea.says} />
                </p>
                {IDEA_LINE_LABEL && idea.line && (
                  <p className="mt-3 text-[13.5px] leading-[1.55] text-[var(--eb-mute)]">
                    <span className="text-[var(--eb-text)]">{IDEA_LINE_LABEL}:</span>{' '}
                    <Cited text={afterColon(idea.line)} />
                  </p>
                )}
              </PictureStage>
            ))}
          </ol>
        </SideScroller>
      </div>
    </Section>
  );
}
