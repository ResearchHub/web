'use client';

import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button, buttonVariants } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import type { DafGrant } from '@/types/dafGrant';
import { DafProviderLogo } from './DafProviderPicker';
import {
  CopyFields,
  GiftStep,
  GiftSummary,
  TalkToUsAlternative,
  type CopyField,
} from './GiftSteps';
import { DAF_GRANT_PAYEE, DAF_SPONSORS } from './lib/constants';

interface DafGrantInstructionsProps {
  grant: DafGrant;
  isConfirming: boolean;
  error: string | null;
  onConfirm: () => void;
  /** Called when the donor opens the booking page for a call */
  onBookCall?: () => void;
}

/**
 * How to recommend the grant at the donor's own DAF sponsor, in the order they'll do it: open
 * the sponsor, fill in its grant form from the fields here, then say it's on its way. Or talk
 * to us instead.
 */
export function DafGrantInstructions({
  grant,
  isConfirming,
  error,
  onConfirm,
  onBookCall,
}: Readonly<DafGrantInstructionsProps>) {
  const sponsor = DAF_SPONSORS[grant.sponsor];
  const grantAmount = (grant.amountCents + grant.feeCents) / 100;
  const grantUsd = grantAmount.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  // Until the donor has opened their DAF, opening it is the step to take, so it's the main button.
  const [hasOpenedSponsor, setHasOpenedSponsor] = useState(!sponsor.url);

  // In the order DAF grant forms ask: find the charity, check its name, the amount, the purpose.
  const fields: CopyField[] = [
    { label: 'EIN', value: DAF_GRANT_PAYEE.ein, hint: 'Search for the charity with it.' },
    {
      label: 'Charity',
      value: DAF_GRANT_PAYEE.name,
      hint: 'The nonprofit that holds our fund. Your DAF lists it by this name.',
    },
    {
      label: 'Amount',
      value: grantUsd,
      // Amount fields take a plain number; "$" and "," can be refused.
      copyValue: grantAmount.toFixed(2),
      hint: 'Exactly this, so we can match it to your gift.',
    },
    {
      label: 'Grant purpose',
      value: grant.grantPurpose,
      hint: 'Paste it exactly. It sends the grant to our fund, for this research.',
    },
  ];

  return (
    <div className="space-y-6">
      <GiftSummary
        icon={<DafProviderLogo provider={grant.sponsor} className="h-10 w-10" />}
        title={`${grantUsd} from ${sponsor.url ? sponsor.name : 'your DAF'}`}
      >
        It goes to ResearchHub&apos;s 501(c)(3) fund.
      </GiftSummary>

      <ol className="space-y-6 text-sm text-gray-600">
        <GiftStep
          number={1}
          title={sponsor.url ? `Open ${sponsor.name}` : 'Open your DAF provider'}
        >
          <p className="mt-0.5">Sign in and start a new grant. Keep this page open.</p>
          {sponsor.url && (
            <a
              href={sponsor.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setHasOpenedSponsor(true)}
              className={cn(
                buttonVariants({ variant: hasOpenedSponsor ? 'outlined' : 'default' }),
                'mt-3 h-11 w-full gap-1.5'
              )}
            >
              Open {sponsor.name}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </GiftStep>

        <GiftStep number={2} title="Fill in the grant">
          <CopyFields fields={fields} />
        </GiftStep>
      </ol>

      {error && <Alert variant="error">{error}</Alert>}

      <div className="space-y-2">
        <Button
          type="button"
          variant={hasOpenedSponsor ? 'default' : 'outlined'}
          disabled={isConfirming}
          className="h-12 w-full text-base"
          onClick={onConfirm}
        >
          {isConfirming ? 'Saving...' : 'I’ve recommended the grant'}
        </Button>
        <p className="text-center text-xs text-gray-500">
          We add it to the total once it reaches our fund, usually in 1–3 weeks.
        </p>
      </div>

      <TalkToUsAlternative
        reason="Questions about your grant, or giving more? We're glad to walk you through it."
        onBook={onBookCall}
      />
    </div>
  );
}
