'use client';

import { useState } from 'react';
import { ChevronDown, Landmark } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { PaymentIntentTarget } from '@/services/payment.service';
import { cn } from '@/utils/styles';
import { CopyFields, GiftStep, GiftSummary, TalkToUsStep, type CopyField } from './GiftSteps';
import { PAYMENT_FEES, WIRE_TRANSFER, wireMemo } from './lib/constants';

const formatUsd = (usd: number) =>
  usd.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

interface WireInstructionsProps {
  /** The gift in USD, before the platform fee */
  amountUsd: number;
  paymentTarget: PaymentIntentTarget;
  /** Called when the donor says the wire is sent */
  onSent: () => void;
  /** Called when the donor opens the booking page for a call */
  onBookCall?: () => void;
}

/**
 * How to wire a gift from the donor's bank. Nothing is recorded here: staff credit the gift by
 * hand once the wire reaches our fund, finding what it funds from the memo.
 */
export function WireInstructions({
  amountUsd,
  paymentTarget,
  onSent,
  onBookCall,
}: Readonly<WireInstructionsProps>) {
  const { beneficiary, receivingBank } = WIRE_TRANSFER;
  const feeUsd = amountUsd * (PAYMENT_FEES.wire / 100);
  const totalUsd = amountUsd + feeUsd;
  const [showsMoreFields, setShowsMoreFields] = useState(false);

  // What every domestic wire form asks for, in its order.
  const fields: CopyField[] = [
    { label: 'Routing number (ABA)', value: receivingBank.abaRoutingNumber },
    { label: 'Account number', value: beneficiary.accountNumber },
    { label: 'Beneficiary', value: beneficiary.name, hint: 'The nonprofit that holds our fund.' },
    // Amount fields take a plain number; "$" and "," can be refused.
    { label: 'Amount', value: formatUsd(totalUsd), copyValue: totalUsd.toFixed(2) },
    {
      label: 'Memo',
      value: wireMemo(paymentTarget),
      hint: 'Paste it exactly, so the wire reaches our fund.',
    },
  ];
  // Most banks fill in the bank from the routing number; some ask for the rest.
  const moreFields: CopyField[] = [
    { label: 'Account type', value: beneficiary.typeOfAccount },
    { label: 'Beneficiary address', value: beneficiary.address },
    { label: 'Bank', value: receivingBank.name },
    { label: 'Bank address', value: receivingBank.address },
  ];

  return (
    <div className="space-y-6">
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

      <ol className="space-y-6 text-sm text-gray-600">
        <GiftStep number={1} title="Send a domestic wire from your bank">
          <CopyFields fields={fields} />
          <button
            type="button"
            aria-expanded={showsMoreFields}
            className="mt-2 flex items-center gap-1 text-sm font-medium text-gray-700 hover:text-gray-900"
            onClick={() => setShowsMoreFields((shows) => !shows)}
          >
            If your bank asks for more
            <ChevronDown
              className={cn('h-4 w-4 transition-transform', showsMoreFields && 'rotate-180')}
              aria-hidden="true"
            />
          </button>
          {showsMoreFields && <CopyFields fields={moreFields} />}
        </GiftStep>

        <TalkToUsStep
          number={2}
          reason="Wiring from outside the US, or giving a larger gift? We'll help you set it up."
          onBook={onBookCall}
        />
      </ol>

      <div className="space-y-2">
        <Button type="button" className="h-12 w-full text-base" onClick={onSent}>
          I’ve sent the wire
        </Button>
        <p className="text-center text-xs text-gray-500">
          We add it to the total once it reaches our fund.
        </p>
      </div>
    </div>
  );
}
