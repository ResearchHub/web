'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { cn } from '@/utils/styles';
import { MENU_ROW } from '../components/HelpMenuItems';

/** The site's places in the Explore menu. One without `href` is coming soon. */
const PLACES: ReadonlyArray<{ label: string; note: string; href?: string }> = [
  { label: 'Peer review', note: 'Review proposals, get paid $150 each', href: '/peer-review' },
  { label: 'Journal', note: 'Registered reports, peer reviewed', href: '/journal' },
  { label: 'Token', note: 'Coming soon' },
];

const PILL =
  'inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap pl-3.5 pr-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-500/50';

/**
 * Round and grey in the app's top bar; square on the Square, as its buttons
 * are. Darker while the menu is open or you're on one of its pages.
 */
const SHAPE = {
  round:
    'rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900 data-[state=open]:bg-gray-200 data-[state=open]:text-gray-900',
  square: 'bg-navy/[0.05] text-navy hover:bg-navy/10 data-[state=open]:bg-navy/10',
} as const;

const ON = { round: 'bg-gray-200 text-gray-900', square: 'bg-navy/10' } as const;

/**
 * An Explore pill beside the logo, on every page and on the Square, that opens
 * Peer review, Journal and Token (coming soon), each with a line on what it is.
 */
export function SiteNav({ shape = 'round' }: { readonly shape?: keyof typeof SHAPE }) {
  const pathname = usePathname();
  const isOn = (href?: string) => href != null && pathname.startsWith(href);
  const onePlaceOn = PLACES.some((place) => isOn(place.href));

  return (
    <BaseMenu
      align="start"
      sideOffset={8}
      className="w-72 rounded-xl p-1.5 shadow-lg"
      trigger={
        <button type="button" className={cn(PILL, SHAPE[shape], onePlaceOn && ON[shape])}>
          Explore
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      }
    >
      {PLACES.map(({ label, note, href }) =>
        href ? (
          <DropdownMenu.Item key={label} asChild>
            <Link
              href={href}
              aria-current={isOn(href) ? 'page' : undefined}
              className={cn(MENU_ROW, 'items-start', isOn(href) && 'bg-gray-50')}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-gray-900">{label}</span>
                <span className="block text-xs text-gray-500">{note}</span>
              </span>
            </Link>
          </DropdownMenu.Item>
        ) : (
          <DropdownMenu.Item
            key={label}
            disabled
            className={cn(MENU_ROW, 'cursor-default items-start')}
          >
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 font-medium text-gray-400">
                {label}
                <span className="rounded-full bg-gray-100 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                  Soon
                </span>
              </span>
              <span className="block text-xs text-gray-400">{note}</span>
            </span>
          </DropdownMenu.Item>
        )
      )}
    </BaseMenu>
  );
}
