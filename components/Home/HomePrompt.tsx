'use client';

import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { handOffPrompt } from '@/components/AIMode/promptHandoff';
import { newDraftTarget, workspaceHref } from '@/components/AIMode/workspaceUrl';
import { Button } from '@/components/ui/Button';
import { HOME_PROMPT_EXAMPLES, HOME_TAX_LINE } from './homeCopy';
import { useRotatingExample } from './useRotatingExample';

/** If the workspace has not opened by then, the button can be pressed again. */
const RETRY_AFTER_MS = 6000;

/**
 * The homepage's question box. Sending opens the workspace's new-RFP screen
 * with the words handed over, where they go out as the first message: the
 * workspace creates the draft and its chat, exactly as if they had been typed
 * there. A signed-out visitor signs in there first; the words wait for them.
 */
export function HomePrompt() {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [sending, setSending] = useState(false);
  const { placeholder, example } = useRotatingExample(HOME_PROMPT_EXAMPLES, value !== '');

  // Normally the page is gone long before this. A navigation that never
  // lands must not leave the box stuck; pressing again only navigates again,
  // since the workspace, not this page, sends the prompt.
  useEffect(() => {
    if (!sending) return;
    const timer = setTimeout(() => setSending(false), RETRY_AFTER_MS);
    return () => clearTimeout(timer);
  }, [sending]);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (sending) return;
    const text = value.trim() || example;
    if (!text) return;
    setSending(true);
    handOffPrompt(text);
    router.push(workspaceHref(newDraftTarget('fund')));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="mx-auto w-full max-w-[700px]">
      <h1 className="text-balance text-center font-serif text-[34px] font-medium leading-[1.06] tracking-tight text-gray-900 tablet:!text-[52px]">
        What should science <em className="text-primary-600">find out next?</em>
      </h1>
      <p className="mx-auto mb-6 mt-3.5 max-w-[520px] text-balance text-center text-[15.5px] text-gray-500 tablet:!mb-8 tablet:!text-[17px]">
        Describe it in a sentence. We’ll draft a funding opportunity that scientists can apply to.
      </p>

      <form
        onSubmit={submit}
        className="rounded-2xl border border-gray-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(37,99,235,0.18)] transition-shadow focus-within:border-primary-300 focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.10),0_12px_32px_-12px_rgba(37,99,235,0.22)]"
      >
        <label htmlFor="home-prompt" className="sr-only">
          Describe what you want answered
        </label>
        <textarea
          id="home-prompt"
          rows={2}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="block min-h-[104px] w-full resize-none border-0 bg-transparent px-4 pb-1 pt-4 text-[16.5px] leading-[1.45] text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0 tablet:!min-h-[92px] tablet:!px-[22px] tablet:!pt-5 tablet:!text-lg"
        />
        <div className="flex items-center gap-3 p-2 tablet:!py-2.5 tablet:!pl-[22px] tablet:!pr-2.5">
          <span className="mr-auto hidden text-[13px] text-gray-400 tablet:!inline">
            You edit the draft before anything goes live.
          </span>
          <Button
            type="submit"
            disabled={sending}
            className="h-11 w-full gap-2 rounded-xl px-[18px] text-[15px] font-semibold tablet:!w-auto"
          >
            {sending ? 'Opening…' : 'Draft it'}
            {!sending && <ArrowRight className="h-4 w-4" aria-hidden />}
          </Button>
        </div>
      </form>

      <p className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[13px] text-gray-500">
        {HOME_TAX_LINE}
        <span
          title="This wording is waiting on review"
          className="inline-flex items-center rounded-md border border-dashed border-amber-400 bg-amber-50 px-[7px] py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700"
        >
          Wording pending review
        </span>
      </p>
    </div>
  );
}
