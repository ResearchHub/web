'use client';

import { useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CircleAlert } from 'lucide-react';
import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { RfpChip } from '@/components/AIMode/start/StartContextChips';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import type { SelectedGrantDetails } from '@/types/grant';
import { useHomeAnalytics } from './homeAnalytics';
import { HomeAddMenu } from './HomeAddMenu';
import { HOME_SIDES } from './homeCopy';
import { useDraftItSubmit } from './useDraftItSubmit';
import { useRotatingExample } from './useRotatingExample';

const BOX =
  'rounded-2xl border border-gray-300 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-12px_rgba(37,99,235,0.18)] transition-shadow focus-within:border-primary-300 focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.10),0_10px_28px_-12px_rgba(37,99,235,0.22)]';

/**
 * From tablet up the + , the sentence and the button share one line, with a
 * picked RFP under the sentence. On a phone the sentence takes the full width
 * and the +, the RFP and the button go on the line under it.
 */
const LAYOUT =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-1 p-2 [grid-template-areas:'sentence_sentence_sentence'_'plus_chip_button'] tablet:![grid-template-areas:'plus_sentence_button'_'._chip_chip']";

const FIELD_ID = 'home-prompt';
const ASK_ID = 'home-prompt-ask';

/**
 * The homepage's prompt for one side (`side`): a box that starts the
 * sentence ("I want to fund research on", "I need funding to study"), a line
 * to finish it on, its placeholder typing out one example after another, and
 * the side's button under it, which opens the draft (an RFP or a proposal)
 * with the whole sentence handed over. Get funding adds a + menu before the
 * sentence, for a researcher profile and an RFP. What is typed stays when the
 * side changes. The button with nothing typed asks for words under the box
 * instead.
 */
export function HomePromptBox({ side }: { readonly side: FundingIntent }) {
  const copy = HOME_SIDES[side];
  const [value, setValue] = useState('');
  const [askingForPrompt, setAskingForPrompt] = useState(false);
  const [grant, setGrant] = useState<SelectedGrantDetails | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { sending, submit } = useDraftItSubmit(side);
  const { placeholder, stop } = useRotatingExample(copy.examples);
  const started = useRef(false);
  const analytics = useHomeAnalytics();
  const scientist = side === 'need_funding';

  const onChange = (text: string) => {
    setValue(text);
    if (text.trim()) setAskingForPrompt(false);
    if (!started.current && text.trim()) {
      started.current = true;
      analytics.promptStarted();
    }
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Forms in portaled dialogs (such as Edit Profile) bubble through the
    // React tree. Only the prompt's own submission should start a draft.
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    if (sending) return;
    const typed = value.trim();
    if (!typed) {
      setAskingForPrompt(true);
      analytics.promptEmpty();
      inputRef.current?.focus();
      return;
    }
    const sentence = `${copy.stem} ${typed}`;
    analytics.promptSubmitted(sentence, scientist ? 'scientists' : 'funders');
    submit(sentence, undefined, scientist ? grant : null);
  };

  return (
    <>
      <form onSubmit={onSubmit} className={cn(BOX, LAYOUT)}>
        {/* The stem is the field's label: read out, then what is typed after it. */}
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 self-center px-2 pb-2 pt-1.5 [grid-area:sentence] tablet:!px-2 tablet:!py-0">
          <label
            htmlFor={FIELD_ID}
            className="whitespace-nowrap text-base font-medium leading-[1.45] text-gray-900 tablet:!text-[17px]"
          >
            {copy.stem}
          </label>
          {/* One line: a long answer scrolls inside it. Enter sends. */}
          <input
            ref={inputRef}
            id={FIELD_ID}
            type="text"
            value={value}
            onFocus={stop}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            enterKeyHint="go"
            aria-invalid={askingForPrompt || undefined}
            aria-describedby={askingForPrompt ? ASK_ID : undefined}
            className="h-7 min-w-0 flex-[1_1_160px] tablet:!flex-[1_1_120px] text-ellipsis border-0 bg-transparent p-0 text-base leading-[1.45] text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0 tablet:!text-[17px]"
          />
        </div>
        {scientist && (
          <div className="flex self-center pl-1 [grid-area:plus] tablet:!pl-0.5">
            <HomeAddMenu grant={grant} onSelectGrant={setGrant} />
          </div>
        )}
        {scientist && grant && (
          <div className="flex min-w-0 self-center pl-1 [grid-area:chip] tablet:!px-2 tablet:!pb-1 tablet:!pt-2">
            <RfpChip selectedGrant={grant} onSelectGrant={setGrant} />
          </div>
        )}
        <Button
          type="submit"
          disabled={sending}
          className={cn(
            'h-10 shrink-0 gap-2 self-center justify-self-end rounded-xl px-4 text-[14.5px] font-semibold [grid-area:button]',
            scientist && 'bg-emerald-700 hover:bg-emerald-800 focus-visible:ring-emerald-700'
          )}
        >
          {sending ? 'Opening…' : copy.action}
          {!sending && <ArrowRight className="h-4 w-4" aria-hidden />}
        </Button>
      </form>
      {askingForPrompt && (
        // Read out when it appears, and tied to the box as what is wrong with it.
        <p
          id={ASK_ID}
          role="alert"
          className="mt-2 flex items-center gap-1.5 pl-1 text-sm font-medium text-red-600"
        >
          <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          {copy.empty}
        </p>
      )}
    </>
  );
}
