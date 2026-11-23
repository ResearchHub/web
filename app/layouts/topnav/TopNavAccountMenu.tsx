'use client';

import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell, LogOut, Plus, Settings, Wallet } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { useFundingPowerControls } from '@/contexts/FundingPowerContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { useFundingPower } from '@/hooks/useFundingPower';
import type { User } from '@/types/user';
import { signOutUser } from '@/utils/auth';
import { formatBadgeCount } from '@/utils/number';
import { MENU_ROW } from '../components/HelpMenuItems';
import {
  HelpSection,
  MenuLink,
  MenuSeparator,
  PhonePublishSection,
  SiteLinks,
} from './TopNavMenuParts';

/**
 * The avatar's menu in the top bar, where it stands in for the left sidebar:
 * the profile, funding power and Add funds, the sidebar's places, help, then
 * signing out. On a phone it also holds Publish.
 */
export function TopNavAccountMenu({ user }: { readonly user: User }) {
  const name = user.authorProfile?.fullName ?? user.fullName;
  const authorId = user.authorProfile?.id;
  const { unreadCount } = useNotifications();
  const { isReady, total, format } = useFundingPower();
  const { isAmountHidden, isPrivacyReady, openAddFunds } = useFundingPowerControls();
  const balance = !isReady || !isPrivacyReady ? '—' : isAmountHidden ? '••••' : format(total);

  return (
    <BaseMenu
      align="end"
      sideOffset={6}
      className="w-72 rounded-xl p-1.5 shadow-lg"
      trigger={
        <button
          type="button"
          aria-label="Your account"
          data-testid="user-menu-button"
          className="ml-0.5 shrink-0 rounded-full p-0.5 outline-none transition-shadow hover:ring-2 hover:ring-gray-200 focus-visible:ring-2 focus-visible:ring-primary-500"
        >
          <Avatar src={user.authorProfile?.profileImage} alt={name} size={32} />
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
      <MenuLink
        href="/researchcoin"
        icon={Wallet}
        trailing={<span className="font-mono text-xs text-gray-500">{balance}</span>}
      >
        Balance
      </MenuLink>
      <DropdownMenu.Item className={MENU_ROW} onSelect={openAddFunds}>
        <Plus className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
        <span className="flex-1">Add funds</span>
      </DropdownMenu.Item>

      <MenuSeparator />
      <PhonePublishSection />
      <SiteLinks signedIn />
      <MenuLink
        href="/notifications"
        icon={Bell}
        trailing={
          unreadCount > 0 ? (
            <span className="rounded-full bg-primary-600 px-1.5 text-[10px] font-medium leading-4 text-white">
              {formatBadgeCount(unreadCount)}
            </span>
          ) : undefined
        }
      >
        Notifications
      </MenuLink>
      <MenuLink href="/settings" icon={Settings}>
        Settings
      </MenuLink>

      <MenuSeparator />
      <HelpSection />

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
