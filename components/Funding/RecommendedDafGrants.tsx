'use client';

import { toast } from 'react-hot-toast';
import { useRecommendedDafGrants } from '@/hooks/useRecommendedDafGrants';
import type { DafGrant } from '@/types/dafGrant';
import type { ID } from '@/types/root';
import { DAF_SPONSORS } from './lib/constants';

/**
 * The signed-in donor's own DAF gifts that are still on their way, on the
 * navy funding card. Only the donor sees them until the money lands.
 */
export function RecommendedDafGrants({ fundraiseId }: Readonly<{ fundraiseId: ID }>) {
  const { dafGrants, cancelDafGrant } = useRecommendedDafGrants(fundraiseId);

  const removeDafGrant = (grant: DafGrant) =>
    cancelDafGrant(grant).catch(() => toast.error('Could not remove this gift. Please try again.'));

  return (
    <>
      {dafGrants.map((grant) => (
        <div
          key={grant.id}
          className="mt-3 rounded-lg bg-white/10 px-3 py-2.5 text-[13px] text-white/70"
        >
          <p className="font-medium text-white">
            Your ${(grant.amountCents / 100).toLocaleString('en-US')} DAF gift is on its way
          </p>
          <p className="mt-0.5">
            {DAF_SPONSORS[grant.sponsor].name} · ref {grant.referenceCode} · only you can see this
          </p>
          <button
            type="button"
            onClick={() => removeDafGrant(grant)}
            className="mt-1 underline-offset-2 hover:text-white hover:underline"
          >
            Didn&apos;t send it? Remove this gift
          </button>
        </div>
      ))}
    </>
  );
}
