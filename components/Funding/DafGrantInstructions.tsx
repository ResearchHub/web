'use client';

import { Copy, ExternalLink, Info } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Alert } from '@/components/ui/Alert';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/utils/styles';
import type { DafGrant } from '@/types/dafGrant';
import { DAF_GRANT_PAYEE, DAF_SPONSORS } from './lib/constants';

interface DafGrantInstructionsProps {
  grant: DafGrant;
  isConfirming: boolean;
  error: string | null;
  onConfirm: () => void;
}

/**
 * How to recommend the grant at the donor's own DAF sponsor: the fields to
 * copy, the sponsor to open, and the button that says it is on its way.
 */
export function DafGrantInstructions({
  grant,
  isConfirming,
  error,
  onConfirm,
}: Readonly<DafGrantInstructionsProps>) {
  const sponsor = DAF_SPONSORS[grant.sponsor];
  const grantUsd = ((grant.amountCents + grant.feeCents) / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });
  const fields = [
    { label: 'Charity', value: DAF_GRANT_PAYEE.name },
    { label: 'EIN', value: DAF_GRANT_PAYEE.ein },
    { label: 'Grant purpose', value: grant.grantPurpose },
    { label: 'Amount', value: grantUsd },
  ];

  const copyField = (value: string) =>
    navigator.clipboard.writeText(value).then(
      () => toast.success('Copied to clipboard'),
      () => toast.error('Failed to copy')
    );

  return (
    <div className="space-y-6">
      <ol className="space-y-5 text-sm text-gray-600">
        <li>
          <div className="flex items-center gap-1.5">
            <p className="font-medium text-gray-900">1. Copy these into your grant</p>
            <Tooltip
              content="Endaoment is the 501(c)(3) that holds the ResearchHub Charitable Fund. Copy the grant purpose exactly: it routes the grant to our fund and credits your gift."
              width="w-64"
            >
              <Info className="h-4 w-4 cursor-help text-gray-500" />
            </Tooltip>
          </div>
          <dl className="mt-2 space-y-2">
            {fields.map(({ label, value }) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2"
              >
                <div className="min-w-0">
                  <dt className="text-xs text-gray-500">{label}</dt>
                  <dd className="font-medium text-gray-900">{value}</dd>
                </div>
                <Button
                  type="button"
                  variant="outlined"
                  size="icon"
                  aria-label={`Copy ${label}`}
                  className="h-8 w-8 shrink-0"
                  onClick={() => copyField(value)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </dl>
        </li>
        <li>
          <p className="font-medium text-gray-900">2. Recommend the grant at {sponsor.name}</p>
          <p className="mt-1">Grant exactly {grantUsd} so we can match it.</p>
          {sponsor.url ? (
            <a
              href={sponsor.url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: 'outlined' }), 'mt-2 w-full gap-1.5')}
            >
              Open {sponsor.name}
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <p className="mt-1">Sign in to your DAF provider and use the details above.</p>
          )}
        </li>
        <li>
          <p className="font-medium text-gray-900">3. Tell us it&apos;s on its way</p>
          <p className="mt-1">
            It&apos;s added to the total once Endaoment receives it, usually in 1–3 weeks.
          </p>
        </li>
      </ol>

      {error && <Alert variant="error">{error}</Alert>}

      <Button
        type="button"
        disabled={isConfirming}
        className="h-12 w-full text-base"
        onClick={onConfirm}
      >
        {isConfirming ? 'Saving...' : 'I’ve recommended the grant'}
      </Button>
    </div>
  );
}
