'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { cn } from '@/utils/styles';
import { MENU_ROW } from '../components/HelpMenuItems';
import { CONCIERGE } from '@/constants/concierge';
import { DOCS_URL } from '../components/helpLinks';
import { ExploreVisual, type ExploreVisualKey } from './ExploreVisuals';

type Place = {
  label: string;
  about: string;
  href: string;
  visual: ExploreVisualKey;
  /** Other pages it stands for, marked as current there too. */
  also?: ReadonlyArray<string>;
};

/**
 * The Explore menu's places, in one list. Beside the list, the row under the
 * pointer shows its scene (`visual`) and `about`, worded from each page's own
 * description.
 */
const PLACES: ReadonlyArray<Place> = [
  {
    label: 'Funding',
    about: 'Open RFPs and proposals raising funds now. Apply, or fund one.',
    href: '/fund',
    visual: 'funding',
    also: ['/proposals'],
  },
  {
    label: 'Peer review',
    about: 'Get paid $150 to review a proposal. See which ones need reviewers.',
    href: '/peer-review',
    visual: 'peer-review',
  },
  {
    label: 'Journal',
    about: 'Funded research, published as peer-reviewed registered reports.',
    href: '/journal',
    visual: 'journal',
  },
  {
    label: 'Token',
    about: 'ResearchCoin: hold it to earn Funding Credits, fund research and govern ResearchHub.',
    href: '/token',
    visual: 'token',
  },
  {
    label: 'Agents',
    about: 'Connect Claude, ChatGPT or another AI agent to find funding and follow your research.',
    href: '/agents',
    visual: 'agents',
  },
  {
    label: 'Give',
    about: 'Fund research from any donor-advised fund (DAF), by card or by wire.',
    href: '/give',
    visual: 'give',
  },
];

/**
 * Help, in a quieter row under the places: the docs and a 15 minute call with
 * us (both in a new tab), and the changelog. Plain links, so opening the menu
 * fetches nothing for them. Our email is in the footer (SiteFooter).
 */
const HELP = [
  { label: 'How it works', href: DOCS_URL, newTab: true },
  { label: 'What’s new', href: '/changelog', newTab: false },
  { label: 'Talk to us', href: CONCIERGE.bookingUrl, newTab: true },
] as const;

const HELP_ROW =
  'flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-[13px] text-gray-500 outline-none transition-colors data-[highlighted]:bg-gray-50 data-[highlighted]:text-gray-900';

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
 * the site's places in one list. From tablet up, a panel beside them shows a
 * small scene of the row under the pointer (or keyboard) and says what it is;
 * it starts on the page you're on, else the first. Under them, a row of help
 * (HELP), in one line from tablet up and stacked on phones. Phones have no
 * hover, so they get the list alone. From tablet up its parent moves it 4px
 * down (translate-y-1), so its label lines up with the logo's wordmark, which
 * sits below the middle of the logo under the flask; phones show the flask
 * alone, so there it stays centred.
 */
export function SiteNav({ shape = 'round' }: { readonly shape?: keyof typeof SHAPE }) {
  const pathname = usePathname();
  const at = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const isOn = (place: Place) => [place.href, ...(place.also ?? [])].some(at);
  const here = PLACES.find(isOn);
  const [shown, setShown] = useState<Place>(here ?? PLACES[0]);

  return (
    <BaseMenu
      align="start"
      sideOffset={8}
      onOpenChange={(open) => open && setShown(here ?? PLACES[0])}
      className="rounded-xl p-1.5 shadow-lg"
      trigger={
        <button type="button" className={cn(PILL, SHAPE[shape], here && ON[shape])}>
          Explore
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      }
    >
      <div className="flex gap-1.5">
        <div className="w-40">
          {PLACES.map((place) => (
            <DropdownMenu.Item key={place.label} asChild onFocus={() => setShown(place)}>
              <Link
                href={place.href}
                aria-current={isOn(place) ? 'page' : undefined}
                className={cn(MENU_ROW, 'text-gray-900', isOn(place) && 'font-medium')}
              >
                {place.label}
              </Link>
            </DropdownMenu.Item>
          ))}
        </div>
        <div aria-hidden="true" className="hidden w-60 rounded-lg bg-gray-50 p-2 tablet:!block">
          <ExploreVisual name={shown.visual} />
          <div className="px-1.5 pb-1 pt-2.5">
            <p className="text-sm font-medium text-gray-900">{shown.label}</p>
            <p className="mt-1 text-[13px] leading-snug text-gray-600">{shown.about}</p>
          </div>
        </div>
      </div>
      <div className="mt-1.5 flex flex-col border-t border-gray-100 pt-1.5 tablet:!flex-row tablet:!items-center">
        {HELP.map(({ label, href, newTab }) => (
          <DropdownMenu.Item key={label} asChild>
            {href.startsWith('/') ? (
              <Link href={href} className={HELP_ROW}>
                {label}
              </Link>
            ) : (
              <a
                href={href}
                className={HELP_ROW}
                {...(newTab && { target: '_blank', rel: 'noopener noreferrer' })}
              >
                {label}
                {newTab && <ArrowUpRight className="h-3 w-3 text-gray-400" aria-hidden="true" />}
              </a>
            )}
          </DropdownMenu.Item>
        ))}
      </div>
    </BaseMenu>
  );
}
