'use client';

import { useEffect, useRef, useState } from 'react';
import { ThumbsDown, ThumbsUp, type LucideIcon } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import {
  RECRUITING_FEEDBACK_MAX_LENGTH,
  type RecruitingPerson,
  type RecruitingPersonFeedbackChange,
  type RecruitingVerdict,
} from '@/types/recruiting';
import { cn } from '@/utils/styles';

interface PersonFeedbackProps {
  readonly person: RecruitingPerson;
  /** Saves the parts given, leaving the rest; resolves false when it could not. */
  readonly onSave: (openalexId: string, change: RecruitingPersonFeedbackChange) => Promise<boolean>;
}

const VERDICTS: ReadonlyArray<{
  readonly value: RecruitingVerdict;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly pressed: string;
}> = [
  {
    value: 'good_fit',
    label: 'Good fit',
    icon: ThumbsUp,
    pressed: 'border-green-300 bg-green-50 text-green-800',
  },
  {
    value: 'not_a_fit',
    label: 'Not a fit',
    icon: ThumbsDown,
    pressed: 'border-red-200 bg-red-50 text-red-700',
  },
];

const SAVE_FAILED = 'Couldn’t save your feedback. Please try again.';

/**
 * The verdict being saved, until the list has it. What shows otherwise is the
 * person's own `feedback`, so a row's thumbs and the open panel's never differ.
 */
interface PendingVerdict {
  readonly verdict: RecruitingVerdict | null;
}

/**
 * The two verdict buttons; picking the pressed one clears it. `compact` is a
 * list row's: icons only, named for the person, and a click stays in the
 * button rather than opening the row.
 */
function VerdictButtons({
  person,
  verdict,
  saving,
  onPick,
  compact = false,
}: {
  readonly person: RecruitingPerson;
  readonly verdict: RecruitingVerdict | null;
  readonly saving: boolean;
  readonly onPick: (next: RecruitingVerdict | null) => void;
  readonly compact?: boolean;
}) {
  return (
    <>
      {VERDICTS.map(({ value, label, icon: Icon, pressed }) => {
        const active = verdict === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            aria-label={compact ? `${label}: ${person.name}` : undefined}
            title={compact ? label : undefined}
            // Not `disabled` while it saves: that would drop the keyboard's focus.
            aria-disabled={saving}
            onClick={(event) => {
              if (compact) event.stopPropagation();
              if (!saving) onPick(active ? null : value);
            }}
            className={cn(
              'border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
              compact
                ? 'relative flex h-8 w-8 items-center justify-center rounded-md tablet:h-7 tablet:w-7'
                : 'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium',
              active && pressed,
              !active &&
                (compact
                  ? 'border-transparent text-gray-400 hover:bg-gray-100 hover:text-gray-700'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'),
              saving && 'cursor-default opacity-60'
            )}
          >
            <Icon className={compact ? 'h-4 w-4' : 'h-3.5 w-3.5'} aria-hidden="true" />
            {!compact && label}
          </button>
        );
      })}
    </>
  );
}

/**
 * A list row's verdict on its person: the two thumbs, saved as one is picked.
 * Only the verdict is sent, so the person's note, written in their panel, stays.
 */
export function PersonVerdict({ person, onSave }: PersonFeedbackProps) {
  const [pending, setPending] = useState<PendingVerdict | null>(null);

  const pick = async (next: RecruitingVerdict | null) => {
    setPending({ verdict: next });
    const ok = await onSave(person.openalexId, { verdict: next });
    setPending(null);
    if (!ok) toast.error(SAVE_FAILED);
  };

  return (
    <div className="flex items-center gap-0.5">
      <VerdictButtons
        compact
        person={person}
        verdict={pending ? pending.verdict : (person.feedback?.verdict ?? null)}
        saving={pending != null}
        onPick={(next) => void pick(next)}
      />
    </div>
  );
}

/**
 * The recruiter's own feedback on one person, for the ResearchHub team: a
 * verdict (saved as it is picked; picking it again clears it) and a note
 * (saved with its button), whose field opens with a verdict, a saved note or
 * "Add a note". Nothing here changes the list. Mounted per person, so one
 * person's unsaved note is not shown for the next. Until the recruiter types,
 * the field shows the saved note, so a save that lands after the panel opened
 * is not sent back as it was before.
 */
export function PersonFeedback({ person, onSave }: PersonFeedbackProps) {
  const saved = person.feedback;
  const [pending, setPending] = useState<PendingVerdict | null>(null);
  const savedNote = saved?.comment ?? '';
  // What the recruiter has typed here; null until they type.
  const [draft, setDraft] = useState<string | null>(null);
  const note = draft ?? savedNote;
  const [status, setStatus] = useState<'idle' | 'saved' | 'failed'>('idle');
  const [opened, setOpened] = useState(saved != null);
  const noteOpen = opened || saved != null;
  const noteRef = useRef<HTMLTextAreaElement>(null);
  // "Add a note" hands the keyboard to the field it opens.
  const [focusNote, setFocusNote] = useState(false);
  useEffect(() => {
    if (!focusNote) return;
    noteRef.current?.focus();
    setFocusNote(false);
  }, [focusNote]);

  const verdict = pending ? pending.verdict : (saved?.verdict ?? null);
  const saving = pending != null;
  const noteChanged = note.trim() !== savedNote;

  // The note goes along only once the recruiter has typed in it: an untouched
  // field may show a note older than one still being saved.
  const typedNote = draft == null ? {} : { comment: draft.trim() };

  const save = async (change: RecruitingPersonFeedbackChange) => {
    setPending({ verdict: change.verdict === undefined ? verdict : change.verdict });
    if (change.verdict != null) setOpened(true);
    setStatus('idle');
    const ok = await onSave(person.openalexId, change);
    setPending(null);
    setStatus(ok ? 'saved' : 'failed');
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <VerdictButtons
          person={person}
          verdict={verdict}
          saving={saving}
          onPick={(next) => void save({ verdict: next, ...typedNote })}
        />
        {!noteOpen && (
          <button
            type="button"
            onClick={() => {
              setOpened(true);
              setFocusNote(true);
            }}
            className="rounded px-1 text-xs font-medium text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            Add a note
          </button>
        )}
      </div>

      {noteOpen && (
        <textarea
          ref={noteRef}
          aria-label={`Your note on ${person.name}`}
          value={note}
          onChange={(event) => {
            setDraft(event.target.value);
            setStatus('idle');
          }}
          maxLength={RECRUITING_FEEDBACK_MAX_LENGTH}
          rows={2}
          placeholder="What’s right or wrong here? An out-of-date employer, the wrong field, a great match…"
          className="mt-2.5 block w-full resize-y rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30"
        />
      )}

      <div className="mt-2 flex min-h-8 items-center justify-between gap-3">
        <p className="min-w-0 text-xs text-gray-500" aria-live="polite">
          {status === 'failed' && <span className="text-red-600">{SAVE_FAILED}</span>}
          {status === 'saved' && !noteChanged && 'Saved. Thank you.'}
          {status === 'idle' &&
            'For the ResearchHub team, to improve results. It doesn’t change this list.'}
        </p>
        {noteOpen && (
          <Button
            variant="outlined"
            size="sm"
            onClick={() => void save(typedNote)}
            disabled={saving || !noteChanged}
            className="shrink-0"
          >
            {saving ? 'Saving…' : 'Save note'}
          </Button>
        )}
      </div>
    </div>
  );
}
