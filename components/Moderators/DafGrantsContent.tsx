'use client';

import { useState, type FormEvent } from 'react';
import { CircleCheck, Landmark, Search } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/form/Checkbox';
import { Input } from '@/components/ui/form/Input';
import { ConfirmationModal } from '@/components/ui/form/ConfirmationModal';
import { DAF_SPONSORS } from '@/components/Funding/lib/constants';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { usePendingDafGrants } from '@/hooks/usePendingDafGrants';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import type { DafGrant } from '@/types/dafGrant';
import { formatCurrencyAmount } from '@/utils/currency';
import { formatTimestamp } from '@/utils/date';
import { cn } from '@/utils/styles';
import { buildWorkUrl } from '@/utils/url';

/**
 * Grants donors recommended from DAFs outside Endaoment that are still open.
 * Staff mark one received here once its money lands.
 */
export function DafGrantsContent() {
  const { showUSD } = useCurrencyPreference();
  const { exchangeRate } = useExchangeRate();
  const formatAmount = (cents: number) =>
    formatCurrencyAmount({ amount: cents / 100, currency: 'USD', showUSD, exchangeRate });
  const [referenceCode, setReferenceCode] = useState('');
  const { dafGrants, isLoading, error, receiveDafGrant } = usePendingDafGrants(referenceCode);
  const [grantToReceive, setGrantToReceive] = useState<DafGrant | null>(null);
  const [isReceiving, setIsReceiving] = useState(false);
  const [hasCheckedMatch, setHasCheckedMatch] = useState(false);

  const openReceive = (grant: DafGrant) => {
    setHasCheckedMatch(false);
    setGrantToReceive(grant);
  };

  const handleConfirmReceive = async () => {
    setIsReceiving(true);
    try {
      await receiveDafGrant(grantToReceive!);
      setGrantToReceive(null);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Could not mark this grant received.'));
    } finally {
      setIsReceiving(false);
    }
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get('referenceCode') as string;
    setReferenceCode(code.trim().toUpperCase());
  };

  return (
    <div className="flex h-full flex-col p-4 pb-20 tablet:!pb-4">
      <div className="bg-white">
        <h1 className="text-2xl font-semibold text-gray-900">DAF grants</h1>
        <p className="mt-1 text-sm text-gray-600">
          Mark a grant received once it reaches the ResearchHub Charitable Fund at Endaoment,
          matching it by the reference code in its grant purpose, the amount and the donor.
        </p>
        <form onSubmit={handleSearch} className="mb-6 mt-4 border-b border-gray-200 pb-4">
          <Input
            name="referenceCode"
            icon={<Search className="h-4 w-4" />}
            placeholder="Find by reference code, then press Enter"
            aria-label="Find a DAF grant by reference code"
            wrapperClassName="tablet:!w-80"
          />
        </form>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="mx-auto max-w-4xl space-y-4">
          {error && <p className="py-12 text-center text-lg text-red-500">{error.message}</p>}
          {isLoading && <div className="h-28 animate-pulse rounded-lg bg-gray-100" />}
          {!isLoading && !error && dafGrants.length === 0 && (
            <div className="flex flex-col items-center py-12">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                <Landmark className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="mb-2 text-lg font-medium text-gray-900">No grants found</h3>
              <p className="text-gray-600">
                {referenceCode
                  ? `No open grant has the code ${referenceCode}.`
                  : 'No grants are waiting for their money.'}
              </p>
            </div>
          )}

          {dafGrants.map((grant) => (
            <div
              key={grant.id}
              className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900">
                  <span className="font-mono">{grant.referenceCode}</span> ·{' '}
                  {formatAmount(grant.amountCents)}
                </p>
                <p className="mt-1 text-sm text-gray-900">
                  {grant.firstName} {grant.lastName}{' '}
                  <span className="text-xs text-gray-500">{grant.donorEmail}</span>
                </p>
                <a
                  href={buildWorkUrl({
                    id: grant.postId,
                    contentType: grant.fundraiseId ? 'preregistration' : 'funding_request',
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 block truncate text-sm text-gray-600 hover:text-blue-600"
                >
                  {grant.title}
                </a>
                <Badge variant="primary" size="sm" className="mt-1.5">
                  {DAF_SPONSORS[grant.sponsor].name}
                </Badge>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <span className="text-xs text-gray-500">{formatTimestamp(grant.createdDate)}</span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-xs font-medium capitalize',
                    grant.status === 'RECOMMENDED'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-gray-100 text-gray-800'
                  )}
                >
                  {grant.status.toLowerCase()}
                </span>
                <Button variant="outlined" size="sm" onClick={() => openReceive(grant)}>
                  Mark received
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmationModal
        isOpen={grantToReceive !== null}
        onClose={() => setGrantToReceive(null)}
        title="Mark grant received"
        description={
          grantToReceive &&
          `Check the grant at Endaoment matches before confirming. ${formatAmount(grantToReceive.amountCents)} is added to the total and the authors are notified.`
        }
        confirmLabel="Mark received"
        confirmDisabled={!hasCheckedMatch}
        isConfirming={isReceiving}
        onConfirm={handleConfirmReceive}
      >
        {grantToReceive && (
          <div className="mb-5 space-y-2 text-sm text-gray-900">
            {[
              {
                key: 'purpose',
                check: (
                  <>
                    Grant purpose includes{' '}
                    <span className="font-mono">{grantToReceive.referenceCode}</span>
                  </>
                ),
              },
              {
                key: 'amount',
                check: `Amount is ${formatAmount(grantToReceive.amountCents + grantToReceive.feeCents)} from ${DAF_SPONSORS[grantToReceive.sponsor].name}: ${formatAmount(grantToReceive.amountCents)} plus the ${formatAmount(grantToReceive.feeCents)} fee`,
              },
              {
                key: 'donor',
                check: `Donor is ${grantToReceive.firstName} ${grantToReceive.lastName}`,
              },
            ].map(({ key, check }) => (
              <p key={key} className="flex items-start gap-2">
                <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                <span>{check}</span>
              </p>
            ))}
            <Checkbox
              id="daf-grant-match"
              label="These match the grant at Endaoment"
              checked={hasCheckedMatch}
              onCheckedChange={setHasCheckedMatch}
              className="pt-2"
            />
          </div>
        )}
      </ConfirmationModal>
    </div>
  );
}
