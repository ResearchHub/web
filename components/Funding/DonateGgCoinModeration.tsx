'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { coinLabel } from '@/components/Funding/lib/fundingAmounts';
import { useUser } from '@/contexts/UserContext';
import { DonateGgCoinService } from '@/services/donate-gg-coin.service';
import type { DonateGgCoin } from '@/types/grant';
import { cn } from '@/utils/styles';

/**
 * For moderators only: every coin of the RFP, each with a control to hide it
 * from the page, which leaves its money in the Donate.gg total as Other, or show
 * it again.
 */
export function DonateGgCoinModeration({ coins }: Readonly<{ coins: DonateGgCoin[] }>) {
  const { user } = useUser();
  const router = useRouter();
  const [pendingId, setPendingId] = useState<number | null>(null);

  if (!user?.isModerator || coins.length === 0) return null;

  const toggle = async (coin: DonateGgCoin) => {
    setPendingId(coin.id);
    try {
      await DonateGgCoinService.setHidden(coin.id, !coin.hidden);
      router.refresh();
    } catch {
      toast.error('Could not update the coin');
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="mt-3 border-t border-primary-100 pt-2 text-xs text-gray-500">
      <p>Donate.gg coins (moderators)</p>
      <ul className="mt-1 space-y-1">
        {coins.map((coin) => (
          <li key={coin.id} className="flex items-center justify-between gap-2">
            <span className={cn('truncate font-mono text-gray-700', coin.hidden && 'line-through')}>
              {coinLabel(coin)}
            </span>
            <button
              type="button"
              className="shrink-0 underline hover:text-gray-900 disabled:opacity-50"
              disabled={pendingId === coin.id}
              onClick={() => toggle(coin)}
            >
              {coin.hidden ? 'Show coin' : 'Hide coin'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
