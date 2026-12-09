'use client';

import type { ReactNode, Ref } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/styles';

/** A quiet row of sort buttons, the picked one on a grey chip. */
export function SortButtons<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly { readonly key: K; readonly label: string }[];
  readonly value: K;
  readonly onChange: (key: K) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="-ml-2 flex flex-wrap items-center gap-0.5 tablet:!ml-0"
    >
      {options.map(({ key, label: optionLabel }) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={cn(
            'rounded-md px-2 py-1 text-[13px] font-medium transition-colors',
            value === key ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:text-gray-900'
          )}
        >
          {optionLabel}
        </button>
      ))}
    </div>
  );
}

/**
 * A list's heading: a bold title on a black rule as wide as the list, and the
 * list's sort buttons, if any, on the right (under the title on phones). An
 * `h2` unless it heads the page.
 */
export function ListHeading({
  id,
  title,
  sorts,
  level = 'h2',
  headingRef,
}: {
  readonly id: string;
  readonly title: string;
  readonly sorts?: ReactNode;
  readonly level?: 'h1' | 'h2';
  readonly headingRef?: Ref<HTMLHeadingElement>;
}) {
  const Heading = level;
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-gray-900 pb-4">
      <Heading
        ref={headingRef}
        id={id}
        className="min-w-0 text-[26px] font-semibold leading-tight tracking-[-0.025em] text-gray-900 tablet:!text-[30px]"
      >
        {title}
      </Heading>
      {sorts}
    </div>
  );
}

/** Loads a list's next page under its cards; gone once there is no more. */
export function ShowMoreButton({
  hasMore,
  isLoadingMore,
  onClick,
}: {
  readonly hasMore: boolean;
  readonly isLoadingMore: boolean;
  readonly onClick: () => void;
}) {
  if (!hasMore) return null;
  return (
    <div className="mt-[18px] flex justify-center">
      <Button
        variant="outlined"
        size="md"
        onClick={onClick}
        disabled={isLoadingMore}
        className="min-w-[140px] gap-1.5"
      >
        {isLoadingMore && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {isLoadingMore ? 'Loading' : 'Show more'}
      </Button>
    </div>
  );
}
