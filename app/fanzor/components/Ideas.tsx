import type { CSSProperties } from 'react';
import { IDEAS, IDEAS_HEAD } from '../data/content';
import { Section, SectionHead } from './Parts';
import { IdeaIcon } from './Pictures';

export function Ideas() {
  return (
    <Section
      id="ideas"
      labelledBy="ideas-title"
      className="border-y border-[color:var(--fz-line)] bg-[var(--fz-ground-2)]"
    >
      <SectionHead id="ideas-title" head={IDEAS_HEAD} />
      <ol className="fz-reveal fz-study mt-10">
        {IDEAS.map((idea, i) => (
          <li key={idea.id} style={{ '--n': i } as CSSProperties}>
            <IdeaIcon id={idea.id} />
            <div>
              <h3 className="fz-display text-[clamp(22px,2.5cqw,30px)] leading-tight">
                {idea.name}
              </h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-[var(--fz-soft)]">{idea.says}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
