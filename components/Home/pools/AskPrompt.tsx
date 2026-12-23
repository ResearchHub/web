'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, CircleAlert } from 'lucide-react';
import { ASK_TEXT_PARAM } from '@/components/TopicPools/AskPage';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import { PROMPT_BOX } from '../promptBoxLook';
import { useRotatingExample } from '../useRotatingExample';

const EXAMPLES = [
  'why some people age more slowly',
  'if creatine helps when I’m tired',
  'whether my dreams mean anything',
  'if sauna really slows aging',
];

/** The homepage's box for someone with a question and no budget: "I want to know …". */
export function AskPrompt() {
  const router = useRouter();
  const [text, setText] = useState('');
  const [missing, setMissing] = useState(false);
  const fieldRef = useRef<HTMLInputElement>(null);
  const { placeholder, stop } = useRotatingExample(EXAMPLES);
  const fieldId = useId();
  const missingId = useId();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const typed = text.trim();
    if (!typed) {
      setMissing(true);
      fieldRef.current?.focus();
      return;
    }
    router.push(`/pools/ask?${ASK_TEXT_PARAM}=${encodeURIComponent(typed)}`);
  };

  return (
    <>
      <form
        onSubmit={submit}
        className={cn(PROMPT_BOX, 'flex flex-wrap items-center gap-x-2 gap-y-2 p-2')}
      >
        <div className="flex min-w-0 flex-[1_1_260px] flex-wrap items-baseline gap-x-2 px-2 pt-1.5 tablet:!pt-0">
          <label
            htmlFor={fieldId}
            className="whitespace-nowrap text-base font-medium text-gray-900 tablet:!text-[17px]"
          >
            I want to know
          </label>
          <input
            ref={fieldRef}
            id={fieldId}
            type="text"
            value={text}
            onFocus={stop}
            onChange={(event) => {
              setText(event.target.value);
              setMissing(false);
            }}
            placeholder={placeholder}
            maxLength={300}
            autoComplete="off"
            enterKeyHint="go"
            aria-invalid={missing || undefined}
            aria-describedby={missing ? missingId : undefined}
            className="h-7 min-w-0 flex-[1_1_160px] text-ellipsis border-0 bg-transparent p-0 text-base text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0 tablet:!text-[17px]"
          />
        </div>
        <Button
          type="submit"
          className="ml-auto h-10 shrink-0 gap-2 rounded-xl px-4 text-[14.5px] font-semibold"
        >
          Ask it
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      </form>
      {missing ? (
        <p
          id={missingId}
          role="alert"
          className="mt-2 flex items-center gap-1.5 pl-1 text-sm font-medium text-red-600"
        >
          <CircleAlert className="h-4 w-4 shrink-0" aria-hidden />
          Say what you want to know first.
        </p>
      ) : (
        <p className="mt-2.5 pl-1 text-[15px] leading-[22px] text-gray-600">
          Asking is free. If 10 people back your question, a pool can help pay for the study.
        </p>
      )}
    </>
  );
}
