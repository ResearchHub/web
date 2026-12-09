'use client';

import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowRight, CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import { useHomeAnalytics } from './homeAnalytics';
import { HOME_MEMBER_PROMPT_EXAMPLE, HOME_PROMPT_EXAMPLES } from './homeCopy';
import { useDraftItSubmit } from './useDraftItSubmit';
import { useRotatingExample } from './useRotatingExample';

const BOX =
  'rounded-2xl border border-gray-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-12px_rgba(37,99,235,0.18)] transition-shadow focus-within:border-primary-300 focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.10),0_10px_28px_-12px_rgba(37,99,235,0.22)]';

/** One example, so the one-line prompt's placeholder stands still. */
const MEMBER_EXAMPLES = [HOME_MEMBER_PROMPT_EXAMPLE];

const FIELD_ID = 'home-prompt';
const ASK_ID = 'home-prompt-ask';

/**
 * The homepage's prompt, which opens an RFP drafted from the words: a
 * two-line box with Draft it under it, its placeholder typing out one example
 * after another, or, `compact` (the members' homepage), one line with Draft it
 * at its end and one example standing still. Draft it with nothing typed asks
 * for a question under the box instead.
 */
export function HomePromptBox({
  label,
  compact = false,
}: {
  readonly label: string;
  readonly compact?: boolean;
}) {
  const [value, setValue] = useState('');
  const [askingForPrompt, setAskingForPrompt] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { sending, submit } = useDraftItSubmit();
  const { placeholder, stop } = useRotatingExample(
    compact ? MEMBER_EXAMPLES : HOME_PROMPT_EXAMPLES
  );
  const started = useRef(false);
  const analytics = useHomeAnalytics();

  const onChange = (text: string) => {
    setValue(text);
    if (text.trim()) setAskingForPrompt(false);
    if (!started.current && text.trim()) {
      started.current = true;
      analytics.promptStarted();
    }
  };

  const onSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    if (sending) return;
    const typed = value.trim();
    if (!typed) {
      setAskingForPrompt(true);
      analytics.promptEmpty();
      (compact ? inputRef : textareaRef).current?.focus();
      return;
    }
    analytics.promptSubmitted(typed.length);
    submit(typed);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onSubmit();
    }
  };

  const labelElement = (
    <label htmlFor={FIELD_ID} className="sr-only">
      {label}
    </label>
  );

  // Read out when it appears, and tied to the box as what is wrong with it.
  const field = {
    id: FIELD_ID,
    value,
    onFocus: stop,
    placeholder,
    autoComplete: 'off',
    'aria-invalid': askingForPrompt || undefined,
    'aria-describedby': askingForPrompt ? ASK_ID : undefined,
  } as const;
  const ask = askingForPrompt && (
    <p
      id={ASK_ID}
      role="alert"
      className="mt-2 flex items-center gap-1.5 pl-1 text-sm font-medium text-red-600"
    >
      <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
      Describe a question first.
    </p>
  );

  const draftIt = (
    <Button
      type="submit"
      disabled={sending}
      className="h-10 shrink-0 gap-2 rounded-xl px-4 text-[14.5px] font-semibold"
    >
      {sending ? 'Opening…' : 'Draft it'}
      {!sending && <ArrowRight className="h-4 w-4" aria-hidden />}
    </Button>
  );

  if (compact) {
    return (
      <>
        <form onSubmit={onSubmit} className={cn(BOX, 'flex items-center gap-2 p-1.5 pl-4')}>
          {labelElement}
          {/* One line: a long question scrolls inside it. Enter sends. */}
          <input
            {...field}
            ref={inputRef}
            type="text"
            enterKeyHint="go"
            onChange={(event) => onChange(event.target.value)}
            className="h-10 min-w-0 flex-1 text-ellipsis border-0 bg-transparent p-0 text-base text-gray-900 outline-none placeholder:text-gray-500 focus:ring-0 tablet:!text-[17px]"
          />
          {draftIt}
        </form>
        {ask}
      </>
    );
  }

  return (
    <>
      <form onSubmit={onSubmit} className={BOX}>
        {labelElement}
        <textarea
          {...field}
          ref={textareaRef}
          rows={2}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          className="block min-h-[58px] w-full resize-none border-0 bg-transparent px-4 pb-0.5 pt-3.5 text-base leading-[1.45] text-gray-900 outline-none placeholder:text-gray-500 focus:ring-0 tablet:!px-5 tablet:!pt-4 tablet:!text-[17px]"
        />
        <div className="flex justify-end p-2">{draftIt}</div>
      </form>
      {ask}
    </>
  );
}
