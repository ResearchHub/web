import { STORY, STORY_HEAD } from '../data/content';
import { Cited, Section, SectionHead } from './Parts';
import { StoryPicture } from './Pictures';

/**
 * How the question began, as the call tells it: the night of 12 April 1950
 * in three steps, each a picture with a line or two under it. The first of
 * the page's setup sections.
 */
export function Story() {
  return (
    <Section id="story" labelledBy="story-title">
      <SectionHead id="story-title" head={STORY_HEAD} />
      <ol className="mt-10 grid grid-cols-1 gap-x-7 gap-y-11 tablet:mt-14 tablet:grid-cols-3">
        {STORY.map((step, i) => (
          <li key={step.id} className="ll-reveal">
            <div className="overflow-hidden rounded-[28px]">
              <StoryPicture id={step.id} />
            </div>
            <h3 className="ll-display mt-5 flex items-baseline gap-2.5 text-[23px] leading-[1.12] tablet:text-[25px]">
              <span className="text-[var(--ll-mark)]">{i + 1}</span>
              {step.title}
            </h3>
            <p className="mt-2 text-[15.5px] leading-[1.6] text-[var(--ll-soft)]">
              <Cited text={step.text} />
            </p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
