'use client';

import { Button } from '@/components/ui/Button';

interface DidNotLoadProps {
  /** What is missing, as the start of a sentence: "The text". */
  readonly what: string;
  readonly onRetry: () => void;
}

/** In place of one part of a page that failed to load, while the rest still works. */
export function DidNotLoad({ what, onRetry }: DidNotLoadProps) {
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <p className="text-gray-500">{what} didn’t load.</p>
      <Button variant="outlined" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
