'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CheckCircle2, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/modals/ConfirmModal';
import { PointKindIcon } from '@/components/work/KeyInsights/PointKindIcon';
import { cn } from '@/utils/styles';
import { CollapsedCommentEditor } from './CollapsedCommentEditor';
import { CommentEditorBanner } from './components/CommentEditorBanner';
import { EditorHeader } from './components/EditorHeader';
import {
  buildPointAnswersDoc,
  EMPTY_ANSWER,
  isAnswered,
  isSkipped,
  needsNote,
  POINT_VERDICTS,
  type PointAnswer,
  type PointAnswers,
  type PointVerdict,
  type RequestedPoint,
} from './lib/pointAnswers';
import type { CommentContent } from './lib/types';

interface PointAnswersEditorProps {
  points: RequestedPoint[];
  /** `rating` is null for a new review and undefined when editing. */
  onSubmit: (params: {
    content: CommentContent;
    rating?: number | null;
  }) => Promise<boolean | void>;
  editing?: boolean;
  initialAnswers?: PointAnswers;
  savedScore?: number;
  onCancel?: () => void;
  /** Where a new review's draft is kept in this browser. */
  storageKey?: string;
  /** Opens the full review with stars, for a reviewer with more to say. */
  onWriteFullReview?: () => void;
  /** Open the form at once, as when coming back from the full review. */
  startOpen?: boolean;
}

interface Draft {
  answers: PointAnswers;
}

function readDraft(key: string | undefined): Draft | null {
  if (!key) return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

function writeDraft(key: string | undefined, draft: Draft | null) {
  if (!key) return;
  try {
    if (draft) localStorage.setItem(key, JSON.stringify(draft));
    else localStorage.removeItem(key);
  } catch {
    // Private windows can refuse storage; the review still works without a draft.
  }
}

function hasContent(draft: Draft | null): boolean {
  if (!draft) return false;
  return Object.values(draft.answers ?? {}).some(
    (a) => a.verdict || a.skipped || a.note.trim().length > 0
  );
}

/**
 * The review for a bounty that asks about key insight points: one card per
 * point with a verdict and a note, and no overall score. Reviewers answer the
 * points they can review and skip the rest; at least one needs an answer.
 */
export function PointAnswersEditor({
  points,
  onSubmit,
  editing = false,
  initialAnswers,
  savedScore = 0,
  onCancel,
  storageKey,
  onWriteFullReview,
  startOpen = false,
}: PointAnswersEditorProps) {
  const draftKey = editing || !storageKey ? undefined : `${storageKey}-points`;
  const [answers, setAnswers] = useState<PointAnswers>(initialAnswers ?? {});
  const [isCollapsed, setIsCollapsed] = useState(!editing && !startOpen);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDraftSaved, setIsDraftSaved] = useState(false);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);

  // A saved draft opens the form where the reviewer left it.
  useEffect(() => {
    const draft = readDraft(draftKey);
    if (!hasContent(draft)) return;
    setAnswers(draft!.answers);
    setIsCollapsed(false);
    setIsDraftSaved(true);
  }, [draftKey]);

  // Keep the draft in step with the form; an empty form has no draft.
  const isTouched = useRef(false);
  useEffect(() => {
    if (!draftKey || !isTouched.current) return;
    const draft = { answers };
    writeDraft(draftKey, hasContent(draft) ? draft : null);
    setIsDraftSaved(hasContent(draft));
  }, [draftKey, answers]);

  const setAnswer = (pointId: number, change: Partial<PointAnswer>) => {
    isTouched.current = true;
    setAnswers((prev) => ({
      ...prev,
      [pointId]: { ...(prev[pointId] ?? EMPTY_ANSWER), ...change },
    }));
  };

  const answeredCount = points.filter((p) => isAnswered(answers[p.id])).length;
  const skippedCount = points.filter((p) => isSkipped(answers[p.id])).length;
  const left = points.length - answeredCount - skippedCount;
  const isComplete = left === 0 && answeredCount > 0;

  const reset = () => {
    isTouched.current = false;
    writeDraft(draftKey, null);
    setAnswers({});
    setIsDraftSaved(false);
    setIsCollapsed(true);
  };

  const submit = async () => {
    if (!isComplete || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const result = await onSubmit({
        content: buildPointAnswersDoc(points, answers),
        rating: editing ? undefined : null,
      });
      if (result !== false && !editing) reset();
    } finally {
      setIsSubmitting(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void submit();
    }
  };

  if (isCollapsed) {
    return (
      <CollapsedCommentEditor
        commentType="REVIEW"
        showStars={false}
        onExpand={() => setIsCollapsed(false)}
      />
    );
  }

  const status =
    left > 0
      ? `${left} ${left === 1 ? 'point needs' : 'points need'} an answer or Skip`
      : answeredCount === 0
        ? 'Answer at least one point'
        : 'Ready to submit';
  const COOLDOWN = 'You reviewed recently. You can submit once the wait ends.';
  const counts = [
    `${answeredCount} answered`,
    skippedCount > 0 ? `${skippedCount} skipped` : null,
    left > 0 ? `${left} left` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const form = (canReview: boolean, banner: React.ReactNode) => (
    <div
      className="overflow-hidden rounded-lg border border-gray-200 bg-white"
      data-testid="point-answers-editor"
      onKeyDown={onKeyDown}
    >
      <EditorHeader
        isReview
        showRating={editing && savedScore > 0}
        rating={savedScore}
        onRatingChange={() => {}}
        isReadOnly={editing}
      />

      {onWriteFullReview && (
        <ReviewKindSwitch
          text="More to say about the whole proposal?"
          action="Write a full review"
          onSwitch={onWriteFullReview}
          className="px-4 py-2"
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-primary-100 bg-primary-50 px-4 py-2 text-[13px] leading-[18px] text-primary-800">
        <span>Answer the points you know well. Skip any you're not confident about.</span>
        <span className="font-semibold" aria-live="polite">
          {counts}
        </span>
      </div>

      <div className="flex flex-col gap-4 p-4">
        {banner}
        <ol className="flex flex-col gap-4">
          {points.map((point, index) => (
            <PointCard
              key={point.id}
              point={point}
              index={index}
              total={points.length}
              answer={answers[point.id] ?? EMPTY_ANSWER}
              onChange={(change) => setAnswer(point.id, change)}
              canSkip={points.length > 1}
            />
          ))}
        </ol>
      </div>

      <div className="flex flex-col-reverse items-start justify-between gap-2 border-t border-gray-200 px-4 py-2.5 mobile:!flex-row mobile:!items-center">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
          {isDraftSaved && <span>Draft saved</span>}
          {isComplete && !editing && !canReview ? (
            <span className="font-medium text-amber-700">{COOLDOWN}</span>
          ) : (
            <span className={cn(isComplete && 'font-medium text-teal-700')}>{status}</span>
          )}
        </div>
        <div className="flex gap-2">
          {onCancel ? (
            <Button variant="outlined" size="sm" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </Button>
          ) : (
            <Button
              variant="outlined"
              size="sm"
              disabled={isSubmitting}
              onClick={() => (isDraftSaved ? setIsDiscardOpen(true) : reset())}
            >
              Discard
            </Button>
          )}
          <Button
            size="sm"
            onClick={submit}
            disabled={!isComplete || isSubmitting || (!editing && !canReview)}
            tooltip={!isComplete ? status : !editing && !canReview ? COOLDOWN : undefined}
          >
            {isSubmitting ? 'Submitting…' : editing ? 'Save' : 'Submit'}
          </Button>
        </div>
      </div>

      <ConfirmModal
        isOpen={isDiscardOpen}
        onClose={() => setIsDiscardOpen(false)}
        onConfirm={() => {
          setIsDiscardOpen(false);
          reset();
        }}
        title="Discard draft?"
        message="Your answers will be deleted and cannot be recovered."
        confirmText="Discard"
      />
    </div>
  );

  if (editing) return form(true, null);
  return (
    <CommentEditorBanner isEditing={false}>
      {/* Only the limit notice: the strip above already says what to do. */}
      {({ canReview, banner }) => form(canReview, canReview ? null : banner)}
    </CommentEditorBanner>
  );
}

/** A line that switches between answering the points and a full review. */
export function ReviewKindSwitch({
  text,
  action,
  onSwitch,
  className,
}: {
  text: string;
  action: string;
  onSwitch: () => void;
  className?: string;
}) {
  return (
    <p className={cn('text-[13px] leading-[18px] text-gray-600', className)}>
      {text}{' '}
      <button
        type="button"
        onClick={onSwitch}
        className="font-semibold text-primary-600 hover:text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        {action}
      </button>
    </p>
  );
}

function PointCard({
  point,
  index,
  total,
  answer,
  onChange,
  canSkip,
}: {
  point: RequestedPoint;
  index: number;
  total: number;
  answer: PointAnswer;
  onChange: (change: Partial<PointAnswer>) => void;
  /** A single point is the whole review, so it cannot be skipped. */
  canSkip: boolean;
}) {
  const titleId = useId();
  const noteId = useId();
  // A draft's note keeps its box, also once cleared.
  const [hadNote] = useState(answer.note !== '');
  const done = isAnswered(answer);
  const context = point.question || point.description;

  if (isSkipped(answer)) {
    return (
      <li
        aria-labelledby={titleId}
        className="flex items-center gap-2.5 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5"
      >
        <SkipForward aria-hidden="true" className="h-4 w-4 shrink-0 text-gray-400" />
        <span id={titleId} className="min-w-0 flex-1 truncate text-sm text-gray-600">
          {point.label}
        </span>
        <span className="text-[13px] text-gray-500">Skipped</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onChange({ skipped: false })}
          className="h-7 px-2 text-[13px] text-gray-700"
        >
          Undo
        </Button>
      </li>
    );
  }

  return (
    <li
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col gap-3 rounded-lg border p-4 transition-colors',
        done ? 'border-gray-200 bg-white' : 'border-primary-100 bg-primary-50/40'
      )}
    >
      <div className="flex items-start gap-2.5">
        {point.kind && <PointKindIcon kind={point.kind} />}
        <h3
          id={titleId}
          className="min-w-0 flex-1 pt-0.5 text-[15px] font-semibold leading-[22px] text-gray-900"
        >
          {point.label}
        </h3>
        <span
          className={cn(
            'mt-0.5 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium',
            done
              ? 'border-teal-200 bg-teal-50 text-teal-800'
              : 'border-primary-200 bg-white text-primary-800'
          )}
        >
          {done && <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />}
          {done ? 'Answered' : `Point ${index + 1} of ${total}`}
        </span>
      </div>

      {context && (
        <p className="text-pretty text-[13.5px] leading-[19px] text-gray-700">
          {point.question && <span className="font-semibold text-gray-900">Asked: </span>}
          {context}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <span id={`${titleId}-verdict`} className="mr-1 text-[13px] text-gray-700">
          This point is
        </span>
        <div role="radiogroup" aria-labelledby={`${titleId}-verdict`} className="flex gap-1.5">
          {POINT_VERDICTS.map((verdict) => (
            <VerdictButton
              key={verdict.value}
              label={verdict.label}
              isOn={answer.verdict === verdict.value}
              onSelect={() => onChange({ verdict: verdict.value as PointVerdict })}
            />
          ))}
        </div>
        {canSkip && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange({ skipped: true })}
            className="h-8 gap-1.5 px-2.5 text-[13px] text-gray-600"
          >
            <SkipForward aria-hidden="true" className="h-3.5 w-3.5" />
            Skip
          </Button>
        )}
      </div>

      {/* The note comes once there is a verdict to explain. */}
      {(answer.verdict || answer.note || hadNote) && (
        <div className="flex flex-col gap-1">
          <label htmlFor={noteId} className="text-[13px] font-semibold text-gray-700">
            Your note
            {!needsNote(answer.verdict) && (
              <span className="font-normal text-gray-500"> (optional)</span>
            )}
          </label>
          <NoteBox
            id={noteId}
            value={answer.note}
            onChange={(note) => onChange({ note })}
            placeholder={needsNote(answer.verdict) ? 'Explain your verdict' : 'Anything to add'}
          />
        </div>
      )}
    </li>
  );
}

// The backend keeps at most this many characters per note.
const NOTE_MAX = 20000;
const NOTE_WARN_AT = NOTE_MAX * 0.9;
const NOTE_MAX_HEIGHT = 320;

/**
 * The note: grows with the text up to a height, then scrolls; a counter shows
 * near the limit.
 */
function NoteBox({
  id,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    box.style.height = 'auto';
    box.style.height = `${Math.min(box.scrollHeight, NOTE_MAX_HEIGHT)}px`;
  }, [value]);

  return (
    <>
      <textarea
        ref={ref}
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
        maxLength={NOTE_MAX}
        placeholder={placeholder}
        className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-[15px] leading-[22px] text-gray-900 placeholder:text-gray-500 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
      />
      {value.length >= NOTE_WARN_AT && (
        <span
          className={cn(
            'self-end text-xs',
            value.length >= NOTE_MAX ? 'font-medium text-red-600' : 'text-gray-500'
          )}
        >
          {value.length.toLocaleString()} / {NOTE_MAX.toLocaleString()} characters
        </span>
      )}
    </>
  );
}

function VerdictButton({
  label,
  isOn,
  onSelect,
}: {
  label: string;
  isOn: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isOn}
      onClick={onSelect}
      className={cn(
        'h-8 rounded-lg border px-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1',
        isOn
          ? 'border-gray-900 bg-gray-900 text-white'
          : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50'
      )}
    >
      {label}
    </button>
  );
}
