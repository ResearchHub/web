'use client';

import { useState, type FormEvent } from 'react';
import { Copy, ExternalLink } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Alert } from '@/components/ui/Alert';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Input } from '@/components/ui/form/Input';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/utils/styles';
import type { DafGrant, DafGrantDonor } from '@/types/dafGrant';
import { DAF_GRANT_PAYEE, DAF_SPONSORS } from './lib/constants';

interface DafGrantInstructionsProps {
  grant: DafGrant;
  isConfirming: boolean;
  error: string | null;
  onConfirm: (donor: DafGrantDonor) => void;
}

/**
 * How to recommend the grant at the donor's own DAF sponsor: the fields to
 * copy, the sponsor to open, then the name and address Endaoment needs to
 * match the grant when it lands.
 */
export function DafGrantInstructions({
  grant,
  isConfirming,
  error,
  onConfirm,
}: Readonly<DafGrantInstructionsProps>) {
  const { user } = useUser();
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

  const [isDonorFilled, setIsDonorFilled] = useState(false);

  const handleChange = (event: FormEvent<HTMLFormElement>) =>
    setIsDonorFilled(
      [...new FormData(event.currentTarget).values()].every((value) => (value as string).trim())
    );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const donor = new FormData(event.currentTarget);
    onConfirm({
      firstName: donor.get('firstName') as string,
      lastName: donor.get('lastName') as string,
      addressLine1: donor.get('addressLine1') as string,
      city: donor.get('city') as string,
    });
  };

  return (
    <form onChange={handleChange} onSubmit={handleSubmit} className="space-y-6">
      <ol className="space-y-5 text-sm text-gray-600">
        <li>
          <p className="font-medium text-gray-900">1. Copy these into your grant</p>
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
          <p className="mt-2 text-xs text-gray-500">
            Endaoment is the 501(c)(3) that holds the ResearchHub Charitable Fund. Copy the grant
            purpose exactly: it routes the grant to our fund and credits this proposal.
          </p>
        </li>
        <li>
          <p className="font-medium text-gray-900">2. Recommend the grant at {sponsor.name}</p>
          <p className="mt-1">Grant exactly {grantUsd} so Endaoment can match it.</p>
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
            Endaoment needs the name your DAF account is under and your address to match your grant.
            They&apos;ll email you when it lands, and it&apos;s added to the proposal&apos;s total
            then, usually in 1–3 weeks.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Input
              name="firstName"
              label="First name"
              defaultValue={user?.firstName}
              required
              autoComplete="given-name"
            />
            <Input
              name="lastName"
              label="Last name"
              defaultValue={user?.lastName}
              required
              autoComplete="family-name"
            />
            <Input
              name="addressLine1"
              label="Street address"
              required
              autoComplete="address-line1"
              wrapperClassName="col-span-2"
            />
            <Input
              name="city"
              label="City"
              required
              autoComplete="address-level2"
              wrapperClassName="col-span-2"
            />
          </div>
        </li>
      </ol>

      {error && <Alert variant="error">{error}</Alert>}

      <Button
        type="submit"
        disabled={isConfirming || !isDonorFilled}
        className="h-12 w-full text-base"
      >
        {isConfirming ? 'Saving...' : 'I’ve recommended the grant'}
      </Button>
    </form>
  );
}
