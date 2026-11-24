'use client';

import { useState, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import { HOME_DAF_LINE, HOME_PROMPT_EXAMPLES, HOME_TAX_LINE } from './homeCopy';
import { useDraftItSubmit } from './useDraftItSubmit';
import { useRotatingExample } from './useRotatingExample';

/** The tax note and the DAF link, marked until their wording is signed off. */
export function HomeTaxNote({ className }: { readonly className?: string }) {
  return (
    <span
      className={cn('text-[11.5px] leading-snug text-gray-400 tablet:!text-[12.5px]', className)}
    >
      {HOME_TAX_LINE}{' '}
      <Link
        href="/give"
        className="underline decoration-gray-300 underline-offset-2 hover:text-gray-600"
      >
        {HOME_DAF_LINE}
      </Link>{' '}
      <span
        title="This wording is waiting on review"
        className="whitespace-nowrap font-medium text-amber-700"
      >
        Wording pending review.
      </span>
    </span>
  );
}

/**
 * The visitor's prompt: a two-line box whose footer carries the tax note and
 * Draft it, which opens an RFP drafted from the words.
 */
export function HomePromptBox({ label }: { readonly label: string }) {
  const [value, setValue] = useState('');
  const { sending, submit } = useDraftItSubmit();
  const { placeholder, example, stop } = useRotatingExample(HOME_PROMPT_EXAMPLES);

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
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-gray-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-12px_rgba(37,99,235,0.18)] transition-shadow focus-within:border-primary-300 focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.10),0_10px_28px_-12px_rgba(37,99,235,0.22)]"
    >
      <label htmlFor="home-prompt" className="sr-only">
        {label}
      </label>
      <textarea
        id="home-prompt"
        rows={2}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onFocus={stop}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className="block min-h-[58px] w-full resize-none border-0 bg-transparent px-4 pb-0.5 pt-3.5 text-base leading-[1.45] text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0 tablet:!px-5 tablet:!pt-4 tablet:!text-[17px]"
      />
      <div className="flex items-center gap-3 py-2 pl-4 pr-2 tablet:!pl-5">
        <HomeTaxNote className="mr-auto min-w-0" />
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
  );
}
