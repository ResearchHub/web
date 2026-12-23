'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { announcePayment } from '@/hooks/useTopicPools';
import { transformFundingPool } from '@/types/grant';

const ContributeModal = dynamic(
  () =>
    import('@/components/modals/ContributeToFundraiseModal').then(
      (module) => module.ContributeToFundraiseModal
    ),
  { ssr: false }
);

interface Payment {
  /** The pot the money goes into: a question's, or a whole pool's. */
  fundingPoolId: number;
  amountUsd: number;
  heading: string;
  title: string;
  /** What the money does, under the amount. */
  note: string;
  success: string;
  onPaid?: () => void;
}

const PoolCheckoutContext = createContext<((payment: Payment) => void) | null>(null);

/** Opens the checkout: card, funding credits or RSC, with the fees shown before paying. */
export function usePoolCheckout() {
  const pay = useContext(PoolCheckoutContext);
  if (!pay) throw new Error('usePoolCheckout must be used within PoolCheckoutProvider');
  return pay;
}

/** One checkout for every button around it that takes money for a pool. */
export function PoolCheckoutProvider({ children }: { readonly children: ReactNode }) {
  const [payment, setPayment] = useState<Payment | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const pay = useCallback((next: Payment) => {
    setPayment(next);
    setIsOpen(true);
  }, []);

  // The checkout only needs to know which pot to pay into. It takes no donor-advised funds.
  const fundingPoolId = payment?.fundingPoolId;
  const fundingPool = useMemo(
    () => transformFundingPool({ id: fundingPoolId, status: 'OPEN', accepts_daf: false }),
    [fundingPoolId]
  );

  return (
    <PoolCheckoutContext.Provider value={pay}>
      {children}
      {payment && (
        <ContributeModal
          key={fundingPoolId}
          mode="fundingPool"
          fundingPool={fundingPool}
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          initialAmountUsd={payment.amountUsd}
          headerTitle={payment.heading}
          headerSubtitle={payment.title}
          poolNote={payment.note}
          successMessage={payment.success}
          onContributeSuccess={() => {
            announcePayment();
            payment.onPaid?.();
          }}
        />
      )}
    </PoolCheckoutContext.Provider>
  );
}
