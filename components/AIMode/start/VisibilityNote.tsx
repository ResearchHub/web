import { Lock } from 'lucide-react';
import { cn } from '@/utils/styles';

interface VisibilityNoteProps {
  readonly className?: string;
}

/**
 * For a researcher, under the composer: one quiet line on who will see the
 * proposal, decided when it is submitted.
 */
export function VisibilityNote({ className }: VisibilityNoteProps) {
  return (
    <p className={cn('flex items-start gap-2 pl-1 text-sm text-gray-600', className)}>
      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
      You choose who sees it when you submit: public, or only the funder.
    </p>
  );
}
