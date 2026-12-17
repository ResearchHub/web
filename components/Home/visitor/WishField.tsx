'use client';

import { cn } from '@/utils/styles';
import { PROMPT } from './content';
import { useVisitor } from './side';
import type { WishPrompt } from './useWishPrompt';

/** Shared by the words and the field, so they wrap alike. */
const TYPE = 'font-semibold leading-[1.16] tracking-[-0.03em]';

/** A wish longer than this is set smaller, so it fits in the square. */
const LONG = 80;

/**
 * The sentence the visitor finishes, set in the page's own type. What you see is
 * drawn by the page; a see-through field with the same words lies on top, so the
 * caret lands in the right place however the sentence wraps.
 */
export function WishField({
  prompt,
  wish,
}: {
  readonly prompt: WishPrompt;
  readonly wish: string;
}) {
  const { side, tone } = useVisitor();
  const BEFORE = `${PROMPT[side].start} `;
  const { field, id, asking, writing, placeholder } = prompt;
  const type = cn(
    TYPE,
    wish.length > LONG ? 'text-[4.6cqmin]' : 'text-[6cqmin] right-sidebar:text-[5.6cqmin]'
  );
  return (
    <div className={cn('relative whitespace-pre-wrap [overflow-wrap:anywhere]', type)}>
      <span aria-hidden>
        {BEFORE}
        <span
          className={
            wish
              ? 'underline decoration-[0.07em] underline-offset-[0.16em]'
              : // An example, until something is typed.
                tone.faint
          }
        >
          {wish || placeholder}
        </span>
        {!wish && !writing && (
          <span className="ml-[0.04em] inline-block h-[0.8em] w-[0.045em] translate-y-[0.08em] animate-[pulse_1.1s_steps(2,jump-none)_infinite] bg-white motion-reduce:animate-none" />
        )}
        {'\u200b'}
      </span>
      <textarea
        ref={field}
        id={id}
        aria-label="Finish the sentence"
        aria-invalid={asking || undefined}
        aria-describedby={asking ? `${id}-ask` : undefined}
        value={BEFORE + wish}
        rows={1}
        autoComplete="off"
        spellCheck={false}
        onFocus={prompt.onFocus}
        onBlur={prompt.onBlur}
        onSelect={(event) => {
          // The start of the sentence is ours: the caret stays after it.
          const { selectionStart, selectionEnd } = event.currentTarget;
          if (selectionStart >= BEFORE.length) return;
          event.currentTarget.setSelectionRange(
            BEFORE.length,
            Math.max(BEFORE.length, selectionEnd)
          );
        }}
        onChange={(event) => {
          const text = event.target.value;
          if (text.startsWith(BEFORE)) prompt.write(text.slice(BEFORE.length));
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
          event.preventDefault();
          prompt.submit();
        }}
        className={cn(
          'absolute inset-0 m-0 h-full w-full resize-none overflow-hidden whitespace-pre-wrap border-0 bg-transparent p-0 caret-white outline-none [overflow-wrap:anywhere] selection:bg-white/30 focus:ring-0',
          type,
          // Only the caret shows: the words are drawn once, underneath.
          'text-transparent'
        )}
      />
    </div>
  );
}
