'use client';

import { toast } from 'react-hot-toast';
import { useRecommendedDafGrants } from '@/hooks/useRecommendedDafGrants';
import type { DafGrant } from '@/types/dafGrant';
import type { ID } from '@/types/root';
import { DAF_SPONSORS } from './lib/constants';

interface RecommendedDafGrantsProps {
  fundraiseId: ID;
}

/**
 * The signed-in donor's own DAF gifts that are still on their way, under the
 * proposal's byline. Only the donor sees them until the money lands.
 */
export function RecommendedDafGrants({ fundraiseId }: Readonly<RecommendedDafGrantsProps>) {
  const { dafGrants, cancelDafGrant } = useRecommendedDafGrants(fundraiseId);

  const removeDafGrant = (grant: DafGrant) =>
    cancelDafGrant(grant).catch(() => toast.error('Could not remove this gift. Please try again.'));

  return (
    <>
      {dafGrants.map((grant) => (
        <div
          key={grant.id}
          className="mt-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-[13px] text-gray-600"
        >
          <p className="font-medium text-gray-900">
            Your ${(grant.amountCents / 100).toLocaleString('en-US')} DAF gift is on its way
          </p>
          <p className="mt-0.5">
            {DAF_SPONSORS[grant.sponsor].name} · ref {grant.referenceCode} · only you can see this
          </p>
          <button
            type="button"
            onClick={() => removeDafGrant(grant)}
            className="mt-1 underline-offset-2 hover:text-gray-900 hover:underline"
          >
            Didn&apos;t send it? Remove this gift
          </button>
        </div>
      ))}
    </>
  );
}
