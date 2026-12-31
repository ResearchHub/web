'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, FlaskConical, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { PageLayout } from '@/app/layouts/PageLayout';
import { Button } from '@/components/ui/Button';
import { announceTopicPoolsChange } from '@/hooks/useTopicPools';
import { TopicPoolService } from '@/services/topicPool.service';
import type { PoolQuestion, QuestionDraft } from '@/types/topicPool';
import { cn } from '@/utils/styles';
import { useAuthenticatedAction } from '@/contexts/AuthModalContext';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import { BackerSeats } from './Backers';
import { draftQuestion } from './draft';
import { formatUsd, plural, questionHref } from './format';
import { DISPLAY } from './look';
import { ASKED_PARAM } from './QuestionPage';

/** What the homepage's box was finished with, and the pool someone came from. */
export const ASK_TEXT_PARAM = 'q';
export const ASK_POOL_PARAM = 'pool';

/** The server refuses shorter questions. */
const MIN_TITLE = 10;

const FIELD =
  'block w-full resize-none rounded-2xl border border-gray-300 bg-white px-4 py-3 text-[17px] leading-6 text-navy placeholder:text-gray-500 focus:border-primary-500 focus:ring-primary-500';

function Bot({ children }: { readonly children: ReactNode }) {
  return (
    <div className="flex animate-fadeIn gap-3">
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-500 text-white"
      >
        <FlaskConical className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1 space-y-3 pt-1.5 text-[17px] leading-[26px] text-navy">
        {children}
      </div>
    </div>
  );
}

const You = ({ children }: { readonly children: ReactNode }) => (
  <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-primary-50 px-4 py-3 text-[17px] leading-6 text-navy">
    {children}
  </p>
);

function Option({
  selected,
  onClick,
  children,
}: {
  readonly selected: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'block w-full rounded-2xl border-2 px-4 py-3 text-left text-[17px] font-medium leading-6 transition-colors',
        selected ? 'border-primary-500 bg-primary-50' : 'border-gray-300 hover:border-gray-400'
      )}
    >
      {children}
    </button>
  );
}

/** Someone asked it already: backing theirs gets more money than a second question would. */
function AlreadyAsked({ question }: { readonly question: PoolQuestion }) {
  return (
    <Link
      href={questionHref(question)}
      className="group flex items-center gap-4 rounded-2xl border border-gray-300 p-3 hover:border-primary-500"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={question.imageUrl} alt="" className="h-16 w-20 shrink-0 rounded-xl object-cover" />
      <span className="min-w-0 flex-1 leading-[22px]">
        <b className="block text-[16px] font-semibold">{question.title}</b>
        <span className="text-[15px] text-gray-600">
          {plural(question.backers.count, 'backer')}
        </span>
      </span>
      <ArrowRight
        className="h-5 w-5 shrink-0 text-primary-600 transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}

function Preview({
  title,
  detail,
  pool,
  ready,
  opening,
  onOpen,
}: {
  readonly title: string | null;
  readonly detail: string;
  readonly pool: QuestionDraft['pools'][number] | undefined;
  readonly ready: boolean;
  readonly opening: boolean;
  readonly onOpen: () => void;
}) {
  return (
    <section
      aria-label="Your page so far"
      className="rounded-3xl border border-gray-300 bg-white p-6 tablet:!p-8"
    >
      <p className="text-[15px] font-medium text-gray-600">Your page so far</p>
      <h2
        className={cn(
          DISPLAY,
          'mt-3 text-balance text-[32px] leading-[1.06]',
          title ? 'text-navy' : 'text-gray-500'
        )}
      >
        {title ?? 'Your question goes here'}
      </h2>
      {detail && <p className="mt-4 text-[17px] leading-7 text-gray-800">{detail}</p>}
      <div className="mt-6 rounded-2xl bg-primary-500 p-5 text-white">
        <p className="text-[16px] font-semibold">
          {pool ? `${pool.name} pool, ${formatUsd(pool.roundUsd)} right now` : 'Its pool'}
        </p>
        <BackerSeats people={[]} count={0} needed={10} onDark className="mt-4" />
        <p className="mt-3 text-[16px] font-medium">0 of 10 backers</p>
      </div>
      <Button
        size="lg"
        disabled={!ready || opening}
        onClick={onOpen}
        className="mt-4 h-14 w-full rounded-2xl text-[18px] font-semibold"
      >
        {opening ? 'Opening…' : 'Open my question'}
      </Button>
      <p className="mt-3 text-[15px] leading-[22px] text-gray-600">
        Free. You don’t need a budget or a study plan. Scientists bring those.
      </p>
    </section>
  );
}

/**
 * `/pools/ask`: a sentence becomes a question a study could answer. It points to
 * anyone who asked already, asks why and for a pool, and the page fills in
 * beside the chat.
 */
export function AskPage() {
  const params = useSearchParams();
  const router = useRouter();
  const [typed, setTyped] = useState('');
  const [asked, setAsked] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuestionDraft | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [ownWording, setOwnWording] = useState(false);
  const [detail, setDetail] = useState('');
  const [saidWhy, setSaidWhy] = useState(false);
  const [poolSlug, setPoolSlug] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const { executeAuthenticatedAction } = useAuthenticatedAction();
  const started = useRef(false);
  const fromPool = params.get(ASK_POOL_PARAM);

  const start = useCallback(
    async (text: string) => {
      setAsked(text);
      try {
        const next = await draftQuestion(text);
        setDraft(next);
        const known = next.pools.some(({ slug }) => slug === fromPool);
        setPoolSlug(known ? fromPool : next.suggestedPoolSlug);
      } catch {
        setAsked(null);
        setTyped(text);
        toast.error('We couldn’t read that. Please try again.');
      }
    },
    [fromPool]
  );

  const handedOver = params.get(ASK_TEXT_PARAM)?.trim();
  useEffect(() => {
    if (!handedOver || started.current) return;
    started.current = true;
    start(handedOver);
  }, [handedOver, start]);

  const pool = draft?.pools.find(({ slug }) => slug === poolSlug);
  const cleanTitle = title?.trim() || null;
  const longEnough = (cleanTitle?.length ?? 0) >= MIN_TITLE;

  const open = async () => {
    if (!cleanTitle || !poolSlug) return;
    setOpening(true);
    try {
      const question = await TopicPoolService.createQuestion({
        title: cleanTitle,
        detail: detail.trim(),
        poolSlug,
      });
      announceTopicPoolsChange();
      router.push(`${questionHref(question)}?${ASKED_PARAM}=1`);
    } catch (error) {
      setOpening(false);
      toast.error(
        extractApiErrorMessage(error, 'We couldn’t open your question. Please try again.')
      );
    }
  };

  const submitTyped = (event: FormEvent) => {
    event.preventDefault();
    if (typed.trim()) start(typed.trim());
  };

  return (
    <PageLayout>
      <h1 className="sr-only">Submit a question</h1>
      <div className="grid items-start gap-10 py-4 lg:!grid-cols-2 lg:!gap-14 lg:!py-8">
        <div className="space-y-7">
          {asked === null ? (
            <Bot>
              <p>What do you want to know?</p>
              <form onSubmit={submitTyped} className="space-y-3">
                <textarea
                  // eslint-disable-next-line jsx-a11y/no-autofocus -- the page's only field
                  autoFocus
                  rows={2}
                  aria-label="What do you want to know?"
                  maxLength={200}
                  value={typed}
                  onChange={(event) => setTyped(event.target.value)}
                  placeholder="does sauna actually make you live longer"
                  className={FIELD}
                />
                <Button type="submit" size="lg" disabled={!typed.trim()} className="rounded-full">
                  Ask it
                </Button>
              </form>
            </Bot>
          ) : (
            <You>{asked}</You>
          )}

          {asked !== null && !draft && (
            <Bot>
              <p role="status" className="flex items-center gap-2 text-gray-600">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Looking for anyone who asked this already
              </p>
            </Bot>
          )}

          {draft && draft.similar.length > 0 && (
            <Bot>
              <p>
                Someone asked something close. If it’s what you mean, backing it gets it more money
                than asking again.
              </p>
              {draft.similar.map((question) => (
                <AlreadyAsked key={question.id} question={question} />
              ))}
            </Bot>
          )}

          {draft && (
            <Bot>
              <p>A study needs one clear question. Is this it?</p>
              <div className="space-y-2">
                {draft.wordings.map((wording) => (
                  <Option
                    key={wording}
                    selected={!ownWording && title === wording}
                    onClick={() => {
                      setOwnWording(false);
                      setTitle(wording);
                    }}
                  >
                    {wording}
                  </Option>
                ))}
                {ownWording ? (
                  <textarea
                    // eslint-disable-next-line jsx-a11y/no-autofocus -- opened by the button it replaces
                    autoFocus
                    rows={2}
                    maxLength={200}
                    aria-label="Your wording"
                    value={title ?? ''}
                    onChange={(event) => setTitle(event.target.value)}
                    className={FIELD}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setOwnWording(true);
                      setTitle(title ?? draft.wordings[0] ?? '');
                    }}
                    className="min-h-11 text-[16px] font-semibold text-primary-700 hover:underline"
                  >
                    Write it myself
                  </button>
                )}
              </div>
            </Bot>
          )}

          {draft && cleanTitle && (
            <Bot>
              <p>Why do you want to know? A line or two, in your own words.</p>
              <textarea
                rows={3}
                maxLength={2000}
                aria-label="Why you want to know"
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                placeholder="My dad swears by it"
                className={FIELD}
              />
              {!saidWhy && (
                <Button size="lg" onClick={() => setSaidWhy(true)} className="rounded-full">
                  {detail.trim() ? 'Next' : 'Skip'}
                </Button>
              )}
            </Bot>
          )}

          {draft && cleanTitle && saidWhy && pool && (
            <Bot>
              <p>
                <b className="font-semibold">{pool.name}</b> shares {formatUsd(pool.roundUsd)} this
                round. Get 10 backers, pass a quick review, and the pool adds money to yours.
              </p>
              <div className="space-y-2">
                {draft.pools.map((option) => (
                  <Option
                    key={option.slug}
                    selected={option.slug === poolSlug}
                    onClick={() => setPoolSlug(option.slug)}
                  >
                    {option.name}
                    <span className="block text-[15px] font-normal text-gray-600">
                      {option.tagline}
                    </span>
                  </Option>
                ))}
              </div>
              <p>Your page is ready.</p>
            </Bot>
          )}
        </div>
        <div className="lg:!sticky lg:!top-6">
          <Preview
            title={cleanTitle}
            detail={detail}
            pool={pool}
            ready={longEnough && saidWhy && Boolean(poolSlug)}
            opening={opening}
            onOpen={() => executeAuthenticatedAction(open)}
          />
        </div>
      </div>
    </PageLayout>
  );
}
