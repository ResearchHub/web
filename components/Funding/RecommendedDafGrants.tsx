'use client';

import { toast } from 'react-hot-toast';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useRecommendedDafGrants } from '@/hooks/useRecommendedDafGrants';
import type { DafGrant } from '@/types/dafGrant';
import type { ID } from '@/types/root';
import { cn } from '@/utils/styles';
import { DAF_SPONSORS } from './lib/constants';

interface RecommendedDafGrantsProps {
  fundraiseId: ID;
  /** Shown under the byline below lg, where the navy funding card is hidden. */
  isOnPhone?: boolean;
  /** On a light card at lg and up: the phone's colours, the card's visibility. */
  onLight?: boolean;
}

/**
 * The signed-in donor's own DAF gifts that are still on their way, on the
 * navy funding card, or under the byline where that card is hidden. Only the
 * donor sees them until the money lands.
 */
export function RecommendedDafGrants({
  fundraiseId,
  isOnPhone = false,
  onLight = false,
}: Readonly<RecommendedDafGrantsProps>) {
  const light = isOnPhone || onLight;
  // Only the copy on screen fetches: the card's at lg and up, the phone's below.
  const isWide = useMediaQuery('(min-width: 1024px)');
  const isShown = isWide !== null && isWide !== isOnPhone;
  const { dafGrants, cancelDafGrant } = useRecommendedDafGrants(fundraiseId, isShown);

  const removeDafGrant = (grant: DafGrant) =>
    cancelDafGrant(grant).catch(() => toast.error('Could not remove this gift. Please try again.'));

  return (
    <>
      {dafGrants.map((grant) => (
        <div
          key={grant.id}
          className={cn(
            'mt-3 rounded-lg px-3 py-2.5 text-[13px]',
            light ? 'border border-gray-200 bg-gray-50 text-gray-600' : 'bg-white/10 text-white/70'
          )}
        >
          <p className={cn('font-medium', light ? 'text-gray-900' : 'text-white')}>
            Your ${(grant.amountCents / 100).toLocaleString('en-US')} DAF gift is on its way
          </p>
          <p className="mt-0.5">
            {DAF_SPONSORS[grant.sponsor].name} · ref {grant.referenceCode} · only you can see this
          </p>
          <button
            type="button"
            onClick={() => removeDafGrant(grant)}
            className={cn(
              'mt-1 underline-offset-2 hover:underline',
              light ? 'hover:text-gray-900' : 'hover:text-white'
            )}
          >
            Didn&apos;t send it? Remove this gift
          </button>
        </div>
      ))}
    </>
  );
}
