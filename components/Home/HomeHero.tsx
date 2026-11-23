'use client';

import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { HOME_PROMPT_EXAMPLES, HOME_STEPS, HOME_TAX_LINE } from './homeCopy';
import { useDraftItSubmit } from './useDraftItSubmit';
import { useRotatingExample } from './useRotatingExample';

/**
 * The signed-out hero: the question, a prompt box whose footer carries the
 * tax note, and how it works in one row of four steps. Kept short so the open
 * funding starts high on the page.
 */
export function HomeHero() {
  const [value, setValue] = useState('');
  const { sending, submit } = useDraftItSubmit();
  const { placeholder, example } = useRotatingExample(HOME_PROMPT_EXAMPLES, value !== '');

  const onSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    submit(value.trim() || example);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <h1 className="text-balance text-center font-serif text-[30px] font-medium leading-[1.08] tracking-tight text-gray-900 tablet:!text-[42px]">
        What should science <em className="text-primary-600">find out next?</em>
      </h1>
      <p className="mx-auto mb-4 mt-2 max-w-[520px] text-balance text-center text-[14.5px] text-gray-500 tablet:!mb-[18px] tablet:!text-[15.5px]">
        Describe it in a sentence. We’ll draft a funding opportunity that scientists can apply to.
      </p>

      <form
        onSubmit={onSubmit}
        className="rounded-2xl border border-gray-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-12px_rgba(37,99,235,0.18)] transition-shadow focus-within:border-primary-300 focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.10),0_10px_28px_-12px_rgba(37,99,235,0.22)]"
      >
        <label htmlFor="home-prompt" className="sr-only">
          What should science find out next?
        </label>
        <textarea
          id="home-prompt"
          rows={2}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="block min-h-[58px] w-full resize-none border-0 bg-transparent px-4 pb-0.5 pt-3.5 text-base leading-[1.45] text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0 tablet:!px-5 tablet:!pt-4 tablet:!text-[17px]"
        />
        <div className="flex items-center gap-3 py-2 pl-4 pr-2 tablet:!pl-5">
          <span className="mr-auto min-w-0 text-[11.5px] leading-snug text-gray-400 tablet:!text-[12.5px]">
            {HOME_TAX_LINE}{' '}
            <span
              title="This wording is waiting on review"
              className="whitespace-nowrap font-medium text-amber-700"
            >
              Wording pending review.
            </span>
          </span>
          <Button
            type="submit"
            disabled={sending}
            className="h-10 shrink-0 gap-2 rounded-xl px-4 text-[14.5px] font-semibold"
          >
            {sending ? 'Opening…' : 'Draft it'}
            {!sending && <ArrowRight className="h-4 w-4" aria-hidden />}
          </Button>
        </div>
      </form>

      <ol
        aria-label="How it works"
        className="mx-auto mt-[18px] grid max-w-[920px] grid-cols-2 gap-y-3 tablet:!mt-[22px] tablet:!grid-cols-4 tablet:!gap-y-0"
      >
        {HOME_STEPS.map((step, index) => (
          <li key={step.title} className="relative flex items-start gap-2.5 px-2 tablet:!px-3">
            {/* The line joining a step to the one before it, from the tablet up. */}
            {index > 0 && (
              <span
                aria-hidden
                className="absolute -left-3.5 top-[11px] hidden h-px w-4 bg-gray-200 tablet:!block"
              />
            )}
            <span className="grid h-[23px] w-[23px] shrink-0 place-items-center rounded-full border border-gray-200 bg-white text-xs font-semibold text-gray-500">
              {index + 1}
            </span>
            <span className="min-w-0">
              <b className="block text-sm font-semibold leading-tight text-gray-900">
                {step.title}
              </b>
              <span className="mt-px hidden text-[12.5px] leading-snug text-gray-500 tablet:!block">
                {step.text}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
