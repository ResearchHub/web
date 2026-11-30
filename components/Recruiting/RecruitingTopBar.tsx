'use client';

import Link from 'next/link';
import { ArrowUpRight, ChevronRight, LogOut, Plus } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { BaseMenu, BaseMenuItem } from '@/components/ui/form/BaseMenu';
import type { User } from '@/types/user';
import { signOutUser } from '@/utils/auth';
import { cn } from '@/utils/styles';
import { PassControl } from './pass/PassControl';
import { PRODUCT_SHORT_NAME } from './productName';
import { SearchesMenu } from './SearchesMenu';
import type { RecruitingChatState } from './useRecruitingChat';

interface ProductNameProps {
  readonly className?: string;
  /** Beside the tool's own controls, where the full name needs a wider screen. */
  readonly compact?: boolean;
}

/** The product's name, as the bar's left end and the plain pages show it. */
export function ProductName({ className, compact = false }: ProductNameProps) {
  return (
    // A narrow screen has room for the short form only; it is never cut off.
    <span
      className={cn(
        'shrink-0 whitespace-nowrap text-[15px] font-semibold text-gray-900',
        className
      )}
    >
      <span className="text-primary-600">{PRODUCT_SHORT_NAME}</span>
      <span className={cn('hidden', compact ? 'lg:inline' : 'tablet:inline')}> by ResearchHub</span>
    </span>
  );
}

interface RecruitingTopBarProps {
  readonly user: User;
  readonly state: RecruitingChatState;
}

/**
 * The tool's own slim bar, in place of ResearchHub's: the product name, the
 * open search (its title opens the user's searches), and at the right a new
 * search, the plan (upgrade, or the subscription) and the account menu.
 */
export function RecruitingTopBar({ user, state }: RecruitingTopBarProps) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-1.5 border-b border-gray-200 bg-white px-3 tablet:gap-2 tablet:px-4">
      {/* A phone has room for the product name or the search's title, not both. */}
      <ProductName compact className={cn(state.chatId != null && 'hidden tablet:inline')} />
      <span className="hidden h-5 w-px shrink-0 bg-gray-200 tablet:block" aria-hidden="true" />
      <SearchesMenu
        searches={state.searchItems}
        access={state.searches.access}
        activeId={state.chatId}
        activeTitle={state.title}
        onOpen={() => void state.searches.refresh()}
        onRename={(id, title) => void state.renameSearch(id, title)}
        onDelete={(id) => void state.deleteSearch(id)}
      />
      {state.chatId != null && (
        <span className="-ml-1 hidden shrink-0 items-center gap-1.5 text-sm text-gray-500 lg:flex">
          <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
          Scientist search
        </span>
      )}

      <div className="min-w-0 flex-1" />
      <Button
        variant="outlined"
        size="sm"
        onClick={state.newSearch}
        aria-label="New search"
        className="shrink-0 gap-1.5 px-2 tablet:px-3"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span className="hidden tablet:inline">New search</span>
      </Button>
      <PassControl />
      <AccountMenu user={user} />
    </header>
  );
}

/**
 * The same bar for the pages around the tool (onboarding): the product name
 * and the account menu, without the searches or a new search.
 */
export function RecruitingPlainTopBar({ user }: { readonly user: User }) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-1.5 border-b border-gray-200 bg-white px-3 tablet:gap-2 tablet:px-4">
      <ProductName className="mr-1 tablet:mr-3" />
      <div className="flex-1" />
      <AccountMenu user={user} />
    </header>
  );
}

function AccountMenu({ user }: { readonly user: User }) {
  const name = user.authorProfile?.fullName ?? user.fullName;
  return (
    <BaseMenu
      align="end"
      className="w-60 p-1"
      trigger={
        <button
          type="button"
          aria-label={`Account: ${name}`}
          className="flex h-9 items-center gap-2 rounded-lg px-1.5 text-sm text-gray-700 transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 data-[state=open]:bg-gray-100"
        >
          <Avatar
            src={user.authorProfile?.profileImage}
            alt={name}
            size={26}
            disableTooltip
            className="font-semibold"
          />
          <span className="hidden max-w-[160px] truncate font-medium tablet:inline">{name}</span>
        </button>
      }
    >
      <div className="border-b border-gray-100 px-2.5 pb-2 pt-1.5">
        <p className="truncate text-sm font-medium text-gray-900">{name}</p>
        {user.email && <p className="truncate text-xs text-gray-500">{user.email}</p>}
      </div>
      <BaseMenuItem asChild className="mt-1 cursor-pointer gap-2 text-gray-700">
        <Link href="/">
          <ArrowUpRight className="h-4 w-4 text-gray-500" aria-hidden="true" />
          Back to ResearchHub
        </Link>
      </BaseMenuItem>
      <BaseMenuItem
        onSelect={() => void signOutUser('/')}
        className="cursor-pointer gap-2 text-gray-700"
      >
        <LogOut className="h-4 w-4 text-gray-500" aria-hidden="true" />
        Sign out
      </BaseMenuItem>
    </BaseMenu>
  );
}
