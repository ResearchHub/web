'use client';

import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import { EMPTY, PROMPT, SENDING, TITLE } from './content';
import { useVisitor } from './side';
import type { WishPrompt } from './useWishPrompt';
import { WishField } from './WishField';

/**
 * The title, the sentence to finish and its button, inside the square.
 * `choices` (a scientist's ORCID and privacy) go between the sentence and the
 * button; `after` (a funder's facts) goes under the button.
 */
export function Ask({
  prompt,
  wish,
  choices,
  after,
}: {
  readonly prompt: WishPrompt;
  readonly wish: string;
  readonly choices?: ReactNode;
  readonly after?: ReactNode;
}) {
  const { side, tone } = useVisitor();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        prompt.submit();
      }}
      className="flex h-full flex-col text-white"
    >
      <h1 className="mb-[3cqmin] text-[12.6cqmin] font-semibold leading-[0.98] tracking-[-0.05em]">
        {TITLE.map((line) => (
          <span key={line} className="block">
            {line}{' '}
          </span>
        ))}
      </h1>
      <div className="mt-auto">
        <WishField prompt={prompt} wish={wish} />
        {prompt.asking && (
          <p id={`${prompt.id}-ask`} role="alert" className="mt-2 text-[15px] font-medium">
            {EMPTY}.
          </p>
        )}
      </div>
      {choices}
      <Button
        type="submit"
        disabled={prompt.sending}
        className={cn(
          tone.plain,
          'mt-[5cqmin] h-[50px] w-full shrink-0 justify-between px-4 text-[17px] font-semibold right-sidebar:h-16 right-sidebar:px-6 right-sidebar:text-xl'
        )}
      >
        {prompt.sending ? SENDING : PROMPT[side].action}
        <ArrowRight className="h-5 w-5" aria-hidden />
      </Button>
      {after}
    </form>
  );
}
