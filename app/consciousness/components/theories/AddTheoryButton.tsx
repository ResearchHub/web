'use client';

import { Plus } from 'lucide-react';
import { cn } from '@/utils/styles';
import { useRfpTabs } from '../RfpTabs';

/** Opens the Theories tab with its box ready to type in. */
export function AddTheoryButton({ className }: { className?: string }) {
  const { startTheory } = useRfpTabs();
  return (
    <button
      type="button"
      onClick={startTheory}
      className={cn('o-btn o-btn-ghost h-12 text-[15px]', className)}
    >
      <Plus aria-hidden className="h-4 w-4" strokeWidth={2.2} />
      Add your theory
    </button>
  );
}
