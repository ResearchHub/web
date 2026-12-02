'use client';

import { useState } from 'react';
import { Check, Landmark, Search } from 'lucide-react';
import { Input } from '@/components/ui/form/Input';
import { cn } from '@/utils/styles';
import {
  DAF_PROVIDERS,
  DAF_SPONSORS,
  HIDDEN_PAYMENT_METHODS,
  dafProviderPaymentMethod,
  type DafProvider,
} from './lib/constants';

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

/** The DAFs a donor can pick, in the order they're listed: Endaoment, then the sponsors. */
export const VISIBLE_DAF_PROVIDERS = DAF_PROVIDERS.filter(
  (provider) => !HIDDEN_PAYMENT_METHODS.includes(dafProviderPaymentMethod(provider))
);

interface DafProviderPickerProps {
  selected: DafProvider | null;
  onSelect: (provider: DafProvider) => void;
}

/**
 * The "Choose your DAF" screen: every DAF the donor can give from, one row each, with a search
 * above. It fills its screen, so the list scrolls with the page rather than inside a box.
 */
export function DafProviderPicker({ selected, onSelect }: Readonly<DafProviderPickerProps>) {
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  // "Another provider" stays in every search: it's the way through for a DAF we don't list.
  const providers = VISIBLE_DAF_PROVIDERS.filter(
    (provider) =>
      !needle || provider === 'OTHER' || dafProviderName(provider).toLowerCase().includes(needle)
  );

  return (
    <div className="space-y-3">
      <Input
        type="search"
        aria-label="Search DAFs"
        placeholder="Search DAFs"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        icon={<Search className="h-4 w-4 text-gray-400" aria-hidden="true" />}
      />
      <div
        role="radiogroup"
        aria-label="Your DAF"
        className="isolate overflow-hidden rounded-xl border border-gray-200 divide-y divide-gray-200"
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
