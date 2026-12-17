'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  BookOpen,
  Bot,
  ChevronDown,
  Coins,
  FileText,
  Megaphone,
  Star,
  type LucideIcon,
} from 'lucide-react';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { cn } from '@/utils/styles';
import { MENU_ROW } from '../components/HelpMenuItems';
import { ExploreVisual, type ExploreVisualKey } from './ExploreVisuals';

type Place = {
  label: string;
  about: string;
  href: string;
  icon: LucideIcon;
  visual: ExploreVisualKey;
};

/**
 * The Explore menu's places, in one list. `about` shows beside the list for
 * the row under the pointer, worded from each page's own description.
 */
const PLACES: ReadonlyArray<Place> = [
  {
    label: 'RFPs',
    about: 'Open calls for research, each with funding behind it. Apply with a proposal.',
    href: '/fund',
    icon: Megaphone,
    visual: 'rfps',
  },
  {
    label: 'Proposals',
    about: 'Research raising funds right now. Fund one, or post your own.',
    href: '/proposals',
    icon: FileText,
    visual: 'proposals',
  },
  {
    label: 'Peer review',
    about: 'Get paid $150 to review a proposal. See which ones need reviewers.',
    href: '/peer-review',
    icon: Star,
    visual: 'peer-review',
  },
  {
    label: 'Journal',
    about: 'Funded research, published as peer-reviewed registered reports.',
    href: '/journal',
    icon: BookOpen,
    visual: 'journal',
  },
  {
    label: 'Token',
    about: 'ResearchCoin: hold it to earn Funding Credits, fund research and govern ResearchHub.',
    href: '/token',
    icon: Coins,
    visual: 'token',
  },
  {
    label: 'Agents',
    about: 'Connect Claude, ChatGPT or another AI agent to find funding and follow your research.',
    href: '/agents',
    icon: Bot,
    visual: 'agents',
  },
];

type Look = 'icons' | 'visual';

const LOOK_KEY = 'rh-explore-look';

/**
 * Which menu to show while the two are compared: `?explore=icons` for an icon
 * beside each label (the default), `?explore=visual` for plain labels and a
 * small scene of the place above its words in the panel. Kept for the tab,
 * so it holds between pages.
 */
function useLook(): Look {
  const [look, setLook] = useState<Look>('icons');
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('explore');
    if (asked === 'icons' || asked === 'visual') sessionStorage.setItem(LOOK_KEY, asked);
    if (sessionStorage.getItem(LOOK_KEY) === 'visual') setLook('visual');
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

/**
 * An Explore pill beside the logo, on every page and on the Square, that opens
 * the site's places in one list. From tablet up, a panel beside them says what
 * the row under the pointer (or keyboard) is, with a small scene of it in the
 * visual look; it starts on the page you're on, else the first. Phones have no
 * hover, so they get the list alone. Its parent moves it 4px down
 * (translate-y-1), so its label lines up with the logo's wordmark, which sits
 * below the middle of the logo under the flask.
 */
export function SiteNav({ shape = 'round' }: { readonly shape?: keyof typeof SHAPE }) {
  const look = useLook();
  const pathname = usePathname();
  const isOn = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const here = PLACES.find((place) => isOn(place.href));
  const [shown, setShown] = useState<Place>(here ?? PLACES[0]);
  const visual = look === 'visual';

  return (
    <BaseMenu
      align="start"
      sideOffset={8}
      onOpenChange={(open) => open && setShown(here ?? PLACES[0])}
      className="flex gap-1.5 rounded-xl p-1.5 shadow-lg"
      trigger={
        <button type="button" className={cn(PILL, SHAPE[shape], here && ON[shape])}>
          Explore
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      }
    >
      <div className="w-40">
        {PLACES.map((place) => {
          const Icon = place.icon;
          return (
            <DropdownMenu.Item key={place.label} asChild onFocus={() => setShown(place)}>
              <Link
                href={place.href}
                aria-current={isOn(place.href) ? 'page' : undefined}
                className={cn(MENU_ROW, 'text-gray-900', isOn(place.href) && 'font-medium')}
              >
                {!visual && <Icon className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />}
                {place.label}
              </Link>
            </DropdownMenu.Item>
          );
        })}
      </div>
      <div
        aria-hidden="true"
        className={cn(
          'hidden rounded-lg bg-gray-50 tablet:!block',
          visual ? 'w-60 p-2' : 'w-56 p-3.5'
        )}
      >
        {visual && <ExploreVisual name={shown.visual} />}
        <div className={cn(visual && 'px-1.5 pb-1 pt-2.5')}>
          <p className="text-sm font-medium text-gray-900">{shown.label}</p>
          <p className="mt-1 text-[13px] leading-snug text-gray-600">{shown.about}</p>
        </div>
      </div>
    </BaseMenu>
  );
}
