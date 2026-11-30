'use client';

import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/form/Input';
import { ConfirmationModal } from '@/components/ui/form/ConfirmationModal';
import { DAF_SPONSORS } from '@/components/Funding/lib/constants';
import { usePendingDafGrants } from '@/hooks/usePendingDafGrants';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import type { DafGrant } from '@/types/dafGrant';
import { formatTimestamp } from '@/utils/date';

const formatCents = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });

/**
 * Grants donors recommended from DAFs outside Endaoment that are still open.
 * Each is received automatically once Endaoment completes its pledge; staff
 * mark one received here when the money lands without that.
 */
export function DafGrantsContent() {
  const [referenceCode, setReferenceCode] = useState('');
  const { dafGrants, isLoading, error, receiveDafGrant } = usePendingDafGrants(referenceCode);
  const [grantToReceive, setGrantToReceive] = useState<DafGrant | null>(null);
  const [isReceiving, setIsReceiving] = useState(false);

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
    <div className="flex h-full flex-col p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">DAF grants</h1>
        <p className="mt-1 text-sm text-gray-600">
          Grants are received automatically within an hour of Endaoment completing their pledge.
          Mark one received here only if it reached the ResearchHub Charitable Fund without that,
          matching it by the reference code in the grant purpose.
        </p>
        <form onSubmit={handleSearch} className="mt-4">
          <Input
            name="referenceCode"
            icon={<Search className="h-4 w-4" />}
            placeholder="Find by reference code, then press Enter"
            aria-label="Find a DAF grant by reference code"
          />
        </form>
      </div>

      {error && <p className="text-red-500">{error.message}</p>}
      {isLoading && <p className="text-sm text-gray-500">Loading...</p>}
      {!isLoading && !error && dafGrants.length === 0 && (
        <p className="text-sm text-gray-500">
          {referenceCode
            ? `No open grant has the code ${referenceCode}.`
            : 'No grants are waiting for their money.'}
        </p>
      )}

      {dafGrants.length > 0 && (
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 text-gray-500">
            <tr>
              <th className="py-2 font-medium">Reference</th>
              <th className="py-2 font-medium">Donor</th>
              <th className="py-2 font-medium">Proposal</th>
              <th className="py-2 font-medium">Grant</th>
              <th className="py-2 font-medium">Sponsor</th>
              <th className="py-2 font-medium">Status</th>
              <th className="py-2 font-medium">Started</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-900">
            {dafGrants.map((grant) => (
              <tr key={grant.id}>
                <td className="py-2 font-mono">{grant.referenceCode}</td>
                <td className="py-2">
                  {grant.donorName}
                  <span className="block text-xs text-gray-500">{grant.donorEmail}</span>
                </td>
                <td className="py-2">{grant.proposalTitle}</td>
                <td className="py-2">{formatCents(grant.amountCents + grant.feeCents)}</td>
                <td className="py-2">{DAF_SPONSORS[grant.sponsor].name}</td>
                <td className="py-2 capitalize">{grant.status.toLowerCase()}</td>
                <td className="py-2">{formatTimestamp(grant.createdDate)}</td>
                <td className="py-2 text-right">
                  <Button variant="outlined" size="sm" onClick={() => setGrantToReceive(grant)}>
                    Mark received
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <ConfirmationModal
        isOpen={grantToReceive !== null}
        onClose={() => setGrantToReceive(null)}
        title="Mark grant received"
        description={
          grantToReceive &&
          `${grantToReceive.referenceCode}: ${formatCents(grantToReceive.amountCents)} is added to the proposal's total and its authors are notified.`
        }
        confirmLabel="Mark received"
        isConfirming={isReceiving}
        onConfirm={handleConfirmReceive}
      />
    </div>
  );
}
