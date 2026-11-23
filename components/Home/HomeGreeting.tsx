'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { HOME_PROMPT_EXAMPLES } from './homeCopy';
import { useDraftItSubmit } from './useDraftItSubmit';
import { useRotatingExample } from './useRotatingExample';

/**
 * The signed-in hero, one line: a greeting and a one-line prompt with Draft
 * it. A returning user knows how it works, so there are no steps.
 */
export function HomeGreeting({ firstName }: { readonly firstName: string }) {
  const [value, setValue] = useState('');
  const { sending, submit } = useDraftItSubmit();
  const { placeholder, example, stop } = useRotatingExample(HOME_PROMPT_EXAMPLES);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit(value.trim() || example);
  };

  return (
    <div className="flex flex-col gap-2.5 tablet:!flex-row tablet:!items-center tablet:!gap-[18px]">
      <div className="shrink-0">
        <h1 className="font-serif text-[22px] font-medium leading-[1.1] tracking-tight text-gray-900 tablet:!text-[26px]">
          {firstName ? `Hi ${firstName}.` : 'Hi there.'}
        </h1>
        <p className="text-[13px] text-gray-500">What should science find out next?</p>
      </div>
      <form
        onSubmit={onSubmit}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-[14px] border border-gray-200 bg-white py-1.5 pl-4 pr-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_22px_-14px_rgba(37,99,235,0.2)] transition-shadow focus-within:border-primary-300 focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.10)]"
      >
        <Sparkles className="h-4 w-4 shrink-0 text-primary-600" aria-hidden />
        <label htmlFor="home-prompt" className="sr-only">
          Describe a funding opportunity
        </label>
        <input
          id="home-prompt"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onFocus={stop}
          placeholder={placeholder}
          autoComplete="off"
          className="min-w-0 flex-1 border-0 bg-transparent py-1.5 text-[15.5px] text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0"
        />
        <Button
          type="submit"
          disabled={sending}
          className="h-10 shrink-0 gap-2 rounded-xl px-4 text-[14.5px] font-semibold"
        >
          {sending ? 'Opening…' : 'Draft it'}
          {!sending && <ArrowRight className="h-4 w-4" aria-hidden />}
        </Button>
      </form>
    </div>
  );
}
