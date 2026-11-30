'use client';

import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import { useRecruitingPass } from './RecruitingPassContext';

/**
 * "See the pass": the one way to the pass wherever a free account meets a
 * limit (a locked control, the composer, the list, a new search). It opens
 * the upgrade dialog.
 */
export function PassOfferLink({ className }: { readonly className?: string }) {
  const { openUpgrade } = useRecruitingPass();
  return (
    <button
      type="button"
      onClick={openUpgrade}
      className={cn(
        'rounded font-medium text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        className
      )}
    >
      See the pass
    </button>
  );
}

/** The same offer as a button, for a notice that stands on its own (a list row, the start screen). */
export function PassOfferButton({ className }: { readonly className?: string }) {
  const { openUpgrade } = useRecruitingPass();
  return (
    <Button
      variant="outlined"
      size="sm"
      onClick={openUpgrade}
      className={cn('shrink-0', className)}
    >
      See the pass
    </Button>
  );
}
