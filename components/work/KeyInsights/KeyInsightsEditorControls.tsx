'use client';

import { useState } from 'react';
import { Loader2, Lock, PencilLine, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { KeyInsightsEditor } from '@/hooks/useKeyInsightsEditor';
import type { KeyInsightFact, KeyInsightItem } from '@/types/aiPeerReview';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/styles';
import { plural } from './keyInsights';

/** Small outlined and filled buttons in the editor controls: 13px text, a little gap for an icon. */
const SMALL = 'gap-1.5 px-2.5 text-[13px]';

export function EditorOnlyNote() {
  return (
    <div className="flex items-center gap-2 border-y border-primary-100 bg-primary-50 px-4 py-2 text-[13px] leading-[18px] text-primary-800">
      <Lock aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      Only editors see these controls.
    </div>
  );
}

export function EditorError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="px-4 py-2 text-[13px] font-medium text-red-700">
      {message}
    </p>
  );
}

/** The proposal changed after the insights; they update only on a re-run. */
export function EditedNotice({
  editedSince,
  editor,
}: {
  editedSince: string;
  editor: KeyInsightsEditor;
}) {
  if (editor.rerunStarted) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 border-b border-primary-100 bg-primary-50 px-4 py-2 text-[13px] leading-[18px] text-primary-800"
      >
        <Loader2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0 animate-spin" />
        Re-running the AI review. The key insights update when it finishes.
      </div>
    );
  }
  const isSending = editor.pending === 'rerun';
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-amber-200 bg-amber-50 px-4 py-2 text-[13px] leading-[18px] text-amber-900">
      <span className="min-w-0 flex-[1_1_220px]">
        Proposal edited {formatDate(editedSince, 'MMM D')}. Re-run to look for new points.
      </span>
      <Button
        type="button"
        variant="outlined"
        size="sm"
        onClick={editor.rerun}
        disabled={editor.pending !== null}
        className="h-7 gap-1.5 rounded-md border-amber-300 px-2.5 text-[13px] font-semibold text-amber-900 hover:bg-amber-100"
      >
        {isSending ? (
          <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
        )}
        {isSending ? 'Re-running…' : 'Re-run'}
      </Button>
    </div>
  );
}

/** Clear or Human validation, and Remove, on a point nobody has sent to reviewers yet. */
export function PointMarks({ item, editor }: { item: KeyInsightItem; editor: KeyInsightsEditor }) {
  const busy = editor.pending !== null;
  const isMarked = item.state === 'needs_review';
  const segment = (on: boolean) =>
    cn(
      'h-7 rounded-md px-3 text-[13px] focus-visible:ring-offset-0',
      on
        ? 'bg-white text-gray-900 shadow-sm hover:bg-white'
        : 'text-gray-600 hover:bg-transparent hover:text-gray-900'
    );
  const mark = (state: 'clear' | 'needs_review') => editor.changePoint(item.id, { state });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Editor's mark"
          className="inline-flex rounded-lg bg-gray-100 p-0.5"
        >
          <Button
            type="button"
            variant="ghost"
            aria-pressed={!isMarked}
            disabled={busy}
            onClick={() => isMarked && mark('clear')}
            className={segment(!isMarked)}
          >
            Clear
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-pressed={isMarked}
            disabled={busy}
            onClick={() => !isMarked && mark('needs_review')}
            className={cn(
              segment(isMarked),
              isMarked && 'bg-primary-600 text-white hover:bg-primary-600 hover:text-white'
            )}
          >
            Human validation
          </Button>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => editor.changePoint(item.id, { state: 'removed' })}
          className="px-2 text-[13px] text-gray-600 hover:text-gray-900"
        >
          Remove
        </Button>
        {editor.pending === `point-${item.id}` && (
          <Loader2 aria-label="Saving" className="h-4 w-4 animate-spin text-gray-500" />
        )}
      </div>
      {isMarked && <ReviewerQuestion item={item} editor={editor} />}
    </div>
  );
}

/** What reviewers are asked about a marked point; the bounty form uses it. */
function ReviewerQuestion({ item, editor }: { item: KeyInsightItem; editor: KeyInsightsEditor }) {
  const [draft, setDraft] = useState<string | null>(null);
  const inputId = `question-${item.id}`;

  if (draft === null) {
    return (
      <p className="text-[13px] leading-[19px] text-gray-700">
        <span className="font-medium text-gray-900">Question for reviewers: </span>
        {item.reviewerQuestion ?? <span className="text-gray-500">none yet</span>}{' '}
        <Button
          type="button"
          variant="link"
          onClick={() => setDraft(item.reviewerQuestion ?? '')}
          className="h-auto align-baseline text-[13px] font-semibold text-primary-600 hover:text-primary-700"
        >
          Edit
        </Button>
      </p>
    );
  }

  const save = () => {
    editor.changePoint(item.id, { reviewer_question: draft.trim() || null });
    setDraft(null);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-[13px] font-medium text-gray-900">
        Question for reviewers
      </label>
      <textarea
        id={inputId}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={2}
        maxLength={1000}
        className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-[13px] leading-[19px] focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
      />
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          onClick={save}
          disabled={editor.pending !== null}
          className={SMALL}
        >
          Save
        </Button>
        <Button
          type="button"
          variant="outlined"
          size="sm"
          onClick={() => setDraft(null)}
          className={SMALL}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

/** The AI thinks an update fixes this point; the editor decides. */
export function FixSuggestion({
  item,
  editor,
}: {
  item: KeyInsightItem;
  editor: KeyInsightsEditor;
}) {
  const busy = editor.pending !== null;
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
      <span className="text-[13px] font-semibold text-amber-900">
        AI: fixed by the {formatDate(item.fixSuggestedAt ?? '', 'MMM D')} update
      </span>
      {item.fixNote && (
        <p className="text-pretty border-l-2 border-amber-300 pl-2.5 text-[13px] leading-[19px] text-gray-800">
          {item.fixNote}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={busy || item.state === 'in_review'}
          tooltip={item.state === 'in_review' ? 'Award or close the bounty first.' : undefined}
          onClick={() => editor.changePoint(item.id, { fix: 'accept' })}
          className={cn(SMALL, 'bg-amber-700 hover:bg-amber-800 focus-visible:ring-amber-700')}
        >
          Accept fix
        </Button>
        <Button
          type="button"
          variant="outlined"
          size="sm"
          disabled={busy}
          onClick={() => editor.changePoint(item.id, { fix: 'dismiss' })}
          className={SMALL}
        >
          Dismiss
        </Button>
      </div>
    </div>
  );
}

export function RestoreButton({
  item,
  editor,
}: {
  item: KeyInsightItem;
  editor: KeyInsightsEditor;
}) {
  return (
    <Button
      type="button"
      variant="outlined"
      size="sm"
      disabled={editor.pending !== null}
      onClick={() => editor.changePoint(item.id, { state: 'clear' })}
      className={cn(SMALL, 'self-start')}
    >
      Restore
    </Button>
  );
}

/** The footer for editors: how many points are marked, and finishing the check. */
export function EditorBar({
  markedCount,
  finishedAt,
  hasOpenBounty,
  editor,
}: {
  markedCount: number;
  finishedAt: string | null;
  hasOpenBounty: boolean;
  editor: KeyInsightsEditor;
}) {
  const busy = editor.pending !== null;
  let text: string;
  if (finishedAt) {
    text = `Checked on ${formatDate(finishedAt, 'MMM D')}.`;
  } else if (markedCount === 0) {
    text = 'Nothing marked for human validation.';
  } else if (!editor.canOpenBounty && !hasOpenBounty) {
    text = `${plural(markedCount, 'point', 'points')} for human validation. Waiting for the Foundation to open the bounty.`;
  } else {
    text = `${plural(markedCount, 'point', 'points')} for human validation`;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-gray-200 bg-gray-50 px-4 py-3">
      <span className="min-w-0 flex-[1_1_220px] text-sm font-semibold text-gray-900">{text}</span>
      <Button
        type="button"
        variant="outlined"
        size="md"
        disabled={busy}
        onClick={finishedAt ? editor.reopen : editor.finish}
        className="gap-1.5"
      >
        {editor.pending === 'finish' || editor.pending === 'reopen' ? (
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        ) : null}
        {finishedAt ? 'Reopen' : 'All clear'}
      </Button>
    </div>
  );
}

/** A fact box that editors and the proposal's authors can correct (Runs, Tests). */
export function EditableFact({
  fact,
  editor,
}: {
  fact: KeyInsightFact;
  editor: KeyInsightsEditor;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const inputId = `fact-${fact.label}`;

  if (draft === null) {
    return (
      <div className="relative flex flex-col rounded-lg bg-gray-50 px-3 py-2 ring-1 ring-inset ring-gray-200">
        <dt className="text-xs text-gray-600">{fact.label}</dt>
        <dd className="pr-7 text-[15px] font-semibold leading-[22px] text-gray-900">
          {fact.value}
        </dd>
        <Button
          type="button"
          variant="outlined"
          size="icon"
          aria-label={`Edit ${fact.label}`}
          onClick={() => setDraft(fact.value)}
          className="absolute right-1.5 top-1.5 h-7 w-7 rounded-md"
        >
          <PencilLine aria-hidden="true" className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  const save = () => {
    const value = draft.trim();
    if (value && value !== fact.value) editor.editFact(fact.label, value);
    setDraft(null);
  };
  return (
    <div className="flex flex-col gap-1.5 rounded-lg bg-gray-50 px-3 py-2 ring-1 ring-inset ring-primary-300">
      <label htmlFor={inputId} className="text-xs text-gray-600">
        {fact.label}
      </label>
      <input
        id={inputId}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save();
          if (e.key === 'Escape') setDraft(null);
        }}
        maxLength={24}
        autoFocus
        className="w-full rounded-md border border-gray-300 px-2 py-1 text-[14px] focus:border-primary-500 focus:outline-none"
      />
      <div className="flex gap-2">
        <Button
          type="button"
          variant="link"
          onClick={save}
          className="h-auto text-[13px] font-semibold text-primary-600"
        >
          Save
        </Button>
        <Button
          type="button"
          variant="link"
          onClick={() => setDraft(null)}
          className="h-auto text-[13px] font-normal text-gray-600"
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
