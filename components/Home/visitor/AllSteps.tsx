'use client';

import { STEPS } from './content';
import { useVisitor } from './side';

/** The five steps in full for screen readers, where the page itself shows one at a time. */
export function AllSteps() {
  const { side } = useVisitor();
  return (
    <ol aria-label="How it works" className="sr-only">
      {STEPS[side].map(({ word, title, text }) => (
        <li key={word}>
          {word}: {title}. {text}
        </li>
      ))}
    </ol>
  );
}
