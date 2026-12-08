'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  BadgeCheck,
  Bell,
  Bookmark,
  HandCoins,
  LogOut,
  Settings,
  Shield,
  UserPlus,
  UserSearch,
  Wallet,
} from 'lucide-react';
import { usePendingCounts } from '@/components/Moderators/PendingCountsContext';
import { Avatar } from '@/components/ui/Avatar';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { useFundingPowerControls } from '@/contexts/FundingPowerContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { useVerification } from '@/contexts/VerificationContext';
import { useFundingPower } from '@/hooks/useFundingPower';
import { UserService } from '@/services/user.service';
import type { User } from '@/types/user';
import { signOutUser } from '@/utils/auth';
import { formatBadgeCount, formatRSC } from '@/utils/number';
import { MENU_ROW } from '../components/HelpMenuItems';
import { MenuLink, MenuSeparator } from './TopNavMenuParts';

const COUNT_PILL =
  'rounded-full bg-primary-600 px-1.5 text-[10px] font-medium leading-4 text-white';

/**
 * The avatar's menu in the top bar: the profile and funding power; My
 * funding, lists, notifications and settings; moderation and Expert Finder
 * for those who have them; verifying and referrals; then signing out. The
 * avatar carries the unread notifications' count. The site's places,
 * Publish and help are in the ☰ menu at the bar's left.
 */
export function TopNavAccountMenu({ user }: { readonly user: User }) {
  const name = user.authorProfile?.fullName ?? user.fullName;
  const authorId = user.authorProfile?.id;
  const { unreadCount } = useNotifications();
  const { totalCount: pendingModerationCount } = usePendingCounts();
  const { openVerificationModal } = useVerification();
  const { isReady, total, format } = useFundingPower();
  const { isAmountHidden, isPrivacyReady } = useFundingPowerControls();
  const balance = !isReady || !isPrivacyReady ? '—' : isAmountHidden ? '••••' : format(total);
  const isModerator = Boolean(user.isModerator);
  const canFindExperts = isModerator || Boolean(user.authorProfile?.isHubEditor);

  // ResearchCoin earned since the user last looked, until they open their balance.
  const rscDelta = user.balanceHistory ?? 0;
  const [showDelta, setShowDelta] = useState(rscDelta > 0);
  useEffect(() => setShowDelta(rscDelta > 0), [rscDelta]);
  const openBalance = () => {
    if (!showDelta) return;
    setShowDelta(false);
    UserService.updateBalanceHistoryClicked().catch(console.error);
  };

  return (
    <BaseMenu
      align="end"
      sideOffset={6}
      className="w-72 rounded-xl p-1.5 shadow-lg"
      trigger={
        <button
          type="button"
          aria-label={
            unreadCount > 0 ? `Your account, ${unreadCount} unread notifications` : 'Your account'
          }
          data-testid="user-menu-button"
          className="relative ml-0.5 shrink-0 rounded-full p-0.5 outline-none transition-shadow hover:ring-2 hover:ring-gray-200 focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <Avatar src={user.authorProfile?.profileImage} alt={name} size={32} />
          {unreadCount > 0 && (
            <span
              aria-hidden
              className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-primary-600 px-1 text-center text-[10px] font-semibold leading-[18px] text-white ring-2 ring-white"
            >
              {formatBadgeCount(unreadCount)}
            </span>
          )}
        </button>
      }
    >
      {authorId != null && (
        <DropdownMenu.Item asChild>
          <Link href={`/author/${authorId}`} className={MENU_ROW}>
            <Avatar src={user.authorProfile?.profileImage} alt={name} size={28} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-gray-900">{name}</span>
              <span className="block text-xs text-gray-500">Your profile</span>
            </span>
          </Link>
        </DropdownMenu.Item>
      )}
      <DropdownMenu.Item asChild onSelect={openBalance}>
        <Link href="/researchcoin" className={MENU_ROW}>
          <Wallet className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">Balance</span>
          {showDelta && (
            <span className="rounded-full bg-green-100 px-1.5 text-[11px] font-semibold leading-4 text-green-700">
              +{formatRSC({ amount: Math.round(rscDelta * 100) / 100, shorten: true })} RSC
            </span>
          )}
          <span className="font-mono text-xs text-gray-500">{balance}</span>
        </Link>
      </DropdownMenu.Item>

      <MenuSeparator />
      <MenuLink href="/my-funding" icon={HandCoins}>
        My funding
      </MenuLink>
      <MenuLink href="/lists" icon={Bookmark}>
        Your lists
      </MenuLink>
      <MenuLink
        href="/notifications"
        icon={Bell}
        trailing={
          unreadCount > 0 ? (
            <span className={COUNT_PILL}>{formatBadgeCount(unreadCount)}</span>
          ) : undefined
        }
      >
        Notifications
      </MenuLink>
      <MenuLink href="/settings" icon={Settings}>
        Settings
      </MenuLink>

      {canFindExperts && (
        <>
          <MenuSeparator />
          {isModerator && (
            <MenuLink
              href="/moderators"
              icon={Shield}
              trailing={
                pendingModerationCount > 0 ? (
                  <span className={COUNT_PILL}>{formatBadgeCount(pendingModerationCount)}</span>
                ) : undefined
              }
            >
              Moderation
            </MenuLink>
          )}
          <MenuLink href="/expert-finder" icon={UserSearch}>
            Expert Finder
          </MenuLink>
        </>
      )}

      <MenuSeparator />
      {!user.isVerified && (
        <DropdownMenu.Item className={MENU_ROW} onSelect={() => openVerificationModal()}>
          <BadgeCheck className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <span className="flex-1">Verify account</span>
        </DropdownMenu.Item>
      )}
      <MenuLink
        href="/referral"
        icon={UserPlus}
        trailing={
          <span className="rounded-full bg-blue-50 px-1.5 text-[11px] font-semibold text-blue-700">
            New
          </span>
        }
      >
        Refer and earn 10%
      </MenuLink>

      <MenuSeparator />
      <DropdownMenu.Item
        className={MENU_ROW}
        onSelect={() => signOutUser()}
        data-testid="user-menu-signout"
      >
        <LogOut className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
        <span className="flex-1">Log out</span>
      </DropdownMenu.Item>
    </BaseMenu>
  );
}
