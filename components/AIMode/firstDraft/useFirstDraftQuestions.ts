'use client';

import { useCallback, useMemo, useState } from 'react';
import { GRANT_APPLICATION_VISIBILITY_OPTIONS } from '@/components/Notebook/PublishingForm/components/GrantApplicationVisibilitySection';
import type { PublishingFormData, SelectOption } from '@/components/Notebook/PublishingForm/schema';
import { useUser } from '@/contexts/UserContext';
import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import type { SelectedGrantDetails } from '@/types/grant';
import { formatAmount, joinNames } from '../document/masthead/mastheadWidgets';

/** The kinds of draft whose first version asks for its Details while it is written. */
export type FirstDraftKind = 'rfp' | 'proposal';

/**
 * Every Details question a first draft may ask: what the assistant leaves
 * empty, or may fill in only from the person's word.
 */
export type FirstDraftQuestion =
  // An RFP's
  | 'amount'
  | 'from'
  | 'contact'
  | 'visibility'
  // A proposal's
  | 'goal'
  | 'coauthors'
  | 'access';

const RFP_QUESTIONS: readonly FirstDraftQuestion[] = ['amount', 'from', 'contact', 'visibility'];

/**
 * The questions a draft of this kind asks, in order. A proposal answering an
 * award has no funding goal, and is asked whether it is public only when its
 * RFP leaves that to the applicant: without an RFP it can only be public.
 */
export function firstDraftQuestionsFor(
  kind: FirstDraftKind,
  grant: SelectedGrantDetails | null
): readonly FirstDraftQuestion[] {
  if (kind === 'rfp') return RFP_QUESTIONS;
  return [
    ...(isAwardMechanism(grant?.fundingMechanism) ? [] : (['goal'] as const)),
    'coauthors',
    ...(grant?.applicationVisibility === 'OPTIONAL' ? (['access'] as const) : []),
  ];
}

export type ApplicationVisibility = NonNullable<PublishingFormData['applicationVisibility']>;

/** What they said; a question they have not answered is left out. */
export interface FirstDraftAnswers {
  /** An RFP's amount: whole US dollars, as digits; empty for "Not sure yet". */
  readonly amount?: string;
  /** An organization's name; empty for "Just me", as an RFP without one is its opener's. */
  readonly from?: string;
  readonly contact?: SelectOption;
  readonly visibility?: ApplicationVisibility;
  /** A proposal's funding goal, as `amount` is an RFP's. */
  readonly goal?: string;
  /** Authors besides the person; empty for "Just me". */
  readonly coauthors?: readonly SelectOption[];
  /** Whether the proposal is public. */
  readonly isPublic?: boolean;
}

/** The draft's own details, as its header has them, however they got there. */
export interface FirstDraftDetails {
  readonly noteId: number;
  readonly amount: string | null;
  readonly organization: string | null;
  /** Authors besides the person, by name; null while there are none. */
  readonly coauthors: string | null;
}

/** An answer being typed or picked, kept here as the place that asks can change under it. */
interface TypedAnswer {
  readonly question: FirstDraftQuestion;
  readonly text: string;
  /** People picked so far, for a question that takes several. */
  readonly people?: readonly SelectOption[];
}

interface QuestionsState {
  readonly noteId: number | null;
  /** The questions have been on screen for this draft. */
  readonly asked: boolean;
  readonly putOff: boolean;
  readonly answers: FirstDraftAnswers;
  /** The answers the draft's details do not have yet. */
  readonly unsaved: FirstDraftAnswers | null;
  /** An answered question opened again to change it. */
  readonly reopened: FirstDraftQuestion | null;
  readonly typed: TypedAnswer | null;
}

const freshState = (noteId: number | null): QuestionsState => ({
  noteId,
  asked: false,
  putOff: false,
  answers: {},
  unsaved: null,
  reopened: null,
  typed: null,
});

const VISIBILITY_LABELS = Object.fromEntries(
  GRANT_APPLICATION_VISIBILITY_OPTIONS.map((option) => [option.value, option.label])
) as Record<ApplicationVisibility, string>;

const amountLabel = (saved: string | null | undefined, answered: string | undefined) =>
  formatAmount(saved ?? undefined) ??
  (answered == null ? null : (formatAmount(answered) ?? 'Not sure yet'));

export interface FirstDraftQuestions {
  readonly kind: FirstDraftKind;
  /** The questions asked, in order. */
  readonly list: readonly FirstDraftQuestion[];
  readonly asked: boolean;
  /** "Answer later" was pressed. */
  readonly putOff: boolean;
  /** Something has been answered. */
  readonly started: boolean;
  readonly unsaved: FirstDraftAnswers | null;
  /** The unsaved answers have been put into the draft's details. */
  readonly markSaved: (saved: FirstDraftAnswers) => void;
  /** The person asking, as a contact (by user id). */
  readonly me: SelectOption | null;
  /** The person asking, as an author (by author profile id). */
  readonly meAsAuthor: string | null;
  /** The answer to show for a question; null while it has none. */
  readonly labelOf: (question: FirstDraftQuestion) => string | null;
  /** The question being asked now; null once all have an answer. */
  readonly current: FirstDraftQuestion | null;
  readonly remaining: number;
  readonly typed: TypedAnswer | null;
  readonly type: (typed: TypedAnswer | null) => void;
  readonly answer: (answer: FirstDraftAnswers) => void;
  readonly reopen: (question: FirstDraftQuestion) => void;
  readonly answerLater: () => void;
  readonly setDetails: (details: FirstDraftDetails) => void;
}

interface UseFirstDraftQuestionsOptions {
  readonly kind: FirstDraftKind;
  /** The questions to ask, from `firstDraftQuestionsFor`. */
  readonly list: readonly FirstDraftQuestion[];
  /** The open draft; null before it exists. */
  readonly noteId: number | null;
  /** The draft the prompt on its way has started, if it has. */
  readonly startedNoteId: number | null;
  /** The questions are on screen: the assistant is on its way to a first version. */
  readonly asking: boolean;
}

/**
 * The questions asked while a new RFP's or proposal's first version is
 * drafted, and what has been answered. Held above the document, because they
 * are asked before it exists: what was answered then goes with the draft the
 * prompt starts, and with no other. The answers reach the draft's saved
 * Details through `FirstDraftAnswersSync`.
 */
export function useFirstDraftQuestions({
  kind,
  list,
  noteId,
  startedNoteId,
  asking,
}: UseFirstDraftQuestionsOptions): FirstDraftQuestions {
  const { user } = useUser();
  const [stored, setState] = useState<QuestionsState>(() => freshState(noteId));
  const [details, setDetails] = useState<FirstDraftDetails | null>(null);

  // Brought in step during the render, so no draft ever shows another's answers.
  let state = stored;
  if (state.noteId !== noteId) {
    const carriesOver = state.noteId == null && noteId != null && noteId === startedNoteId;
    state = carriesOver ? { ...state, noteId } : freshState(noteId);
  }
  if (asking && !state.asked) state = { ...state, asked: true };
  if (state !== stored) setState(state);

  const userId = user?.id;
  const userName = user?.fullName || user?.email || null;
  const authorId = user?.authorProfile?.id;
  const me = useMemo<SelectOption | null>(
    () => (userId == null || userName == null ? null : { value: String(userId), label: userName }),
    [userId, userName]
  );

  const { answers, reopened, typed } = state;
  const saved = details != null && details.noteId === noteId ? details : null;
  const labels: Record<FirstDraftQuestion, string | null> = {
    amount: amountLabel(saved?.amount, answers.amount),
    from: saved?.organization || (answers.from == null ? null : answers.from || 'Just me'),
    contact:
      answers.contact == null
        ? null
        : answers.contact.value === me?.value
          ? 'Me'
          : answers.contact.label,
    visibility: answers.visibility == null ? null : VISIBILITY_LABELS[answers.visibility],
    goal: amountLabel(saved?.amount, answers.goal),
    coauthors:
      saved?.coauthors ??
      (answers.coauthors == null
        ? null
        : joinNames(answers.coauthors.map((person) => person.label)) || 'Just me'),
    access: answers.isPublic == null ? null : answers.isPublic ? 'Public' : 'Private',
  };
  const unanswered = list.filter((question) => labels[question] == null);

  const type = useCallback(
    (next: TypedAnswer | null) => setState((current) => ({ ...current, typed: next })),
    []
  );
  const answer = useCallback(
    (given: FirstDraftAnswers) =>
      setState((current) => ({
        ...current,
        answers: { ...current.answers, ...given },
        unsaved: { ...current.unsaved, ...given },
        reopened: null,
        typed: null,
      })),
    []
  );
  const markSaved = useCallback(
    (written: FirstDraftAnswers) =>
      setState((current) =>
        current.unsaved === written ? { ...current, unsaved: null } : current
      ),
    []
  );
  const reopen = useCallback(
    (question: FirstDraftQuestion) =>
      setState((current) => ({ ...current, reopened: question, typed: null })),
    []
  );
  const answerLater = useCallback(
    () => setState((current) => ({ ...current, putOff: true, reopened: null, typed: null })),
    []
  );

  return {
    kind,
    list,
    asked: state.asked,
    putOff: state.putOff,
    started: Object.keys(answers).length > 0,
    unsaved: state.unsaved,
    markSaved,
    me,
    meAsAuthor: authorId == null ? null : String(authorId),
    labelOf: (question) => labels[question],
    current: reopened ?? unanswered[0] ?? null,
    remaining: unanswered.length,
    typed,
    type,
    answer,
    reopen,
    answerLater,
    setDetails,
  };
}
