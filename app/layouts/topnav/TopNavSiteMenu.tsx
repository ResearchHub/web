'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { LogIn, Menu } from 'lucide-react';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { MENU_ROW } from '../components/HelpMenuItems';
import {
  CurrencyRow,
  HelpSection,
  MenuSeparator,
  PublishSubmenu,
  SiteLinks,
  SocialAndLegalRow,
} from './TopNavMenuParts';

/**
 * The ☰ at the top bar's left, for visitors and signed-in users alike: the
 * site's places, help, the currency money is shown in, and the socials and
 * legal links. A signed-in user's starts with Publish, which opens Request
 * for Proposal and Proposal beside it; their drafts are a switch from the
 * workspace's title (DraftSwitcher) and in My funding. A visitor's also
 * holds Log in on a phone, which the bar drops there (`onLogIn`).
 */
export function TopNavSiteMenu({
  signedIn,
  onLogIn,
}: {
  readonly signedIn: boolean;
  readonly onLogIn?: () => void;
}) {
  return (
    <BaseMenu
      align="start"
      sideOffset={6}
      className="w-64 rounded-xl p-1.5 shadow-lg"
      trigger={
        <button
          type="button"
          aria-label="Menu"
          className="-ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-100 data-[state=open]:bg-gray-100"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      }
    >
      {signedIn && (
        <>
          <PublishSubmenu />
          <MenuSeparator />
        </>
      )}
      <SiteLinks />
      <MenuSeparator />
      <HelpSection />
      <MenuSeparator />
      <CurrencyRow />
      <MenuSeparator />
      <SocialAndLegalRow />
      {onLogIn && (
        <div className="tablet:!hidden">
          <MenuSeparator />
          <DropdownMenu.Item className={MENU_ROW} onSelect={onLogIn}>
            <LogIn className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
            <span className="flex-1">Log in</span>
          </DropdownMenu.Item>
        </div>
      )}
    </BaseMenu>
  );
}
