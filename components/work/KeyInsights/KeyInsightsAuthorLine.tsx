'use client';

import Link from 'next/link';
import { buttonVariants } from '@/components/ui/Button';
import { AlertCircle, Check, Clock, PencilLine, type LucideIcon } from 'lucide-react';
import type { KeyInsightData } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';
import { CheckingDot } from './CheckingDot';

type Tone = 'hint' | 'wait' | 'later' | 'done' | 'failed';

/** `wait` has no icon: it shows the flashing dot. */
const TONES: Record<Tone, { row: string; Icon: LucideIcon | null }> = {
  hint: { row: 'border-yellow-300 bg-yellow-50 text-yellow-900', Icon: PencilLine },
  wait: { row: 'border-primary-100 bg-primary-50 text-primary-800', Icon: null },
  later: { row: 'border-gray-200 bg-gray-50 text-gray-700', Icon: Clock },
  done: { row: 'border-gray-200 bg-gray-50 text-gray-700', Icon: Check },
  failed: { row: 'border-red-200 bg-red-50 text-red-800', Icon: AlertCircle },
};

/**
 * What the author's line says: how to fix a concern,
 * that a re-check is running, or that all concerns are resolved.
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

  if (keyInsight.recheckStatus === 'skipped_limit') {
    return {
      tone: 'later',
      text: "Today's re-check limit is reached. Your update is checked within 12 hours.",
      canEdit: false,
    };
  }
  if (keyInsight.recheckStatus === 'failed') {
    return {
      tone: 'failed',
      text: "The last re-check didn't finish. It runs again after your next update.",
      canEdit: true,
    };
  }
  if (keyInsight.recheckStatus === 'done' && counts.open === 0) {
    return { tone: 'done', text: 'All concerns are resolved.', canEdit: false };
  }
  return {
    tone: 'hint',
    text: 'Addressed a concern? Edit the proposal and it will be checked again.',
    canEdit: true,
  };
}

/**
 * For the proposal's authors, at the top of the key insights: concerns are
 * fixed by updating the proposal, which re-runs the AI after it is published.
 */
export function KeyInsightsAuthorLine({
  keyInsight,
  isUpdating,
  editHref,
  className,
}: {
  keyInsight: KeyInsightData;
  isUpdating: boolean;
  /** Where Edit proposal goes; no button without one. */
  editHref: string | null;
  className?: string;
}) {
  const line = authorLine(keyInsight, isUpdating);
  if (!line) return null;
  const { row, Icon } = TONES[line.tone];

  return (
    <div
      role="status"
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-y px-4 py-2 text-[13px] leading-[18px]',
        row,
        className
      )}
    >
      <span className="flex min-w-0 items-start gap-2">
        {Icon ? (
          <Icon aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
        ) : (
          <CheckingDot className="mt-[5px]" />
        )}
        <span className="text-pretty">{line.text}</span>
      </span>
      {line.canEdit && editHref && (
        <Link
          href={editHref}
          className={cn(
            buttonVariants({ variant: 'outlined', size: 'sm' }),
            'h-7 shrink-0 border-gray-300 bg-white px-2.5 text-[13px] text-gray-900 hover:bg-gray-50'
          )}
        >
          Edit proposal
        </Link>
      )}
    </div>
  );
}
