'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Coins, type LucideIcon } from 'lucide-react';
import { PHONE_CARD } from '@/components/ui/form/BaseMenu';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { cn } from '@/utils/styles';
import { MENU_ROW, MENU_SEPARATOR } from '../components/HelpMenuItems';
import { CURRENCIES } from '../components/helpLinks';

export function MenuSeparator({ className }: { readonly className?: string }) {
  return <DropdownMenu.Separator className={className ?? MENU_SEPARATOR} />;
}

/**
 * Rows that belong together in a `phonePanel` menu: their own white card on
 * phones, 8px below the card before; from tablet up, a hairline above them
 * instead, unless they come first.
 */
export function MenuGroup({
  first = false,
  className,
  children,
}: {
  readonly first?: boolean;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return (
    <>
      {!first && <MenuSeparator className={cn(MENU_SEPARATOR, 'hidden tablet:!block')} />}
      <DropdownMenu.Group className={cn(PHONE_CARD, !first && 'mt-2 tablet:!mt-0', className)}>
        {children}
      </DropdownMenu.Group>
    </>
  );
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
 * USD or RSC, for money shown across the site, in the avatar's menu: a
 * visitor sees USD. Stays open as it switches, a control rather than a link.
 */
export function CurrencyRow() {
  const { showUSD, toggleCurrency } = useCurrencyPreference();
  const currency = showUSD ? 'USD' : 'RSC';
  return (
    <div className="flex items-center gap-2.5 py-1 pl-2.5 pr-1">
      <Coins className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
      <span className="flex-1 text-sm text-gray-700">Currency</span>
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
            // Centered, as touch screens give every menu row a finger's height.
            className="inline-flex cursor-pointer items-center justify-center rounded-md px-2.5 py-0.5 text-xs font-medium text-gray-500 outline-none transition-colors data-[highlighted]:text-gray-900 data-[state=checked]:bg-white data-[state=checked]:font-semibold data-[state=checked]:text-gray-900 data-[state=checked]:shadow-sm"
          >
            {option}
          </DropdownMenu.RadioItem>
        ))}
      </DropdownMenu.RadioGroup>
    </div>
  );
}
