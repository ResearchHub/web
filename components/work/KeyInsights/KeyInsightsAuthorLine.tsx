'use client';

import Link from 'next/link';
import { buttonVariants } from '@/components/ui/Button';
import { AlertCircle, Check, Clock, Wrench, type LucideIcon } from 'lucide-react';
import type { KeyInsightData } from '@/types/aiPeerReview';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/styles';
import { plural } from './keyInsights';

type Tone = 'hint' | 'wait' | 'done' | 'warn';

const TONES: Record<Tone, { row: string; Icon: LucideIcon }> = {
  hint: { row: 'border-teal-200 bg-teal-50 text-teal-900', Icon: Wrench },
  wait: { row: 'border-primary-100 bg-primary-50 text-primary-800', Icon: Clock },
  done: { row: 'border-gray-200 bg-gray-50 text-gray-700', Icon: Check },
  warn: { row: 'border-amber-200 bg-amber-50 text-amber-900', Icon: AlertCircle },
};

/**
 * What the author's line says: how to fix a weakness before any re-check,
 * that one is running, or how the last one ended with the counts.
 */
export function authorLine(
  keyInsight: KeyInsightData,
  isUpdating: boolean
): { tone: Tone; text: string; canEdit: boolean } | null {
  const counts = keyInsight.weaknessCounts;
  if (!counts || counts.open + counts.resolved === 0) return null;

  if (isUpdating || keyInsight.recheckStatus === 'pending') {
    return {
      tone: 'wait',
      text: 'Re-checking your proposal. Results in about 15 minutes.',
      canEdit: false,
    };
  }

  const when = keyInsight.recheckedAt ? formatDate(keyInsight.recheckedAt, 'MMM D') : null;
  if (keyInsight.recheckStatus === 'skipped_limit') {
    return {
      tone: 'warn',
      text: "Today's re-check limit is reached. Your update is checked within 12 hours.",
      canEdit: false,
    };
  }
  if (keyInsight.recheckStatus === 'failed') {
    return {
      tone: 'warn',
      text: "The last re-check didn't finish. It runs again after your next update.",
      canEdit: true,
    };
  }
  if (keyInsight.recheckStatus === 'done' && when) {
    if (counts.open === 0) {
      return {
        tone: 'done',
        text: `Re-checked ${when}. ${counts.resolved === 1 ? 'The weakness is' : `All ${counts.resolved} weaknesses are`} resolved.`,
        canEdit: false,
      };
    }
    const resolved =
      counts.resolved > 0
        ? `${plural(counts.resolved, 'weakness', 'weaknesses')} resolved`
        : 'An editor confirms each fix. 0 resolved';
    return {
      tone: 'done',
      text: `Re-checked ${when}. ${resolved}, ${counts.open} still open.`,
      canEdit: true,
    };
  }
  return {
    tone: 'hint',
    text: 'Fixed a weakness? Update the proposal. It is re-checked after you publish.',
    canEdit: true,
  };
}

/**
 * For the proposal's authors, at the top of the key insights: weaknesses are
 * fixed by updating the proposal, which re-runs the AI after it is published.
 */
export function KeyInsightsAuthorLine({
  keyInsight,
  isUpdating,
  editHref,
}: {
  keyInsight: KeyInsightData;
  isUpdating: boolean;
  /** Where Edit proposal goes; no button without one. */
  editHref: string | null;
}) {
  const line = authorLine(keyInsight, isUpdating);
  if (!line) return null;
  const { row, Icon } = TONES[line.tone];

  return (
    <div
      role="status"
      className={cn(
        'mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-y px-4 py-2 text-[13px] leading-[18px]',
        row
      )}
    >
      <span className="flex min-w-0 items-start gap-2">
        <Icon aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
        <span className="text-pretty">{line.text}</span>
      </span>
      {line.canEdit && editHref && (
        <Link
          href={editHref}
          className={cn(
            buttonVariants({ variant: 'outlined', size: 'sm' }),
            'h-7 shrink-0 border-teal-600 px-2.5 text-[13px] text-teal-700 hover:bg-teal-50'
          )}
        >
          Edit proposal
        </Link>
      )}
    </div>
  );
}
