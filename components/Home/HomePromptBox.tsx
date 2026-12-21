'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { ArrowRight, CircleAlert } from 'lucide-react';
import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { RfpChip } from '@/components/AIMode/start/StartContextChips';
import { Button } from '@/components/ui/Button';
import { MAX_CHAT_MESSAGE_LENGTH } from '@/types/agentChat';
import { cn } from '@/utils/styles';
import { useHomeAnalytics } from './homeAnalytics';
import { HomeAddMenu } from './HomeAddMenu';
import { HOME_SIDES } from './homeCopy';
import { useDraftItSubmit } from './useDraftItSubmit';
import type { PromptDraft } from './usePromptDraft';
import { useRotatingExample } from './useRotatingExample';

const BOX =
  'rounded-2xl border border-gray-300 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-12px_rgba(37,99,235,0.18)] transition-shadow focus-within:border-primary-300 focus-within:shadow-[0_0_0_4px_rgba(37,99,235,0.10),0_10px_28px_-12px_rgba(37,99,235,0.22)]';

/** The focus ring in Get funding's green, for a stacked box. */
const GREEN_RING =
  'focus-within:border-emerald-300 focus-within:shadow-[0_0_0_4px_rgba(5,150,105,0.10),0_10px_28px_-12px_rgba(5,150,105,0.22)]';

/** The sentence takes the full width; the +, a picked RFP and the button go on the line under it. */
const GRID =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-1 p-2 [grid-template-areas:'sentence_sentence_sentence'_'plus_chip_button']";

/** From tablet up the + , the sentence and the button share one line, with a picked RFP under the sentence. */
const ONE_LINE = "tablet:![grid-template-areas:'plus_sentence_button'_'._chip_chip']";

const FIELD =
  'min-w-0 border-0 bg-transparent p-0 text-base text-gray-900 outline-none placeholder:text-gray-400 focus:ring-0';

interface HomePromptBoxProps {
  /** Which side of the money it drafts for. */
  readonly side: FundingIntent;
  readonly draft: PromptDraft;
  /**
   * For a narrow panel: laid out at every width as on a phone, with the
   * sentence's start on a line of its own, room under it for a longer answer,
   * and the focus ring in the side's colour.
   */
  readonly stacked?: boolean;
  /** Puts the cursor in the box as it appears, after any words already there. */
  readonly autoFocus?: boolean;
}

/**
 * The prompt for one side (`side`), on the homepage and under the top bar's
 * +: a box that starts the sentence ("I want to fund research on", "I need
 * funding to study"), a line to finish it on, its placeholder typing out one
 * example after another, and the side's button, which opens the draft (an RFP
 * or a proposal) with the whole sentence handed over. Get funding adds a +
 * menu, for a researcher profile and an RFP. What is typed stays when the
 * side changes. The button with nothing typed asks for words under the box
 * instead.
 */
export function HomePromptBox({
  side,
  draft,
  stacked = false,
  autoFocus = false,
}: HomePromptBoxProps) {
  const copy = HOME_SIDES[side];
  const { text, setText, grant, setGrant } = draft;
  const [askingForPrompt, setAskingForPrompt] = useState(false);
  const fieldRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const { sending, submit } = useDraftItSubmit(side);
  const { placeholder, stop } = useRotatingExample(copy.examples);
  const started = useRef(false);
  const analytics = useHomeAnalytics();
  const fieldId = useId();
  const askId = useId();
  const scientist = side === 'need_funding';

  useEffect(() => {
    const field = fieldRef.current;
    if (!autoFocus || !field) return;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, [autoFocus]);

  const onChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = event.target.value;
    setText(next);
    if (!next.trim()) return;
    setAskingForPrompt(false);
    if (started.current || text.trim()) return;
    started.current = true;
    analytics.promptStarted();
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Forms in portaled dialogs (such as Edit Profile) bubble through the
    // React tree. Only the prompt's own submission should start a draft.
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    if (sending) return;
    const typed = text.trim();
    if (!typed) {
      setAskingForPrompt(true);
      analytics.promptEmpty();
      fieldRef.current?.focus();
      return;
    }
    const sentence = `${copy.stem} ${typed}`;
    analytics.promptSubmitted(sentence, scientist ? 'scientists' : 'funders');
    submit(sentence, undefined, scientist ? grant : null);
  };

  const field = {
    ref: (node: HTMLInputElement | HTMLTextAreaElement | null) => {
      fieldRef.current = node;
    },
    id: fieldId,
    value: text,
    onFocus: stop,
    onChange,
    placeholder,
    // The whole sentence goes out as one chat message.
    maxLength: MAX_CHAT_MESSAGE_LENGTH - copy.stem.length - 1,
    autoComplete: 'off',
    enterKeyHint: 'go',
    'aria-invalid': askingForPrompt || undefined,
    'aria-describedby': askingForPrompt ? askId : undefined,
  } as const;

  return (
    <>
      <form
        onSubmit={onSubmit}
        className={cn(BOX, GRID, stacked ? scientist && GREEN_RING : ONE_LINE)}
      >
        {/* The stem is the field's label: read out, then what is typed after it. */}
        <div
          className={cn(
            'min-w-0 self-center pt-1.5 [grid-area:sentence]',
            stacked
              ? 'px-2.5 pb-2.5'
              : 'flex flex-wrap items-baseline gap-x-2 px-2 pb-2 tablet:!px-2 tablet:!py-0'
          )}
        >
          <label
            htmlFor={fieldId}
            className={cn(
              'text-base font-medium text-gray-900',
              stacked ? 'block leading-6' : 'whitespace-nowrap leading-[1.45] tablet:!text-[17px]'
            )}
          >
            {copy.stem}
          </label>
          {stacked ? (
            // Two lines, growing to six, then it scrolls. Enter sends, as in the chat it opens.
            <textarea
              {...field}
              rows={2}
              onKeyDown={sendOnEnter}
              className={cn(
                FIELD,
                'block max-h-36 min-h-12 w-full resize-none leading-6 [field-sizing:content]'
              )}
            />
          ) : (
            // One line: a long answer scrolls inside it. Enter sends.
            <input
              {...field}
              type="text"
              className={cn(
                FIELD,
                'h-7 flex-[1_1_160px] text-ellipsis leading-[1.45] tablet:!flex-[1_1_120px] tablet:!text-[17px]'
              )}
            />
          )}
        </div>
        {scientist && (
          <div
            className={cn('flex self-center pl-1 [grid-area:plus]', !stacked && 'tablet:!pl-0.5')}
          >
            <HomeAddMenu grant={grant} onSelectGrant={setGrant} />
          </div>
        )}
        {scientist && grant && (
          <div
            className={cn(
              'flex min-w-0 self-center pl-1 [grid-area:chip]',
              !stacked && 'tablet:!px-2 tablet:!pb-1 tablet:!pt-2'
            )}
          >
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
          id={askId}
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

/** Enter sends, Shift+Enter starts a line; an Enter that confirms composed text (Japanese, Chinese) does neither. */
function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}
