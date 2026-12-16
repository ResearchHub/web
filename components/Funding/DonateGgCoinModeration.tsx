'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { coinLabel } from '@/components/Funding/lib/fundingAmounts';
import { useUser } from '@/contexts/UserContext';
import { DonateGgCoinService } from '@/services/donate-gg-coin.service';
import type { DonateGgCoin } from '@/types/grant';

/**
 * For moderators only: every coin the pool card names, each with a control to
 * mask its name (first letter, then stars) or show it again.
 */
export function DonateGgCoinModeration({ coins }: { coins: DonateGgCoin[] }) {
  const { user } = useUser();
  const router = useRouter();
  const [pendingId, setPendingId] = useState<number | null>(null);

  if (!user?.isModerator || coins.length === 0) return null;

  const toggle = async (coin: DonateGgCoin) => {
    setPendingId(coin.id);
    try {
      await DonateGgCoinService.setCensored(coin.id, !coin.censored);
      router.refresh();
    } catch {
      toast.error('Could not update the coin name');
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="mt-3 border-t border-white/10 pt-2 text-xs text-white/60">
      <p>Donate.gg coin names (moderators)</p>
      <ul className="mt-1 space-y-1">
        {coins.map((coin) => (
          <li key={coin.id} className="flex items-center justify-between gap-2">
            <span className="truncate font-mono text-white/80">{coinLabel(coin)}</span>
            <button
              type="button"
              className="shrink-0 underline hover:text-white disabled:opacity-50"
              disabled={pendingId === coin.id}
              onClick={() => toggle(coin)}
            >
              {coin.censored ? 'Show name' : 'Hide name'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
