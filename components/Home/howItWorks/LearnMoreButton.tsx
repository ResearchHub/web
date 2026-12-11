'use client';

import { ArrowRight } from 'lucide-react';
import { openWelcome } from '@/components/modals/Welcome/openWelcome';

/** Opens the welcome card's walkthrough of the process, beside its heading. */
export function LearnMoreButton() {
  return (
    <button
      type="button"
      onClick={openWelcome}
      className="inline-flex items-center gap-1 rounded text-[13px] font-medium text-primary-600 transition-colors hover:text-primary-700"
    >
      Learn more
      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
}
