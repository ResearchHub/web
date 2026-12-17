'use client';

import { Fragment, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  BookOpen,
  ChevronDown,
  Coins,
  FileText,
  Megaphone,
  Star,
  type LucideIcon,
} from 'lucide-react';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { cn } from '@/utils/styles';
import { MENU_ROW, MENU_SEPARATOR } from '../components/HelpMenuItems';

type Place = { label: string; note: string; icon: LucideIcon; href?: string };

/**
 * The Explore menu, in groups: funding, then review and publishing, then the
 * token. A place without `href` is coming soon.
 */
const GROUPS: ReadonlyArray<ReadonlyArray<Place>> = [
  [
    { label: 'RFPs', note: 'Open calls with funding to apply for', icon: Megaphone, href: '/fund' },
    { label: 'Proposals', note: 'Research raising funds now', icon: FileText, href: '/proposals' },
  ],
  [
    {
      label: 'Peer review',
      note: 'Review proposals, get paid $150 each',
      icon: Star,
      href: '/peer-review',
    },
    {
      label: 'Journal',
      note: 'Registered reports, peer reviewed',
      icon: BookOpen,
      href: '/journal',
    },
  ],
  [{ label: 'Token', note: 'Coming soon', icon: Coins }],
];

type Look = 'icons' | 'plain';

const LOOK_KEY = 'rh-explore-look';

/**
 * Which menu to show while the two are compared: `?explore=plain` for bare
 * labels, as anthropic.com's menus are; `?explore=icons` for an icon and a
 * line on each (the default). Kept for the tab, so it holds between pages.
 */
function useLook(): Look {
  const [look, setLook] = useState<Look>('icons');
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('explore');
    if (asked === 'icons' || asked === 'plain') sessionStorage.setItem(LOOK_KEY, asked);
    if (sessionStorage.getItem(LOOK_KEY) === 'plain') setLook('plain');
  }, []);
  return look;
}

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

const SOON =
  'rounded-full bg-gray-100 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400';

/**
 * An Explore pill beside the logo, on every page and on the Square, that opens
 * RFPs and Proposals, Peer review and Journal, and Token (coming soon). Its
 * parent moves it 4px down (translate-y-1), so its label lines up with the
 * logo's wordmark, which sits below the middle of the logo under the flask.
 */
export function SiteNav({ shape = 'round' }: { readonly shape?: keyof typeof SHAPE }) {
  const look = useLook();
  const pathname = usePathname();
  const isOn = (href?: string) =>
    href != null && (pathname === href || pathname.startsWith(`${href}/`));
  const onePlaceOn = GROUPS.flat().some((place) => isOn(place.href));
  const plain = look === 'plain';

  return (
    <BaseMenu
      align="start"
      sideOffset={8}
      className={cn('rounded-xl p-1.5 shadow-lg', plain ? 'w-44' : 'w-72')}
      trigger={
        <button type="button" className={cn(PILL, SHAPE[shape], onePlaceOn && ON[shape])}>
          Explore
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      }
    >
      {GROUPS.map((group, i) => (
        <Fragment key={group[0].label}>
          {i > 0 && <DropdownMenu.Separator className={MENU_SEPARATOR} />}
          {group.map((place) => (
            <PlaceRow key={place.label} place={place} plain={plain} on={isOn(place.href)} />
          ))}
        </Fragment>
      ))}
    </BaseMenu>
  );
}

function PlaceRow({
  place: { label, note, icon: Icon, href },
  plain,
  on,
}: {
  readonly place: Place;
  readonly plain: boolean;
  readonly on: boolean;
}) {
  const soon = href == null;
  const body = plain ? (
    <span className={cn('flex items-center gap-1.5', soon ? 'text-gray-400' : 'text-gray-900')}>
      {label}
      {soon && <span className={SOON}>Soon</span>}
    </span>
  ) : (
    <>
      <Icon
        className={cn('mt-0.5 h-4 w-4 shrink-0', soon ? 'text-gray-300' : 'text-gray-500')}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            'flex items-center gap-1.5 font-medium',
            soon ? 'text-gray-400' : 'text-gray-900'
          )}
        >
          {label}
          {soon && <span className={SOON}>Soon</span>}
        </span>
        <span className={cn('block text-xs', soon ? 'text-gray-400' : 'text-gray-500')}>
          {note}
        </span>
      </span>
    </>
  );
  const row = cn(MENU_ROW, !plain && 'items-start gap-3', on && 'bg-gray-50');

  if (soon) {
    return (
      <DropdownMenu.Item disabled className={cn(row, 'cursor-default')}>
        {body}
      </DropdownMenu.Item>
    );
  }
  return (
    <DropdownMenu.Item asChild>
      <Link href={href} aria-current={on ? 'page' : undefined} className={row}>
        {body}
      </Link>
    </DropdownMenu.Item>
  );
}
