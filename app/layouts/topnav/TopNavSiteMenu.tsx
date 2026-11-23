'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { LogIn, Menu } from 'lucide-react';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { MENU_ROW } from '../components/HelpMenuItems';
import { HelpSection, MenuSeparator, PhonePublishSection, SiteLinks } from './TopNavMenuParts';

/**
 * The signed-out visitor's ☰ at the top bar's left: the sidebar's public places and
 * help. On a phone it also holds Publish and Log in, which the bar drops.
 */
export function TopNavSiteMenu({ onLogIn }: { readonly onLogIn: () => void }) {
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
      <PhonePublishSection />
      <SiteLinks signedIn={false} />
      <MenuSeparator />
      <HelpSection />
      <div className="tablet:!hidden">
        <MenuSeparator />
        <DropdownMenu.Item className={MENU_ROW} onSelect={onLogIn}>
          <LogIn className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <span className="flex-1">Log in</span>
        </DropdownMenu.Item>
      </div>
    </BaseMenu>
  );
}
