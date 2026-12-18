'use client';

import { PAYMENT_METHOD_LOOKS } from '@/components/Funding/PaymentMethods';
import { cn } from '@/utils/styles';

const SHOWN = ['credit_card', 'daf', 'wire'] as const;

/**
 * A picture of the Fund panel's payment step, with "Donor-advised fund" chosen. The rows read as
 * the real panel's do. Not interactive.
 */
export function FundPanelMock({ amount }: { readonly amount: string }) {
  return (
    <div aria-hidden="true" className="flex w-full flex-col gap-2.5 bg-white p-4 shadow-sm">
      <span className="text-xs text-gray-500">Amount</span>
      <span className="font-mono text-[26px] font-semibold tabular-nums text-navy">{amount}</span>
      <span className="mt-1 text-xs text-gray-500">Pay with</span>
      {SHOWN.map((method) => {
        const chosen = method === 'daf';
        const look = PAYMENT_METHOD_LOOKS[method];
        return (
          <div
            key={method}
            className={cn(
              'flex items-center gap-2.5 border px-2.5 py-2',
              chosen ? 'border-primary-500 bg-primary-50' : 'border-gray-200'
            )}
          >
            <span
              className={cn(
                'h-3.5 w-3.5 shrink-0 rounded-full',
                chosen ? 'border-4 border-primary-500' : 'border-[1.5px] border-gray-300'
              )}
            />
            <span className="flex min-w-0 flex-col">
              <span className="text-[13px] font-semibold text-navy">{look.title}</span>
              <span className="truncate text-[11px] text-gray-500">{look.description}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
