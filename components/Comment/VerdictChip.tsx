import { Check, CircleDashed, X } from 'lucide-react';
import { verdictLabel } from './lib/pointAnswers';

const VERDICT_ICONS = { agree: Check, partly: CircleDashed, disagree: X } as const;

/** A reviewer's verdict on a key insight point: Valid, Partly valid or Not valid. */
export function VerdictChip({ verdict }: { verdict: string | null | undefined }) {
  const label = verdictLabel(verdict);
  if (!label) return null;
  const Icon = VERDICT_ICONS[verdict as keyof typeof VERDICT_ICONS];
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-gray-300 bg-gray-50 px-2 py-0.5 text-xs font-semibold text-gray-800">
      <Icon aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.5} />
      {label}
    </span>
  );
}
