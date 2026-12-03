'use client';

import { ArrowUpRight, Loader2 } from 'lucide-react';
import { useEndaoment } from '@/contexts/EndaomentContext';
import { useDisconnectEndaoment } from '@/components/Endaoment/lib/hooks/useDisconnectEndaoment';
import { cn } from '@/utils/styles';
import { MethodRadio } from './MethodRadio';

const formatUsd = (usd: number) =>
  `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * What paying from Endaoment needs next, under its row in the fund panel: a line on signing in
 * there before connecting, then the funds to pay from once connected, each with its balance.
 */
export function EndaomentPayFrom({
  selectedFundId,
  onSelectFund,
  requiredUsd,
}: Readonly<{
  selectedFundId: string | null;
  onSelectFund: (fundId: string) => void;
  /** What the gift costs with fees; a fund holding less can't pay it. */
  requiredUsd: number;
}>) {
  const { connected, isLoading, funds, isFundsLoading } = useEndaoment();
  const { disconnect, isDisconnecting } = useDisconnectEndaoment();

  if (isLoading || (connected && isFundsLoading && funds.length === 0)) {
    return (
      <p className="flex items-center gap-2 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        {isLoading ? 'Checking your Endaoment account…' : 'Loading your funds…'}
      </p>
    );
  }

  if (!connected) {
    return (
      <p className="text-sm leading-5 text-gray-600">
        Sign in to Endaoment and you&apos;ll come back here to pick the fund to pay from, with your
        amount kept.
      </p>
    );
  }

  return (
    <div>
      {funds.length === 0 ? (
        <p className="text-sm leading-5 text-gray-600">
          There are no funds on this Endaoment account yet.{' '}
          <a
            href="https://app.endaoment.org"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-medium text-primary-600 hover:text-primary-700"
          >
            Open Endaoment
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </p>
      ) : (
        <div role="radiogroup" aria-label="Endaoment fund to pay from">
          <p className="text-xs font-medium text-gray-500">Pay from</p>
          <div className="mt-1 divide-y divide-gray-200 overflow-hidden rounded-lg border border-gray-200 bg-white">
            {funds.map((fund) => {
              const balanceUsd = parseFloat(fund.usdcBalance) || 0;
              const isShort = balanceUsd < requiredUsd;
              const isSelected = fund.id === selectedFundId;
              return (
                <button
                  key={fund.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onSelectFund(fund.id)}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
                >
                  <MethodRadio checked={isSelected} size="sm" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium text-gray-900">{fund.name}</span>
                    {/* Like the payment rows: the balance shows on the picked fund only. */}
                    {isSelected && (
                      <span className={cn('text-xs', isShort ? 'text-amber-700' : 'text-gray-500')}>
                        Balance: {formatUsd(balanceUsd)}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <p className="mt-3 text-xs text-gray-500">
        Connected to Endaoment ·{' '}
        <button
          type="button"
          onClick={disconnect}
          disabled={isDisconnecting}
          className="font-medium text-gray-500 hover:text-gray-700 hover:underline disabled:opacity-50"
        >
          {isDisconnecting ? 'Disconnecting…' : 'Disconnect'}
        </button>
      </p>
    </div>
  );
}
