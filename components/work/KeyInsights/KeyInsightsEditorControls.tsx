'use client';

import { useState } from 'react';
import { Loader2, PencilLine } from 'lucide-react';
import { ConfirmModal } from '@/components/modals/ConfirmModal';
import { Button } from '@/components/ui/Button';
import type { KeyInsightsEditor } from '@/hooks/useKeyInsightsEditor';
import type { KeyInsightFact, KeyInsightItem } from '@/types/aiPeerReview';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/styles';

/** Small outlined and filled buttons in the editor controls: 13px text, a little gap for an icon. */
const SMALL = 'gap-1.5 px-2.5 text-[13px]';

export function EditorError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="px-4 py-2 text-[13px] font-medium text-red-700">
      {message}
    </p>
  );
}

/**
 * Remove, on a point reviewers have not decided; it moves to Removed. One in
 * review leaves its bounty, so removing it asks first once it has answers.
 */
export function RemoveButton({
  item,
  editor,
}: {
  item: KeyInsightItem;
  editor: KeyInsightsEditor;
}) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const remove = () => editor.changePoint(item.id, { state: 'removed' });
  const hasAnswers = item.state === 'in_review' && item.checks.length > 0;
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={editor.pending !== null}
        onClick={hasAnswers ? () => setIsConfirmOpen(true) : remove}
        className="-ml-2 px-2 text-[13px] text-gray-600 hover:text-gray-900"
      >
        Remove
      </Button>
      {editor.pending === `point-${item.id}` && (
        <Loader2 aria-label="Saving" className="h-4 w-4 animate-spin text-gray-500" />
      )}
      <ConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={remove}
        title={`Remove this ${item.itemType === 'strength' ? 'strength' : 'concern'}?`}
        message="Reviewers already answered it. It leaves the bounty, and their reviews can still be paid."
        confirmText="Remove"
      />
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
      {item.state === 'in_review' && (
        <p className="text-xs text-amber-900">Accepting takes this point off the review bounty.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={busy}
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
