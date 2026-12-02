'use client';

import { Landmark } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { PaymentIntentTarget } from '@/services/payment.service';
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

  // In the order bank wire forms ask: the bank, the account, who it's for, then amount and memo.
  const fields: CopyField[] = [
    { label: 'Routing number (ABA)', value: receivingBank.abaRoutingNumber },
    { label: 'Account number', value: beneficiary.accountNumber },
    { label: 'Account type', value: beneficiary.typeOfAccount },
    {
      label: 'Beneficiary',
      value: beneficiary.name,
      hint: 'The nonprofit that holds our fund.',
    },
    { label: 'Beneficiary address', value: beneficiary.address },
    { label: 'Bank', value: receivingBank.name },
    { label: 'Bank address', value: receivingBank.address },
    {
      label: 'Amount',
      value: formatUsd(totalUsd),
      // Amount fields take a plain number; "$" and "," can be refused.
      copyValue: totalUsd.toFixed(2),
      hint: 'Exactly this, so we can match it to your gift.',
    },
    {
      label: 'Memo',
      value: wireMemo(paymentTarget),
      hint: 'Paste it exactly. It sends the wire to our fund, for this research.',
    },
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
        {formatUsd(amountUsd)} and a {PAYMENT_FEES.wire}% platform fee of {formatUsd(feeUsd)}, to
        ResearchHub&apos;s 501(c)(3) fund. Your bank may charge a fee to send it.
      </GiftSummary>

      <ol className="space-y-6 text-sm text-gray-600">
        <GiftStep number={1} title="Send a domestic wire from your bank">
          <p className="mt-0.5">In your bank&apos;s app, online banking or at a branch.</p>
          <CopyFields fields={fields} />
        </GiftStep>

        <TalkToUsStep
          number={2}
          reason="Wiring from outside the US, or giving a larger gift? We'll help you set it up."
          onBook={onBookCall}
        />

        <GiftStep number={3} title="Tell us it's sent">
          <p className="mt-0.5">We add it to the total once it reaches our fund.</p>
        </GiftStep>
      </ol>

      <Button type="button" className="h-12 w-full text-base" onClick={onSent}>
        I’ve sent the wire
      </Button>
    </div>
  );
}
