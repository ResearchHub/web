'use client';

import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/styles';

/**
 * An author's own first card in the row of updates, asking for the next one.
 * Alone, on a proposal with no updates, it lies flat across the column.
 */
export function AskForUpdateCard({
  question,
  isEmailed,
  isAlone = false,
  onAnswer,
}: {
  question: string;
  /** Whether this author's update is emailed to the proposal's followers. */
  isEmailed: boolean;
  isAlone?: boolean;
  onAnswer: () => void;
}) {
  return (
    <div
      className={cn(
        'flex w-full flex-col gap-3 rounded-xl bg-primary-50 p-3.5',
        isAlone ? 'tablet:!flex-row tablet:!items-center tablet:!p-4' : 'h-[252px]'
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h3
          suppressHydrationWarning
          className="text-balance text-base font-semibold leading-[22px] tracking-tight text-gray-900"
        >
          {question}
        </h3>
        <p className="text-sm leading-5 text-gray-700">
          One line is enough.{isEmailed && ' Everyone following your proposal gets it by email.'}
        </p>
      </div>
      <Button className="shrink-0 font-semibold" onClick={onAnswer}>
        Post an update
      </Button>
    </div>
  );
}
