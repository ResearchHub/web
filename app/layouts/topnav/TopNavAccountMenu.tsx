'use client';

import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  BadgeCheck,
  Bell,
  Bot,
  ChevronRight,
  FileText,
  HandCoins,
  LogOut,
  Settings,
  Shield,
  UserSearch,
} from 'lucide-react';
import { SHOW_DRAFTS_EVENT } from '@/components/Funding/dashboard/DraftsCarousel';
import { usePendingCounts } from '@/components/Moderators/PendingCountsContext';
import { Avatar } from '@/components/ui/Avatar';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { Icon } from '@/components/ui/icons';
import { VerifiedBadge } from '@/components/ui/VerifiedBadge';
import { useFundingNotes } from '@/contexts/FundingNotesContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { useVerification } from '@/contexts/VerificationContext';
import type { User } from '@/types/user';
import { signOutUser } from '@/utils/auth';
import { formatBadgeCount, formatRSC } from '@/utils/number';
import { cn } from '@/utils/styles';
import { MENU_ROW } from '../components/HelpMenuItems';
import { CurrencyRow, MenuGroup, MenuLink } from './TopNavMenuParts';

const COUNT_PILL =
  'rounded-full bg-primary-600 px-1.5 text-[10px] font-medium leading-4 text-white';

/**
 * The avatar's menu in the top bar. It opens with who is signed in (avatar,
 * name with the verified check, and email, as the site's menu had them), which
 * goes to their profile; then My funding, Drafts (in My funding), notifications,
 * settings, connecting an AI agent through our MCP server (/agents) and the
 * currency money is shown in; moderation and Expert Finder for those who have
 * them; Verify account for those who haven't; then signing out. On a phone,
 * where the bar has no wallet or notification icon, it lists My wallet and
 * the avatar carries the unread count. Help and the site's places are in
 * Explore (SiteNav), and the places in the footer too. On a phone it spans
 * the screen over the dimmed page, each group a white card (MenuGroup).
 */
export function TopNavAccountMenu({
  user,
  rscDelta,
  onOpenWallet,
}: {
  readonly user: User;
  /** ResearchCoin earned since the wallet was last opened (see useRscDelta). */
  readonly rscDelta: number;
  readonly onOpenWallet: () => void;
}) {
  const name = user.authorProfile?.fullName ?? user.fullName;
  const authorId = user.authorProfile?.id;
  const { unreadCount } = useNotifications();
  const { totalCount: pendingModerationCount } = usePendingCounts();
  const { openVerificationModal } = useVerification();
  const { drafts, status: draftsStatus } = useFundingNotes();
  // No row without an organization to draft in, or with nothing drafted yet.
  const hasDrafts = draftsStatus !== 'off' && !(draftsStatus === 'ready' && drafts.length === 0);
  const isModerator = Boolean(user.isModerator);
  const canFindExperts = isModerator || Boolean(user.authorProfile?.isHubEditor);

  const signedInAs = (
    <>
      <Avatar src={user.authorProfile?.profileImage} alt={name} size={40} />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1">
          <span className="truncate text-[15px] font-medium leading-tight text-gray-900">
            {name}
          </span>
          {user.isVerified && <VerifiedBadge size="sm" className="shrink-0" />}
        </span>
        {user.email && (
          <span className="mt-0.5 block truncate text-xs text-gray-500">{user.email}</span>
        )}
      </span>
    </>
  );
  // On phones the profile row is a card of its own, so a chevron says it opens.
  const toProfile = (
    <ChevronRight className="h-4 w-4 shrink-0 text-gray-400 tablet:!hidden" aria-hidden="true" />
  );

  return (
    <BaseMenu
      align="end"
      sideOffset={6}
      phonePanel
      className="tablet:!w-72"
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
              className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-primary-600 px-1 text-center text-[10px] font-semibold leading-[18px] text-white ring-2 ring-white tablet:!hidden"
            >
              {formatBadgeCount(unreadCount)}
            </span>
          )}
        </button>
      }
    >
      <MenuGroup first>
        {authorId != null ? (
          <DropdownMenu.Item asChild>
            <Link href={`/author/${authorId}`} className={cn(MENU_ROW, 'gap-3 py-2.5')}>
              {signedInAs}
              {toProfile}
            </Link>
          </DropdownMenu.Item>
        ) : (
          <div className="flex items-center gap-3 px-2.5 py-2.5">{signedInAs}</div>
        )}
      </MenuGroup>

      <MenuGroup>
        <MenuLink href="/my-funding" icon={HandCoins}>
          My funding
        </MenuLink>
        {hasDrafts && (
          <DropdownMenu.Item
            asChild
            onSelect={() => {
              // Already on My funding, a client navigation does not remount the
              // section; elsewhere the hash scrolls to it.
              if (window.location.pathname === '/my-funding') {
                window.dispatchEvent(new Event(SHOW_DRAFTS_EVENT));
              }
            }}
          >
            <Link href="/my-funding#drafts" className={MENU_ROW}>
              <FileText className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">Drafts</span>
              {draftsStatus === 'ready' && (
                <span className="text-xs tabular-nums text-gray-400">{drafts.length}</span>
              )}
            </Link>
          </DropdownMenu.Item>
        )}
        {/* From tablet up the bar's wallet icon goes there instead. */}
        <DropdownMenu.Item asChild onSelect={onOpenWallet}>
          <Link href="/wallet" className={cn(MENU_ROW, 'tablet:!hidden')}>
            {/* The ResearchCoin mark, as on the bar's wallet icon from tablet up. */}
            <Icon name="rscThin" size={16} className="shrink-0" />
            <span className="min-w-0 flex-1 truncate">My wallet</span>
            {rscDelta > 0 && (
              <span className="rounded-full bg-green-100 px-1.5 text-[11px] font-semibold leading-4 text-green-700">
                +{formatRSC({ amount: Math.round(rscDelta * 100) / 100, shorten: true })} RSC
              </span>
            )}
          </Link>
        </DropdownMenu.Item>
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
      </MenuGroup>

      <MenuGroup>
        <MenuLink href="/settings" icon={Settings}>
          Settings
        </MenuLink>
        {/* How to connect Claude, ChatGPT or another agent to our MCP server. */}
        <MenuLink
          href="/agents"
          icon={Bot}
          trailing={
            <span className="rounded bg-gray-100 px-1 text-[10px] font-semibold tracking-wide text-gray-500">
              MCP
            </span>
          }
        >
          Connect an AI agent
        </MenuLink>
        <CurrencyRow />
      </MenuGroup>

      {canFindExperts && (
        <MenuGroup>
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
        </MenuGroup>
      )}

      {!user.isVerified && (
        <MenuGroup>
          <DropdownMenu.Item className={MENU_ROW} onSelect={() => openVerificationModal()}>
            <BadgeCheck className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
            <span className="flex-1">Verify account</span>
          </DropdownMenu.Item>
        </MenuGroup>
      )}

      <MenuGroup>
        <DropdownMenu.Item
          className={MENU_ROW}
          onSelect={() => signOutUser()}
          data-testid="user-menu-signout"
        >
          <LogOut className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <span className="flex-1">Log out</span>
        </DropdownMenu.Item>
      </MenuGroup>
    </BaseMenu>
  );
}
