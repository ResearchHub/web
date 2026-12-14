'use client';

import { useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ChevronRight, Newspaper, Plus, Star, type LucideIcon } from 'lucide-react';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { cn } from '@/utils/styles';
import { HelpMenuItems, MENU_ROW, MENU_SEPARATOR } from '../components/HelpMenuItems';
import { CURRENCIES, LEGAL_LINKS, SOCIAL_LINKS } from '../components/helpLinks';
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

/** The site's places for everyone: the logo is the way home, and My funding is in the avatar's menu. */
export function SiteLinks() {
  return (
    <>
      <MenuLink href="/peer-review" icon={Star}>
        Peer review
      </MenuLink>
      <MenuLink href="/journal" icon={Newspaper}>
        Journal
      </MenuLink>
    </>
  );
}

/** Help & resources, under a label. */
export function HelpSection() {
  return (
    <>
      <MenuLabel>Help &amp; resources</MenuLabel>
      <HelpMenuItems />
    </>
  );
}

/** How far submenus are kept from the screen's edges, as every `BaseMenu` is. */
const SCREEN_MARGIN = 8;
/** From the row's right edge: past the menu's padding and border, then a 3px gap. */
const SUBMENU_GAP = 10;
/** Beside the menu: up by the submenu's own padding and border, so its first row lines up with the row that opened it. */
const BESIDE = { sideOffset: SUBMENU_GAP, alignOffset: -5 };

/**
 * A row that opens more rows beside the menu it is in. Where the screen has
 * no room beside the menu, as on a phone, they open over the menu instead,
 * just under the row and 8px in from the screen's edge, so the row stays in
 * sight.
 */
function SideSubmenu({
  icon: Icon,
  label,
  trailing,
  width,
  children,
}: {
  readonly icon: LucideIcon;
  readonly label: string;
  /** Before the chevron, such as a count. */
  readonly trailing?: ReactNode;
  readonly width: number;
  readonly children: ReactNode;
}) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState(BESIDE);

  // Measured as the submenu opens, in the same update, so it never shows off the screen.
  const place = (open: boolean) => {
    const trigger = triggerRef.current;
    if (!open || !trigger) return;
    const row = trigger.getBoundingClientRect();
    const shownWidth = Math.min(width, window.innerWidth - 2 * SCREEN_MARGIN);
    const room = window.innerWidth - SCREEN_MARGIN - shownWidth - row.right;
    setPlacement(room >= SUBMENU_GAP ? BESIDE : { sideOffset: room, alignOffset: row.height + 4 });
  };

  return (
    <DropdownMenu.Sub onOpenChange={place}>
      <DropdownMenu.SubTrigger
        ref={triggerRef}
        className={cn(MENU_ROW, 'data-[state=open]:bg-gray-50')}
      >
        <Icon className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
        <span className="flex-1">{label}</span>
        {trailing}
        <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
      </DropdownMenu.SubTrigger>
      <DropdownMenu.Portal>
        <DropdownMenu.SubContent
          sideOffset={placement.sideOffset}
          alignOffset={placement.alignOffset}
          collisionPadding={SCREEN_MARGIN}
          // Scrolls inside itself on a short screen rather than running off its
          // bottom. Portaled out of the menu, so it sizes its rows for touch
          // screens itself, as `BaseMenu` does.
          className="max-h-[var(--radix-dropdown-menu-content-available-height)] max-w-[calc(100vw-16px)] origin-[var(--radix-dropdown-menu-content-transform-origin)] animate-menu-in overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-lg data-[state=closed]:animate-menu-out [@media(pointer:coarse)]:[&_[role^=menuitem]]:min-h-11"
          style={{ width, zIndex: 100001 }}
        >
          {children}
        </DropdownMenu.SubContent>
      </DropdownMenu.Portal>
    </DropdownMenu.Sub>
  );
}

/** Publish, as a row that opens Request for Proposal and Proposal, as wide as the top bar's Publish menu. */
export function PublishSubmenu() {
  return (
    <SideSubmenu icon={Plus} label="Publish" width={320}>
      <PublishMenuItems />
    </SideSubmenu>
  );
}

/** USD or RSC, for money shown across the site. Stays open as it switches, a control rather than a link. */
export function CurrencyRow() {
  const { showUSD, toggleCurrency } = useCurrencyPreference();
  const currency = showUSD ? 'USD' : 'RSC';
  return (
    // On a touch screen the row is a finger's height, not each pill in it.
    <div className="flex items-center justify-between py-1 pl-2.5 pr-1 [@media(pointer:coarse)]:min-h-11">
      <span className="text-[13px] text-gray-600">Currency</span>
      <DropdownMenu.RadioGroup
        value={currency}
        onValueChange={(value) => {
          if (value !== currency) toggleCurrency();
        }}
        className="inline-flex rounded-lg bg-gray-100 p-0.5"
      >
        {CURRENCIES.map((option) => (
          <DropdownMenu.RadioItem
            key={option}
            value={option}
            onSelect={(event) => event.preventDefault()}
            // The menu gives every menu row a finger's height on touch screens;
            // these are pills inside one row, so they keep their own.
            className="inline-flex cursor-pointer [@media(pointer:coarse)]:!min-h-0 items-center justify-center rounded-md px-2.5 py-0.5 text-xs font-medium text-gray-500 outline-none transition-colors data-[highlighted]:text-gray-900 data-[state=checked]:bg-white data-[state=checked]:font-semibold data-[state=checked]:text-gray-900 data-[state=checked]:shadow-sm"
          >
            {option}
          </DropdownMenu.RadioItem>
        ))}
      </DropdownMenu.RadioGroup>
    </div>
  );
}

/** ResearchHub's social accounts as icons, then the terms and privacy policy. */
export function SocialAndLegalRow() {
  return (
    <div className="flex items-center px-0.5">
      {SOCIAL_LINKS.map(({ label, href, icon }) => (
        <DropdownMenu.Item key={label} asChild>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 outline-none transition-colors data-[highlighted]:bg-gray-50 data-[highlighted]:text-gray-800"
          >
            <FontAwesomeIcon icon={icon} className="h-[15px] w-[15px]" />
          </a>
        </DropdownMenu.Item>
      ))}
      <span className="flex-1" />
      <span className="flex items-center gap-1 pr-1.5 text-xs text-gray-500">
        {LEGAL_LINKS.map(({ label, href }, index) => (
          <span key={label} className="flex items-center gap-1">
            {index > 0 && <span aria-hidden="true">·</span>}
            <DropdownMenu.Item asChild>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex cursor-pointer items-center rounded outline-none hover:text-gray-800 data-[highlighted]:text-gray-800 data-[highlighted]:underline"
              >
                {label}
              </a>
            </DropdownMenu.Item>
          </span>
        ))}
      </span>
    </div>
  );
}
