'use client';

import { useEffect } from 'react';
import { CheckCircle2, Info, Loader2, X } from 'lucide-react';
import { cn } from '@/utils/styles';
import { formatPassDate } from './passFormat';
import { useRecruitingPass, type PassReturnNote } from './RecruitingPassContext';

/** How long the cancelled note stays before it goes by itself. */
const CANCELLED_NOTE_MS = 8000;

function noteText(note: PassReturnNote): string {
  switch (note.kind) {
    case 'cancelled':
      return 'Checkout cancelled. Nothing was charged.';
    case 'activating':
      return 'Payment received. Your pass is being activated.';
    case 'active': {
      const end = formatPassDate(note.expiresAt, true);
      return end
        ? `Payment received. Your pass is active, and renews on ${end}.`
        : 'Payment received. Your pass is active.';
    }
    case 'slow':
      return 'Payment received. Your pass can take a minute to activate: reload the page if it doesn’t show soon.';
  }
}

/**
 * A slim line under the top bar after coming back from Stripe's checkout.
 * Always the same live region, so each change of wording is announced.
 */
export function PassReturnBanner() {
  const { returnNote, dismissReturnNote } = useRecruitingPass();

  useEffect(() => {
    if (returnNote?.kind !== 'cancelled') return;
    const timer = setTimeout(dismissReturnNote, CANCELLED_NOTE_MS);
    return () => clearTimeout(timer);
  }, [returnNote, dismissReturnNote]);

  return (
    <div role="status" aria-live="polite" className="shrink-0">
      {returnNote && (
        <div
          className={cn(
            'flex items-center gap-2.5 border-b px-4 py-2 text-sm',
            returnNote.kind === 'cancelled'
              ? 'border-gray-200 bg-gray-50 text-gray-700'
              : returnNote.kind === 'active'
                ? 'border-green-200 bg-green-50 text-green-900'
                : 'border-primary-100 bg-primary-50 text-gray-800'
          )}
        >
          {returnNote.kind === 'activating' ? (
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin text-primary-600"
              aria-hidden="true"
            />
          ) : returnNote.kind === 'active' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          )}
          <p className="min-w-0 flex-1">{noteText(returnNote)}</p>
          <button
            type="button"
            onClick={dismissReturnNote}
            aria-label="Dismiss"
            className="-mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-black/5 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
