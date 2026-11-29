import { Loader2, PencilLine, RefreshCw } from 'lucide-react';
import { formatDate } from '@/utils/date';

/**
 * Where an editor's re-run stands: not asked for yet, being sent, accepted
 * (the AI is running), or refused.
 */
export type KeyInsightsRerunState = 'idle' | 'sending' | 'started' | 'failed';

interface KeyInsightsEditedNoticeProps {
  /** When the proposal was edited after the insights; ISO datetime. */
  editedSince: string | null;
  rerunState: KeyInsightsRerunState;
  onRerun: () => void;
}

/**
 * For editors, at the top of the key insights: the proposal changed after the
 * AI wrote them, and they update only on a re-run.
 */
export function KeyInsightsEditedNotice({
  editedSince,
  rerunState,
  onRerun,
}: KeyInsightsEditedNoticeProps) {
  if (rerunState === 'started') {
    return (
      <div
        role="status"
        className="flex items-center gap-2 border-b border-primary-100 bg-primary-50 px-4 py-2 text-[13px] leading-[18px] text-primary-800"
      >
        <Loader2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0 animate-spin" />
        <span>Re-running the AI review. The key insights update when it finishes.</span>
      </div>
    );
  }

  const isSending = rerunState === 'sending';
  const edited = editedSince
    ? `Proposal edited ${formatDate(editedSince, 'MMM D')}`
    : 'Proposal edited';

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-amber-200 bg-amber-50 px-4 py-2 text-[13px] leading-[18px] text-amber-900">
      <span className="flex min-w-0 flex-[1_1_220px] items-start gap-2">
        <PencilLine aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          {edited}, after these insights. They update only when you re-run.
          {rerunState === 'failed' && (
            <span role="alert" className="block font-medium text-red-700">
              The re-run did not start. Try again.
            </span>
          )}
        </span>
      </span>
      <button
        type="button"
        onClick={onRerun}
        disabled={isSending}
        className="inline-flex h-7 items-center gap-1.5 rounded-md border border-amber-300 bg-white px-2.5 text-[13px] font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-wait disabled:opacity-70"
      >
        {isSending ? (
          <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
        )}
        {isSending ? 'Re-running…' : 'Re-run'}
      </button>
    </div>
  );
}
