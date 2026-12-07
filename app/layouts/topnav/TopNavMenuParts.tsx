'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { HandCoins, Newspaper, Star, type LucideIcon } from 'lucide-react';
import { HelpMenuItems, MENU_ROW, MENU_SEPARATOR } from '../components/HelpMenuItems';
import { PublishMenuItems } from '../PublishMenu';

/** A small heading over a group of rows. */
export function MenuLabel({ children }: { readonly children: ReactNode }) {
  return (
    <DropdownMenu.Label className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-gray-400">
      {children}
    </DropdownMenu.Label>
  );
}

export function MenuSeparator({ className }: { readonly className?: string }) {
  return <DropdownMenu.Separator className={className ?? MENU_SEPARATOR} />;
}

/** A row that goes to a page of the app. */
export function MenuLink({
  href,
  icon: Icon,
  trailing,
  children,
}: {
  readonly href: string;
  readonly icon: LucideIcon;
  readonly trailing?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <DropdownMenu.Item asChild>
      <Link href={href} className={MENU_ROW}>
        <Icon className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">{children}</span>
        {trailing}
      </Link>
    </DropdownMenu.Item>
  );
}

/**
 * The places the left sidebar's nav links to, besides Home: the logo is the
 * way home. My Funding is the signed-in user's own.
 */
export function SiteLinks({ signedIn }: { readonly signedIn: boolean }) {
  return (
    <>
      {signedIn && (
        <MenuLink href="/my-funding" icon={HandCoins}>
          My funding
        </MenuLink>
      )}
      <MenuLink href="/peer-review" icon={Star}>
        Peer review
      </MenuLink>
      <MenuLink href="/journal" icon={Newspaper}>
        Journal
      </MenuLink>
    </>
  );
}

/** Help & resources, under a label, the same rows as the sidebar's help menu. */
export function HelpSection() {
  return (
    <>
      <MenuLabel>Help &amp; resources</MenuLabel>
      <HelpMenuItems />
    </>
  );
}

/** Publish's choices, in a menu, on phones only: there the bar has no Publish button. */
export function PhonePublishSection() {
  return (
    <div className="tablet:!hidden">
      <MenuLabel>Publish</MenuLabel>
      <PublishMenuItems />
      <MenuSeparator />
    </div>
  );
}
