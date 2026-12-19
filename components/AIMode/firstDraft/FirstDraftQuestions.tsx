'use client';

import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import { Check, Globe, Lock, Users, X, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SearchableUserSelect } from '@/components/ui/form/SearchableUserSelect';
import { GRANT_APPLICATION_VISIBILITY_OPTIONS } from '@/components/Notebook/PublishingForm/components/GrantApplicationVisibilitySection';
import type { SelectOption } from '@/components/Notebook/PublishingForm/schema';
import { cn } from '@/utils/styles';
import { FIRST_DRAFT_AMOUNTS, FIRST_DRAFT_GOALS, FIRST_DRAFT_QUESTION_COPY } from '../copy';
import { formatAmount } from '../document/masthead/mastheadWidgets';
import { APPLICATION_ICONS } from '../document/VisibilityChoices';
import { EDITING_FIELD_CLASS, EDITING_INPUT_CLASS } from '../document/masthead/MastheadLine';
import { getContactId, renderPerson } from '../document/masthead/PeopleWidget';
import {
  type ApplicationVisibility,
  type FirstDraftKind,
  type FirstDraftQuestion,
  type FirstDraftQuestions,
} from './useFirstDraftQuestions';

/** Whole dollars, with room for any amount a fund would name. */
const MAX_AMOUNT_DIGITS = 12;
/** The schema's limit on an organization's name. */
const MAX_ORGANIZATION_LENGTH = 200;

/** The two plain ways first, then the one that leaves it to each applicant. */
const VISIBILITY_CHOICES: readonly ApplicationVisibility[] = ['PUBLIC', 'PRIVATE', 'OPTIONAL'];
const VISIBILITY_CHOICE_LABELS: Record<ApplicationVisibility, string> = Object.fromEntries(
  GRANT_APPLICATION_VISIBILITY_OPTIONS.map((option) => [option.value, option.label])
) as Record<ApplicationVisibility, string>;

/** What the questions are for, as their region is named and their thanks say. */
const DRAFT_NOUN: Record<FirstDraftKind, string> = { rfp: 'RFP', proposal: 'proposal' };

interface FirstDraftQuestionListProps {
  readonly questions: FirstDraftQuestions;
  /** The assistant is still on the draft. */
  readonly writing: boolean;
  /** The server has the turn, so leaving the page would not lose it. */
  readonly canLeave: boolean;
  /** The smaller type of the card in the chat. */
  readonly compact?: boolean;
}

/**
 * All the questions at once, the one being asked open and the answered ones
 * a click from being changed: the document's place while it has nothing to
 * show, and a card in the chat where the chat has the screen to itself.
 */
export function FirstDraftQuestionList({
  questions,
  writing,
  canLeave,
  compact = false,
}: FirstDraftQuestionListProps) {
  const { kind, list, current, labelOf, reopen } = questions;
  return (
    <section aria-label={`Questions for your ${DRAFT_NOUN[kind]}`}>
      <h2
        className={cn(
          'text-balance font-serif tracking-tight text-gray-900',
          compact ? 'text-[21px] leading-[26px]' : 'text-[32px] leading-[38px]'
        )}
      >
        {writing ? 'While I draft, a few things only you know' : 'A few things only you know'}
      </h2>
      <p className={cn('text-sm text-gray-600', compact ? 'mt-1.5' : 'mt-2.5')}>
        {!compact && 'You can change these later. '}Nothing is public until you publish.
      </p>
      <ol className={compact ? 'mt-3.5' : 'mt-6'}>
        {list.map((question, index) => {
          const open = question === current;
          const label = open ? null : labelOf(question);
          const copy = FIRST_DRAFT_QUESTION_COPY[question];
          return (
            <li
              key={question}
              className={cn('border-t border-gray-200', compact ? 'py-3' : 'py-[15px]')}
            >
              <div
                className={cn(
                  'flex items-center gap-3 leading-[22px]',
                  compact ? 'text-[15px]' : 'text-base'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold',
                    label != null && 'bg-green-600 text-white',
                    open && 'bg-gray-900 text-white',
                    label == null && !open && 'bg-gray-100 text-gray-500'
                  )}
                >
                  {label != null ? <Check className="h-3 w-3" strokeWidth={3} /> : index + 1}
                </span>
                <span
                  className={cn(
                    'min-w-0 flex-1',
                    open ? 'font-semibold text-gray-900' : 'text-gray-500'
                  )}
                >
                  {label != null ? copy.short : copy.ask}
                </span>
                {label != null && (
                  <button
                    type="button"
                    onClick={() => reopen(question)}
                    aria-label={`${copy.short}: ${label}. Change`}
                    className="-my-2 max-w-[60%] truncate rounded-md px-1 py-2 text-[15px] font-semibold text-gray-900 transition-colors hover:text-primary-700"
                  >
                    {label}
                  </button>
                )}
              </div>
              {open && (
                <div className={cn('mt-3', !compact && 'pl-9')}>
                  <AnswerChoices question={question} questions={questions} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {current == null && (
        <p className="border-t border-gray-200 py-[15px] text-[15px] leading-relaxed text-gray-600">
          Thanks. These go on your {DRAFT_NOUN[kind]}.
          {writing &&
            canLeave &&
            ' You can leave this page and find the draft later in the menu, under Drafts.'}
        </p>
      )}
    </section>
  );
}

/**
 * What is still unanswered once the draft is being written, one question at
 * a time, under the page rather than over it. Can be put off: the document's
 * header and the publish dialog ask for the same details.
 */
export function FirstDraftQuestionDock({ questions }: { readonly questions: FirstDraftQuestions }) {
  const { kind, list, current, remaining, answerLater } = questions;
  if (current == null) return null;
  return (
    <section
      aria-label={`Questions for your ${DRAFT_NOUN[kind]}`}
      className="mx-4 mb-4 shrink-0 rounded-2xl border border-gray-200 bg-white px-4 pb-4 pt-3 shadow-[0_18px_40px_-16px_rgba(11,21,48,0.35)] animate-in fade-in slide-in-from-bottom-2 duration-300 tablet:!mx-8 tablet:!px-5"
    >
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-base font-semibold leading-[22px] text-gray-900">
          {FIRST_DRAFT_QUESTION_COPY[current].ask}
        </p>
        {remaining > 0 && (
          <span className="shrink-0 text-sm text-gray-500">
            {remaining} of {list.length} left
          </span>
        )}
        <button
          type="button"
          onClick={answerLater}
          aria-label="Answer later"
          title="Answer later"
          className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-2">
        <AnswerChoices question={current} questions={questions} opensUpward />
      </div>
    </section>
  );
}

interface AnswerProps {
  readonly questions: FirstDraftQuestions;
}

/** The answers to pick from, or the field one of them opened. */
function AnswerChoices({
  question,
  questions,
  opensUpward = false,
}: AnswerProps & { readonly question: FirstDraftQuestion; readonly opensUpward?: boolean }) {
  const { typed, type, answer, me, started } = questions;
  const groupRef = useRef<HTMLDivElement>(null);
  const typing = typed?.question === question;

  // Answering took away the button that had the focus, or the field did on
  // Back: keep the keyboard's place by moving it here, but never from
  // somewhere else on the page, nor before anything was answered.
  useEffect(() => {
    if (started && !typing && document.activeElement === document.body) {
      groupRef.current?.focus({ preventScroll: true });
    }
  }, [started, question, typing]);

  if (typing) {
    switch (question) {
      case 'amount':
      case 'goal':
        return <AmountField question={question} questions={questions} />;
      case 'from':
        return <OrganizationField questions={questions} />;
      case 'contact':
        return <ContactField questions={questions} opensUpward={opensUpward} />;
      case 'coauthors':
        return <CoauthorsField questions={questions} opensUpward={opensUpward} />;
    }
  }

  const openField = () => type({ question, text: '' });
  return (
    <div
      ref={groupRef}
      role="group"
      tabIndex={-1}
      aria-label={FIRST_DRAFT_QUESTION_COPY[question].ask}
      className="flex flex-wrap gap-2 outline-none"
    >
      {question === 'amount' && (
        <>
          {FIRST_DRAFT_AMOUNTS.map((amount) => (
            <Choice key={amount} onClick={() => answer({ amount: String(amount) })}>
              {formatAmount(String(amount))}
            </Choice>
          ))}
          <Choice onClick={openField}>Other</Choice>
          <Choice onClick={() => answer({ amount: '' })}>Not sure yet</Choice>
        </>
      )}
      {question === 'from' && (
        <>
          <Choice onClick={() => answer({ from: '' })}>Just me</Choice>
          <Choice onClick={openField}>An organization</Choice>
        </>
      )}
      {question === 'contact' && (
        <>
          {me && <Choice onClick={() => answer({ contact: me })}>Me</Choice>}
          <Choice onClick={openField}>Someone else</Choice>
        </>
      )}
      {question === 'visibility' && (
        <>
          {VISIBILITY_CHOICES.map((visibility) => (
            <Choice
              key={visibility}
              icon={APPLICATION_ICONS[visibility]}
              onClick={() => answer({ visibility })}
            >
              {VISIBILITY_CHOICE_LABELS[visibility]}
            </Choice>
          ))}
          <p className="w-full text-sm leading-relaxed text-gray-500">
            Anyone can read and co-fund a public proposal. Only you and peer reviewers see a private
            one.
          </p>
        </>
      )}
      {question === 'goal' && (
        <>
          {FIRST_DRAFT_GOALS.map((goal) => (
            <Choice key={goal} onClick={() => answer({ goal: String(goal) })}>
              {formatAmount(String(goal))}
            </Choice>
          ))}
          <Choice onClick={openField}>Other</Choice>
          <Choice onClick={() => answer({ goal: '' })}>Not sure yet</Choice>
        </>
      )}
      {question === 'coauthors' && (
        <>
          <Choice onClick={() => answer({ coauthors: [] })}>Just me</Choice>
          <Choice onClick={openField}>Add co-authors</Choice>
        </>
      )}
      {question === 'access' && (
        <>
          <Choice icon={Globe} onClick={() => answer({ isPublic: true })}>
            Public
          </Choice>
          <Choice icon={Lock} onClick={() => answer({ isPublic: false })}>
            Private
          </Choice>
          <p className="w-full text-sm leading-relaxed text-gray-500">
            Anyone can read and co-fund a public proposal. Only the RFP’s funder and peer reviewers
            see a private one.
          </p>
        </>
      )}
    </div>
  );
}

function Choice({
  icon: Icon,
  onClick,
  children,
}: {
  /** Drawn before the label, in its colour. */
  readonly icon?: LucideIcon;
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outlined"
      onClick={onClick}
      className="h-11 gap-2 rounded-[10px] px-4 text-[15px] text-gray-900 hover:border-gray-400"
    >
      {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
      {children}
    </Button>
  );
}

/** An RFP's amount or a proposal's funding goal, in whole dollars. */
function AmountField({
  question,
  questions,
}: AnswerProps & { readonly question: 'amount' | 'goal' }) {
  const { typed, type, answer } = questions;
  const digits = typed?.text ?? '';
  return (
    <TypedField onSave={() => answer({ [question]: digits })} canSave={digits !== ''} onBack={type}>
      <span className="font-medium text-gray-900">$</span>
      <input
        autoFocus
        type="text"
        inputMode="numeric"
        aria-label="Amount in US dollars"
        placeholder="0"
        value={digits && Number(digits).toLocaleString('en-US')}
        onChange={(event) =>
          type({
            question,
            text: event.target.value
              .replaceAll(/\D/g, '')
              .replace(/^0+/, '')
              .slice(0, MAX_AMOUNT_DIGITS),
          })
        }
        className={cn(EDITING_INPUT_CLASS, 'font-medium')}
      />
      <span className="shrink-0 text-xs text-gray-600">USD</span>
    </TypedField>
  );
}

function OrganizationField({ questions }: AnswerProps) {
  const { typed, type, answer } = questions;
  const name = typed?.text ?? '';
  return (
    <TypedField
      onSave={() => answer({ from: name.trim() })}
      canSave={name.trim() !== ''}
      onBack={type}
    >
      <input
        autoFocus
        type="text"
        aria-label="Organization"
        placeholder="University, company, foundation…"
        maxLength={MAX_ORGANIZATION_LENGTH}
        value={name}
        onChange={(event) => type({ question: 'from', text: event.target.value })}
        className={EDITING_INPUT_CLASS}
      />
    </TypedField>
  );
}

/** One line to type in, with Save; Back (or Escape) returns to the choices. */
function TypedField({
  onSave,
  canSave,
  onBack,
  children,
}: {
  readonly onSave: () => void;
  readonly canSave: boolean;
  readonly onBack: (typed: null) => void;
  readonly children: ReactNode;
}) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (canSave) onSave();
  };
  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onBack(null);
      }}
      className="flex flex-wrap gap-2"
    >
      <div className={cn(EDITING_FIELD_CLASS, 'h-11 min-w-[180px] max-w-[320px] flex-1 px-3')}>
        {children}
      </div>
      <Button type="submit" variant="dark" disabled={!canSave} className="h-11 rounded-[10px]">
        Save
      </Button>
      <BackButton onClick={() => onBack(null)} />
    </form>
  );
}

/** Picking someone answers at once; the document's header takes more than one. */
function ContactField({ questions, opensUpward }: AnswerProps & { readonly opensUpward: boolean }) {
  const { type, answer } = questions;
  const labelId = useId();
  return (
    <div className="flex flex-wrap items-start gap-2">
      <div role="group" aria-labelledby={labelId} className="min-w-[200px] max-w-[360px] flex-1">
        <span id={labelId} className="sr-only">
          Search for a ResearchHub user
        </span>
        <SearchableUserSelect
          value={[]}
          onChange={([person]) => {
            if (person) answer({ contact: { value: person.value, label: person.label } });
          }}
          getOptionValue={getContactId}
          autoFocus
          placeholder="Search ResearchHub by name…"
          leading={<Users className="ml-1 h-4 w-4 shrink-0 text-gray-600" aria-hidden="true" />}
          className="min-h-11 items-center rounded-lg border-primary-600 ring-[3px] ring-primary-600/15 focus-within:border-primary-600 focus-within:ring-[3px] focus-within:ring-primary-600/15"
          renderOption={renderPerson}
          optionsClassName={cn(
            'rounded-[10px] border border-gray-200 p-1.5 shadow-xl ring-0',
            opensUpward ? 'bottom-full mb-1.5 mt-0' : 'mt-1.5'
          )}
        />
      </div>
      <BackButton onClick={() => type(null)} />
    </div>
  );
}

/**
 * Co-authors, as many as there are, then Save. The person asking is an
 * author already, so picking them adds nothing.
 */
function CoauthorsField({
  questions,
  opensUpward,
}: AnswerProps & { readonly opensUpward: boolean }) {
  const { typed, type, answer } = questions;
  const labelId = useId();
  const people = typed?.question === 'coauthors' ? (typed.people ?? []) : [];
  const pick = (next: readonly SelectOption[]) =>
    type({ question: 'coauthors', text: '', people: next });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (people.length > 0) answer({ coauthors: people });
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') type(null);
      }}
      className="flex flex-wrap items-start gap-2"
    >
      <div role="group" aria-labelledby={labelId} className="min-w-[200px] max-w-[360px] flex-1">
        <span id={labelId} className="sr-only">
          Search for co-authors on ResearchHub
        </span>
        <SearchableUserSelect
          value={people.map((person) => ({ value: person.value, label: person.label }))}
          onChange={(next) => pick(next.map(({ value, label }) => ({ value, label })))}
          autoFocus
          placeholder="Search ResearchHub by name…"
          placeholderWhenFilled="Add another…"
          leading={<Users className="ml-1 h-4 w-4 shrink-0 text-gray-600" aria-hidden="true" />}
          className="min-h-11 items-center rounded-lg border-primary-600 ring-[3px] ring-primary-600/15 focus-within:border-primary-600 focus-within:ring-[3px] focus-within:ring-primary-600/15"
          renderOption={renderPerson}
          optionsClassName={cn(
            'rounded-[10px] border border-gray-200 p-1.5 shadow-xl ring-0',
            opensUpward ? 'bottom-full mb-1.5 mt-0' : 'mt-1.5'
          )}
        />
      </div>
      <Button
        type="submit"
        variant="dark"
        disabled={people.length === 0}
        className="h-11 rounded-[10px]"
      >
        Save
      </Button>
      <BackButton onClick={() => type(null)} />
    </form>
  );
}

function BackButton({ onClick }: { readonly onClick: () => void }) {
  return (
    <Button type="button" variant="ghost" onClick={onClick} className="h-11 rounded-[10px] px-3">
      Back
    </Button>
  );
}
