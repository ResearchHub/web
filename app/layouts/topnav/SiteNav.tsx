'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { cn } from '@/utils/styles';
import { MENU_ROW } from '../components/HelpMenuItems';

/** The site's places beside the logo. One without `href` is coming soon. */
const PLACES: ReadonlyArray<{ label: string; note: string; href?: string }> = [
  { label: 'Peer review', note: 'Review proposals, get paid $150 each', href: '/peer-review' },
  { label: 'Journal', note: 'Registered reports, peer reviewed', href: '/journal' },
  { label: 'Token', note: 'Coming soon' },
];

type Look = 'pills' | 'explore';

const LOOK_KEY = 'rh-site-nav-look';

/**
 * Which look to show while the two are compared: `?nav=explore` for one
 * Explore menu, `?nav=pills` for a pill each (the default). Kept for the tab,
 * so it holds as you move between pages.
 */
function useLook(): Look {
  const [look, setLook] = useState<Look>('pills');
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('nav');
    if (asked === 'explore' || asked === 'pills') sessionStorage.setItem(LOOK_KEY, asked);
    if (sessionStorage.getItem(LOOK_KEY) === 'explore') setLook('explore');
  }, []);
  return look;
}

const PILL =
  'inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap px-3.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-500/50';

/** Round grey pills in the app's top bar; square ones on the Square, as its buttons are. */
const SHAPE = {
  round: 'rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900',
  square: 'bg-navy/[0.05] text-navy hover:bg-navy/10',
} as const;

/** The page you're on, and the Explore pill while its menu is open. */
const ON = { round: '!bg-gray-200 !text-gray-900', square: '!bg-navy/10' } as const;
const OPEN = {
  round: 'data-[state=open]:bg-gray-200 data-[state=open]:text-gray-900',
  square: 'data-[state=open]:bg-navy/10',
} as const;

function SoonTag() {
  return (
    <span className="rounded-full bg-white/80 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
      Soon
    </span>
  );
}

/**
 * Peer review, Journal and Token (coming soon) beside the logo, on every page
 * and on the Square: a pill each from 1024px up, in the way anthropic.com
 * lines up its sections, and one Explore menu on narrower screens, where
 * they don't fit. `?nav=explore` shows the Explore menu at every width, to
 * compare the two.
 */
export function SiteNav({ shape = 'round' }: { readonly shape?: keyof typeof SHAPE }) {
  const look = useLook();
  const pathname = usePathname();
  const isOn = (href?: string) => href != null && pathname.startsWith(href);

  return (
    <>
      {look === 'pills' && (
        <nav aria-label="Site" className="hidden items-center gap-1.5 lg:!flex">
          {PLACES.map(({ label, href }) =>
            href ? (
              <Link
                key={label}
                href={href}
                aria-current={isOn(href) ? 'page' : undefined}
                className={cn(PILL, SHAPE[shape], isOn(href) && ON[shape])}
              >
                {label}
              </Link>
            ) : (
              <span
                key={label}
                aria-disabled="true"
                title="Coming soon"
                className={cn(PILL, SHAPE[shape], 'pointer-events-none opacity-60')}
              >
                {label}
                <SoonTag />
              </span>
            )
          )}
        </nav>
      )}
      <div className={cn('flex', look === 'pills' && 'lg:!hidden')}>
        <ExploreMenu shape={shape} />
      </div>
    </>
  );
}

/** The same places in one menu, each with a line on what it is. */
function ExploreMenu({ shape }: { readonly shape: keyof typeof SHAPE }) {
  return (
    <BaseMenu
      align="start"
      sideOffset={8}
      className="w-72 rounded-xl p-1.5 shadow-lg"
      trigger={
        <button type="button" className={cn(PILL, SHAPE[shape], OPEN[shape], 'pr-2.5')}>
          Explore
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      }
    >
      {PLACES.map(({ label, note, href }) =>
        href ? (
          <DropdownMenu.Item key={label} asChild>
            <Link href={href} className={cn(MENU_ROW, 'items-start')}>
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
