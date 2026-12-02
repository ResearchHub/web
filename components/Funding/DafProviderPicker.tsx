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

function providerDescription(provider: DafProvider, endaomentDescription: string): string {
  if (provider === 'ENDAOMENT') return endaomentDescription;
  if (provider === 'OTHER') return 'Recommend a grant from any DAF';
  const { minimumGrantUsd } = DAF_SPONSORS[provider];
  return minimumGrantUsd ? `$${minimumGrantUsd} minimum grant` : 'Recommend a grant';
}

interface DafProviderPickerProps {
  providers: DafProvider[];
  selected: DafProvider | null;
  onSelect: (provider: DafProvider) => void;
  /** The Endaoment row's second line: how to pay with it, or the fund's balance. */
  endaomentDescription: string;
}

/** Every DAF the donor can give from, one row each, in `providers` order. */
export function DafProviderPicker({
  providers,
  selected,
  onSelect,
  endaomentDescription,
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
        className="mt-2 max-h-[22rem] overflow-y-auto rounded-xl border border-gray-200 divide-y divide-gray-200"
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
                'focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500',
                isSelected ? 'bg-primary-50' : 'bg-white hover:bg-primary-50'
              )}
            >
              <DafProviderLogo provider={provider} className="h-8 w-8" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium leading-tight text-gray-900">
                  {dafProviderName(provider)}
                </span>
                <span className="block text-xs text-gray-500">
                  {providerDescription(provider, endaomentDescription)}
                </span>
              </span>
              {isSelected && <Check className="h-4 w-4 shrink-0 text-primary-600" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
