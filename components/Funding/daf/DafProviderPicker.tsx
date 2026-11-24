'use client';

import { Check } from 'lucide-react';
import { cn } from '@/utils/styles';
import type { DafProviderChoice } from '@/types/dafPledge';
import { DAF_PROVIDERS } from './dafProviders';

interface DafProviderPickerProps {
  selected: DafProviderChoice | null;
  onSelect: (provider: DafProviderChoice) => void;
  /** The grant the donor would recommend, to flag a provider's minimum. */
  grantAmountUsd: number;
}

/** "Where is your DAF?": one tile per provider, Endaoment's connect flow among them. */
export function DafProviderPicker({ selected, onSelect, grantAmountUsd }: DafProviderPickerProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium text-gray-900">Where is your DAF?</legend>
      <div className="grid grid-cols-1 gap-2 mobile:grid-cols-2">
        {DAF_PROVIDERS.map((provider) => {
          const isSelected = selected === provider.id;
          const isUnderMinimum =
            provider.minimumGrantUsd != null && grantAmountUsd < provider.minimumGrantUsd;
          return (
            <button
              key={provider.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(provider.id)}
              className={cn(
                'flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                isSelected
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 bg-white hover:bg-gray-50'
              )}
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 flex-none items-center justify-center rounded-lg text-[11px] font-bold text-white"
                style={{ backgroundColor: provider.color }}
              >
                {provider.mono}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium text-gray-900">{provider.name}</span>
                <span
                  className={cn(
                    'truncate text-xs',
                    isUnderMinimum ? 'text-red-600' : 'text-gray-500'
                  )}
                >
                  {provider.note}
                </span>
              </span>
              {isSelected && <Check className="h-4 w-4 flex-none text-primary-600" />}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
