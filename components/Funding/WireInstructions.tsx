'use client';

import { useState } from 'react';
import { Eye, Landmark } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { PaymentIntentTarget } from '@/services/payment.service';
import { CallCard, CopyFields, GiftSummary, type CopyField } from './GiftSteps';
import { PAYMENT_FEES, WIRE_TRANSFER, wireMemo } from './lib/constants';

const formatUsd = (usd: number) =>
  usd.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

interface WireInstructionsProps {
  /** The gift in USD, before the platform fee */
  amountUsd: number;
  paymentTarget: PaymentIntentTarget;
  /** Called when the donor reveals the bank details */
  onReveal?: () => void;
  /** Called when the donor says the wire is sent */
  onSent: () => void;
  /** Called when the donor opens the booking page for a call */
  onBookCall?: () => void;
}

/**
 * Two ways to give by wire: reveal our bank details and send it, or talk to us first. Nothing
 * is recorded here: staff credit the gift by hand once the wire reaches our fund, finding what
 * it funds from the memo.
 */
export function WireInstructions({
  amountUsd,
  paymentTarget,
  onReveal,
  onSent,
  onBookCall,
}: Readonly<WireInstructionsProps>) {
  const { beneficiary, receivingBank } = WIRE_TRANSFER;
  const feeUsd = amountUsd * (PAYMENT_FEES.wire / 100);
  const totalUsd = amountUsd + feeUsd;
  const [isRevealed, setIsRevealed] = useState(false);

  // In the order domestic wire forms ask: the bank, the account, who it's for, amount and memo.
  const fields: CopyField[] = [
    { label: 'Routing number (ABA)', value: receivingBank.abaRoutingNumber },
    { label: 'Account number', value: beneficiary.accountNumber },
    { label: 'Account type', value: beneficiary.typeOfAccount },
    { label: 'Beneficiary', value: beneficiary.name, hint: 'The nonprofit that holds our fund.' },
    { label: 'Beneficiary address', value: beneficiary.address },
    { label: 'Bank', value: receivingBank.name },
    { label: 'Bank address', value: receivingBank.address },
    // Amount fields take a plain number; "$" and "," can be refused.
    { label: 'Amount', value: formatUsd(totalUsd), copyValue: totalUsd.toFixed(2) },
    {
      label: 'Memo',
      value: wireMemo(paymentTarget),
      hint: 'Paste it exactly, so the wire reaches our fund.',
    },
  ];

  return (
    <div className="space-y-6 text-sm text-gray-600">
      <GiftSummary
        icon={
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-white">
            <Landmark className="h-6 w-6 text-gray-600" aria-hidden="true" />
          </span>
        }
        title={`${formatUsd(totalUsd)} by wire`}
      >
        To ResearchHub&apos;s 501(c)(3) fund, with a {formatUsd(feeUsd)} platform fee (
        {PAYMENT_FEES.wire}%).
      </GiftSummary>

      <section>
        <p className="font-medium text-gray-900">Send a domestic wire from your bank</p>
        {isRevealed ? (
          <>
            <CopyFields fields={fields} />
            <Button type="button" className="mt-4 h-12 w-full text-base" onClick={onSent}>
              I’ve sent the wire
            </Button>
            <p className="mt-2 text-center text-xs text-gray-500">
              We add it to the total once it reaches our fund.
            </p>
          </>
        ) : (
          <Button
            type="button"
            className="mt-3 h-12 w-full gap-2 text-base"
            onClick={() => {
              setIsRevealed(true);
              onReveal?.();
            }}
          >
            <Eye className="h-5 w-5" aria-hidden="true" />
            Reveal details
          </Button>
        )}
      </section>

      <div className="flex items-center gap-3 text-xs font-medium text-gray-400">
        <span className="h-px flex-1 bg-gray-200" aria-hidden="true" />
        OR
        <span className="h-px flex-1 bg-gray-200" aria-hidden="true" />
      </div>

      <section>
        <p className="font-medium text-gray-900">Talk to us</p>
        <p className="mt-0.5">
          Wiring from outside the US, or giving a larger gift? We&apos;ll help you set it up.
        </p>
        <CallCard onBook={onBookCall} />
      </section>
    </div>
  );
}
