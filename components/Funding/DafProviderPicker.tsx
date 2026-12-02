'use client';

import { useId } from 'react';
import { Check, Landmark } from 'lucide-react';
import { cn } from '@/utils/styles';
import { DAF_SPONSORS, type DafProvider } from './lib/constants';

const ENDAOMENT = { name: 'Endaoment', logo: '/logos/endaoment_color.svg' } as const;

export function dafProviderName(provider: DafProvider): string {
  return provider === 'ENDAOMENT' ? ENDAOMENT.name : DAF_SPONSORS[provider].name;
}

/** The DAF's square logo, or a bank icon for one we have no logo for. */
export function DafProviderLogo({
  provider,
  className,
}: Readonly<{ provider: DafProvider; className?: string }>) {
  const logo = provider === 'ENDAOMENT' ? ENDAOMENT.logo : DAF_SPONSORS[provider].logo;
  if (!logo) return <Landmark className={cn('shrink-0 p-0.5 text-gray-400', className)} />;
  return <img src={logo} alt="" className={cn('shrink-0 rounded-md object-contain', className)} />;
}

interface DafProviderPickerProps {
  providers: DafProvider[];
  selected: DafProvider | null;
  onSelect: (provider: DafProvider) => void;
}

/** Every DAF the donor can give from, one row each, in `providers` order. */
export function DafProviderPicker({
  providers,
  selected,
  onSelect,
}: Readonly<DafProviderPickerProps>) {
  const labelId = useId();
  return (
    <div>
      <p id={labelId} className="text-sm font-medium text-gray-700">
        Where is your DAF?
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        // About six rows show; the cut-off row tells the list scrolls.
        className="isolate mt-2 max-h-[25rem] overflow-y-auto rounded-xl border border-gray-200 divide-y divide-gray-200"
      >
        {providers.map((provider) => {
          const isSelected = provider === selected;
          return (
            <button
              key={provider}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(provider)}
              className={cn(
                'flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors',
                // 11px is the list's 12px corner inside its 1px border.
                'first:rounded-t-[11px] last:rounded-b-[11px]',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500',
                isSelected ? 'bg-primary-50' : 'bg-white hover:bg-primary-50'
              )}
            >
              <DafProviderLogo provider={provider} className="h-10 w-10" />
              <span className="min-w-0 flex-1 text-sm font-medium text-gray-900">
                {dafProviderName(provider)}
              </span>
              {isSelected && <Check className="h-5 w-5 shrink-0 text-primary-600" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
