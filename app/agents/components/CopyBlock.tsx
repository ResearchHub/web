'use client';

import { Check, Copy } from 'lucide-react';
import { cn } from '@/utils/styles';
import { useCopy } from './useCopy';

interface CopyBlockProps {
  value: string;
  className?: string;
}

/** A command, URL or config to paste into an agent, with a button that copies it. */
export function CopyBlock({ value, className }: Readonly<CopyBlockProps>) {
  const { copied, copy } = useCopy();

  return (
    <div
      className={cn(
        'relative rounded-lg border border-gray-200 bg-gray-50 py-3 pl-4 pr-12',
        className
      )}
    >
      <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-gray-800">
        {value}
      </pre>
      <button
        type="button"
        onClick={() => copy(value)}
        aria-label="Copy"
        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-200/60 hover:text-gray-700"
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}
