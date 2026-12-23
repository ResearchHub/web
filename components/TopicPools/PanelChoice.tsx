'use client';

import { useRef, useState } from 'react';
import { cn } from '@/utils/styles';
import { formatUsd } from './format';

/** The blue panel money goes in through, on a question's page and on a pool's. */
export const PANEL = 'flex flex-col gap-5 rounded-3xl bg-primary-500 p-6 text-white tablet:!p-8';

export const PANEL_BUTTON = {
  base: 'flex min-h-14 w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-white text-[18px] font-semibold transition-colors disabled:opacity-70',
  filled: 'bg-white text-primary-700 hover:bg-primary-50',
  hollow: 'text-white hover:bg-white/10',
};

/** Set amounts to pick from, or any other typed in. Zero while none is. */
export function AmountChoice({
  amounts,
  value,
  onChange,
}: {
  readonly amounts: readonly number[];
  readonly value: number;
  readonly onChange: (value: number) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  const before = useRef(value);
  return (
    <div role="group" aria-label="Amount" className="flex gap-1 mobile:!gap-1.5">
      {amounts.map((amount) => {
        const on = typed === null && value === amount;
        return (
          <button
            key={amount}
            type="button"
            aria-pressed={on}
            onClick={() => {
              setTyped(null);
              onChange(amount);
            }}
            className={cn(
              'h-12 min-w-0 flex-1 rounded-xl border-2 border-white text-[15px] mobile:!text-[16px] font-semibold transition-colors',
              on ? 'bg-white text-primary-700' : 'hover:bg-white/10'
            )}
          >
            {formatUsd(amount)}
          </button>
        );
      })}
      <label
        className={cn(
          'flex h-12 min-w-0 flex-[1.45] items-center justify-center rounded-xl border-2 border-white px-2 text-[15px] mobile:!text-[16px] font-semibold transition-colors focus-within:ring-2 focus-within:ring-white/60',
          typed !== null && 'bg-white text-primary-700'
        )}
      >
        {typed !== null && '$'}
        <input
          type="text"
          inputMode="numeric"
          aria-label="Other amount in dollars"
          placeholder="Other"
          value={typed ?? ''}
          onFocus={() => {
            if (typed !== null) return;
            before.current = value;
            setTyped('');
            onChange(0);
          }}
          onBlur={() => {
            if (typed !== '') return;
            setTyped(null);
            onChange(before.current);
          }}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '').slice(0, 6);
            setTyped(digits);
            onChange(Number(digits));
          }}
          className={cn(
            'w-full min-w-0 border-0 bg-transparent p-0 font-semibold tabular-nums outline-none focus:ring-0',
            typed === null
              ? 'cursor-pointer text-center placeholder:text-white'
              : 'placeholder:text-transparent'
          )}
        />
      </label>
    </div>
  );
}
