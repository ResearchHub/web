'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shield } from 'lucide-react';
import { usePendingCounts } from '@/components/Moderators/PendingCountsContext';
import { Icon } from '@/components/ui/icons';
import { useNotifications } from '@/contexts/NotificationContext';
import { UserService } from '@/services/user.service';
import type { User } from '@/types/user';
import { formatBadgeCount, formatRSC } from '@/utils/number';

/** A square icon button in the top bar. */
export const BAR_ICON_BUTTON =
  'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-100';

/** A count over an icon's top-right corner. */
const COUNT_BADGE =
  'absolute -right-1 -top-1 min-w-[18px] rounded-full bg-primary-600 px-1 text-center text-[10px] font-semibold leading-[18px] text-white ring-2 ring-white';

/**
 * ResearchCoin earned since the user last opened their wallet (0 once it is
 * seen), and a way to mark it seen. The bar's wallet and the avatar's menu
 * (on a phone) share it, so opening either clears both.
 */
export function useRscDelta(user: User | null) {
  const delta = user?.balanceHistory ?? 0;
  const [isShown, setIsShown] = useState(delta > 0);
  useEffect(() => setIsShown(delta > 0), [delta]);

  const markSeen = () => {
    if (!isShown) return;
    setIsShown(false);
    UserService.updateBalanceHistoryClicked().catch(console.error);
  };

  return { delta: isShown ? delta : 0, markSeen };
}

/**
 * The signed-in bar's icons from tablet up, as the site had them: moderation
 * with its pending count, for moderators; the ResearchCoin wallet with what
 * was earned since it was last opened; and notifications with the unread
 * count. On a phone the avatar's menu holds all three.
 */
export function TopNavIcons({
  user,
  rscDelta,
  onOpenWallet,
}: {
  readonly user: User;
  readonly rscDelta: number;
  readonly onOpenWallet: () => void;
}) {
  const { unreadCount } = useNotifications();
  const { totalCount: pendingCount } = usePendingCounts();

  return (
    <div className="hidden items-center gap-1 tablet:!flex">
      {user.isModerator && (
        <Link
          href="/moderators"
          aria-label={pendingCount > 0 ? `Moderation, ${pendingCount} pending` : 'Moderation'}
          className={BAR_ICON_BUTTON}
        >
          <Shield className="h-[22px] w-[22px] text-gray-500" aria-hidden="true" />
          {pendingCount > 0 && (
            <span aria-hidden className={COUNT_BADGE}>
              {formatBadgeCount(pendingCount)}
            </span>
          )}
        </Link>
      )}

      <Link
        href="/wallet"
        onClick={onOpenWallet}
        aria-label="My wallet"
        className={BAR_ICON_BUTTON}
      >
        <Icon name="rscThin" size={24} />
        {rscDelta > 0 && (
          <span
            aria-hidden
            className="absolute -right-2 -top-1 whitespace-nowrap rounded-full bg-green-100 px-1.5 text-[10px] font-semibold leading-4 text-green-700 shadow-sm"
          >
            +{formatRSC({ amount: Math.round(rscDelta * 100) / 100, shorten: true })}
          </span>
        )}
      </Link>

      <Link
        href="/notifications"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        className={BAR_ICON_BUTTON}
      >
        <Icon name="notification" size={24} />
        {unreadCount > 0 && (
          <span aria-hidden className={COUNT_BADGE}>
            {formatBadgeCount(unreadCount)}
          </span>
        )}
      </Link>
    </div>
  );
}
