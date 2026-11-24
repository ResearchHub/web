'use client';

import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/styles';
import { useHomeAnalytics } from './homeAnalytics';
import {
  HOME_DAF_ASSURANCE,
  HOME_PROMPT_EXAMPLES,
  HOME_TAX_ASSURANCE,
  HOME_TAX_FOOTNOTE,
} from './homeCopy';
import { useDraftItSubmit } from './useDraftItSubmit';
import { useRotatingExample } from './useRotatingExample';

/** Tax-deductible and DAF eligible, each with a green check, as on /give. DAF leads there. */
function HomeAssurances({ className }: { readonly className?: string }) {
  const analytics = useHomeAnalytics();
  const check = (
    <Check className="h-4 w-4 shrink-0 text-emerald-500" strokeWidth={2.5} aria-hidden />
  );
  return (
    <ul
      className={cn(
        'flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] font-medium text-gray-700 tablet:!text-[13.5px]',
        className
      )}
    >
      <li>
        <Tooltip content={HOME_TAX_FOOTNOTE} position="top" width="w-56">
          <span tabIndex={0} className="flex cursor-help items-center gap-1">
            {check}
            {HOME_TAX_ASSURANCE}
            <span aria-hidden className="text-gray-400">
              *
            </span>
            <span className="sr-only">: {HOME_TAX_FOOTNOTE}</span>
          </span>
        </Tooltip>
      </li>
      <li>
        <Link
          href="/give"
          onClick={() => analytics.ctaClicked('give_daf')}
          className="flex items-center gap-1 hover:text-gray-900 hover:underline"
        >
          {check}
          {HOME_DAF_ASSURANCE}
        </Link>
      </li>
    </ul>
  );
}

/**
 * The visitor's prompt: a two-line box whose footer carries what a funder
 * wants to know before giving, and Draft it, which opens an RFP drafted from
 * the words.
 */
export function HomePromptBox({ label }: { readonly label: string }) {
  const [value, setValue] = useState('');
  const { sending, submit } = useDraftItSubmit();
  const { placeholder, example, stop } = useRotatingExample(HOME_PROMPT_EXAMPLES);
  const started = useRef(false);
  const analytics = useHomeAnalytics();

  const onChange = (text: string) => {
    setValue(text);
    if (!started.current && text.trim()) {
      started.current = true;
      analytics.promptStarted();
    }
  };

  const onSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    if (sending) return;
    const typed = value.trim();
    analytics.promptSubmitted(!typed, (typed || example).length);
    submit(typed || example);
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
        onChange={(event) => onChange(event.target.value)}
        onFocus={stop}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className="block min-h-[58px] w-full resize-none border-0 bg-transparent px-4 pb-0.5 pt-3.5 text-base leading-[1.45] text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0 tablet:!px-5 tablet:!pt-4 tablet:!text-[17px]"
      />
      <div className="flex items-center gap-3 py-2 pl-4 pr-2 tablet:!pl-5">
        <HomeAssurances className="mr-auto min-w-0" />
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
