'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Modal } from '@/components/ui/form/Modal';
import { Button } from '@/components/ui/Button';
import { FundingPoolService } from '@/services/funding-pool.service';
import { FundingPoolRefundPreview } from '@/types/grant';
import { ID } from '@/types/root';
import { formatRSC } from '@/utils/number';

interface RefundFundingPoolModalProps {
  isOpen: boolean;
  onClose: () => void;
  poolId: ID;
}

const rsc = (amount: number) => `${formatRSC({ amount, decimalPlaces: 2 })} RSC`;
const usd = (amount: number) => `$${amount.toFixed(2)}`;

/**
 * Moderators only. Shows what each contributor gets back, then refunds the
 * pool. The amounts come from the backend; the confirm request sends none.
 */
export function RefundFundingPoolModal({ isOpen, onClose, poolId }: RefundFundingPoolModalProps) {
  const router = useRouter();
  const [preview, setPreview] = useState<FundingPoolRefundPreview | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefunding, setIsRefunding] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setPreview(null);
    setIsLoading(true);
    FundingPoolService.getRefundPreview(poolId)
      .then((result) => {
        if (!cancelled) setPreview(result);
      })
      .catch(() => {
        if (!cancelled) toast.error('Could not load the refund preview');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, poolId]);

  const isEmpty = !!preview && preview.contributors.length === 0;

  const handleRefund = async () => {
    setIsRefunding(true);
    try {
      await FundingPoolService.refund(poolId);
      toast.success('Contributors refunded');
      onClose();
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Refund failed');
    } finally {
      setIsRefunding(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Refund contributors">
      <div className="space-y-4 text-sm">
        <p className="text-gray-600">
          Returns the money left in this pool, split by each contributor&apos;s share. Fees are
          refunded too. The pool closes.
        </p>

        {isLoading && <p className="text-gray-500">Loading…</p>}

        {isEmpty && <p className="text-gray-500">Nothing left to refund.</p>}

        {preview && !isEmpty && (
          <>
            <div className="max-h-72 overflow-y-auto rounded-lg border border-gray-200">
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">Contributor</th>
                    <th className="px-3 py-2 text-right font-medium">Gets back</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {preview.contributors.map((line) => (
                    <tr key={line.userId}>
                      <td className="px-3 py-2 text-gray-900">{line.fullName || 'Unknown'}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-gray-900">
                        {line.rscAmount + line.rscFee > 0 && rsc(line.rscAmount + line.rscFee)}
                        {line.rscAmount + line.rscFee > 0 && line.dafUsd > 0 && ' + '}
                        {line.dafUsd > 0 && `${usd(line.dafUsd)} DAF`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <dl className="space-y-1 text-gray-700">
              <div className="flex justify-between">
                <dt>RSC</dt>
                <dd className="tabular-nums">{rsc(preview.rscAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Fees</dt>
                <dd className="tabular-nums">{rsc(preview.rscFee)}</dd>
              </div>
              {preview.dafUsd > 0 && (
                <div className="flex justify-between">
                  <dt>DAF (staff refund via Endaoment)</dt>
                  <dd className="tabular-nums">{usd(preview.dafUsd)}</dd>
                </div>
              )}
            </dl>
          </>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outlined" onClick={onClose} disabled={isRefunding}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleRefund}
            disabled={!preview || isEmpty || isRefunding}
          >
            {isRefunding ? 'Refunding…' : 'Refund'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
