import { Lock } from 'lucide-react';
import { cn } from '@/utils/styles';

interface VisibilityNoteProps {
  readonly className?: string;
}

/**
 * For a researcher, under the composer: one quiet line on who will see the
 * proposal, decided when it is submitted. Shorter on a phone, to keep to one line.
 */
export function VisibilityNote({ className }: VisibilityNoteProps) {
  return (
    <p className={cn('flex items-center gap-1.5 pl-1 text-[13px] text-gray-500', className)}>
      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {/* One line on a phone too. */}
      <span className="tablet:!hidden">Public or funder-only, your choice.</span>
      <span className="hidden tablet:!inline">
        You choose who sees it when you submit: public, or only the funder.
      </span>
    </p>
  );
}
