'use client';

import { Plus } from 'lucide-react';
import { useRfpTabs } from '@/components/RfpLanding/tabs/RfpTabsContext';
import { cn } from '@/utils/styles';
import { THEORIES_COPY } from '../data/content';

/** Opens the Theories tab with its box ready to type in. */
export function AddTheoryButton({ className }: { className?: string }) {
  const { startDiscussion } = useRfpTabs();
  return (
    <button
      type="button"
      onClick={startDiscussion}
      className={cn('o-btn o-btn-ghost h-12 text-[15px]', className)}
    >
      <Plus aria-hidden className="h-4 w-4" strokeWidth={2.2} />
      {THEORIES_COPY.start}
    </button>
  );
}
