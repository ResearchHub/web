'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Alert } from '@/components/ui/Alert';
import { Button, buttonVariants } from '@/components/ui/Button';
import { cn } from '@/utils/styles';
import type { DafGrant } from '@/types/dafGrant';
import { DafProviderLogo } from './DafProviderPicker';
import { DAF_GRANT_PAYEE, DAF_SPONSORS } from './lib/constants';

interface DafGrantInstructionsProps {
  grant: DafGrant;
  isConfirming: boolean;
  error: string | null;
  onConfirm: () => void;
}

/** How long a copy button shows its check. */
const COPIED_MS = 2000;

function StepNumber({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-700">
      {children}
    </span>
  );
}

/**
 * How to recommend the grant at the donor's own DAF sponsor, in the order they'll do it: open
 * the sponsor, fill in its grant form from the fields here, then say it's on its way.
 */
export function DafGrantInstructions({
  grant,
  isConfirming,
  error,
  onConfirm,
}: Readonly<DafGrantInstructionsProps>) {
  const sponsor = DAF_SPONSORS[grant.sponsor];
  const grantAmount = (grant.amountCents + grant.feeCents) / 100;
  const grantUsd = grantAmount.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  // Until the donor has opened their DAF, opening it is the step to take, so it's the main button.
  const [hasOpenedSponsor, setHasOpenedSponsor] = useState(!sponsor.url);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!copiedLabel) return;
    const timer = window.setTimeout(() => setCopiedLabel(null), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copiedLabel]);

  // In the order DAF grant forms ask: find the charity, check its name, the amount, the purpose.
  const fields = [
    { label: 'EIN', value: DAF_GRANT_PAYEE.ein, hint: 'Search for the charity with it.' },
    { label: 'Charity', value: DAF_GRANT_PAYEE.name },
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
      hint: 'Paste it exactly. It tells Endaoment the grant is for this research.',
    },
  ];

  const copyField = (label: string, value: string) =>
    navigator.clipboard.writeText(value).then(
      () => setCopiedLabel(label),
      () => toast.error("Couldn't copy. Select the text and copy it instead.")
    );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
        <DafProviderLogo provider={grant.sponsor} className="h-10 w-10" />
        <div className="min-w-0">
          <p className="font-semibold text-gray-900">
            {grantUsd} from {sponsor.url ? sponsor.name : 'your DAF'}
          </p>
          <p className="text-xs text-gray-600">
            It goes to {DAF_GRANT_PAYEE.name}, the nonprofit that holds the ResearchHub Charitable
            Fund.
          </p>
        </div>
      </div>

      <ol className="space-y-6 text-sm text-gray-600">
        <li className="flex gap-3">
          <StepNumber>1</StepNumber>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-gray-900">
              {sponsor.url ? `Open ${sponsor.name}` : 'Open your DAF provider'}
            </p>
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
          </div>
        </li>

        <li className="flex gap-3">
          <StepNumber>2</StepNumber>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-gray-900">Fill in the grant</p>
            <dl className="mt-3 space-y-2">
              {fields.map(({ label, value, copyValue, hint }) => {
                const isCopied = copiedLabel === label;
                return (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <dt className="text-xs text-gray-500">{label}</dt>
                      <dd className="break-words font-medium text-gray-900">{value}</dd>
                      {hint && <dd className="mt-0.5 text-xs text-gray-500">{hint}</dd>}
                    </div>
                    <Button
                      type="button"
                      variant="outlined"
                      size="sm"
                      aria-label={isCopied ? `${label} copied` : `Copy ${label}`}
                      className={cn('h-8 shrink-0 gap-1 px-2.5', isCopied && 'text-green-700')}
                      onClick={() => copyField(label, copyValue ?? value)}
                    >
                      {isCopied ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                      {isCopied ? 'Copied' : 'Copy'}
                    </Button>
                  </div>
                );
              })}
            </dl>
          </div>
        </li>

        <li className="flex gap-3">
          <StepNumber>3</StepNumber>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-gray-900">Tell us it&apos;s on its way</p>
            <p className="mt-0.5">
              It&apos;s added to the total once Endaoment receives it, usually in 1–3 weeks.
            </p>
          </div>
        </li>
      </ol>

      {error && <Alert variant="error">{error}</Alert>}

      <Button
        type="button"
        variant={hasOpenedSponsor ? 'default' : 'outlined'}
        disabled={isConfirming}
        className="h-12 w-full text-base"
        onClick={onConfirm}
      >
        {isConfirming ? 'Saving...' : 'I’ve recommended the grant'}
      </Button>
    </div>
  );
}
