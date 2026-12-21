'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { BaseMenu, PHONE_CARD } from '@/components/ui/form/BaseMenu';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/styles';
import { MENU_ROW } from '../components/HelpMenuItems';
import { CONCIERGE } from '@/constants/concierge';
import { openWelcome } from '@/components/modals/Welcome/openWelcome';
import { ExploreTile, ExploreVisual, type ExploreVisualKey } from './ExploreVisuals';

type Place = {
  label: string;
  about: string;
  /** A few words under its name on phones, where `about` won't fit. */
  short: string;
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
    short: 'Open calls raising now',
    href: '/fund',
    visual: 'funding',
    also: ['/proposals'],
  },
  {
    label: 'Peer review',
    about: 'Get paid $150 to review a proposal. See which ones need reviewers.',
    short: 'Earn $150 a review',
    href: '/peer-review',
    visual: 'peer-review',
  },
  {
    label: 'Journal',
    about: 'Funded research, published as peer-reviewed registered reports.',
    short: 'Peer-reviewed results',
    href: '/journal',
    visual: 'journal',
  },
  {
    label: 'Token',
    about: 'ResearchCoin: hold it to earn Funding Credits, fund research and govern ResearchHub.',
    short: 'ResearchCoin',
    href: '/token',
    visual: 'token',
  },
  {
    label: 'Agents',
    about: 'Connect Claude, ChatGPT or another AI agent to find funding and follow your research.',
    short: 'Connect your AI',
    href: '/agents',
    visual: 'agents',
  },
  {
    label: 'Give',
    about: 'Fund research from any donor-advised fund (DAF), by card or by wire.',
    short: 'Give from a DAF',
    href: '/give',
    visual: 'give',
  },
  {
    label: 'SciCon',
    about: 'Talks from SciCon 2026, our conference on how science is funded and shared.',
    short: 'Watch the talks',
    href: '/scicon',
    visual: 'scicon',
  },
];

/**
 * Help, in a quieter row under the places: How it works, which opens the
 * welcome card's walkthrough (openWelcome), the changelog, and a 15 minute
 * call with us in a new tab. Our email is in the footer (SiteFooter).
 */
const HELP_LINKS = [
  { label: 'What’s new', href: '/changelog', newTab: false },
  { label: 'Talk to us', href: CONCIERGE.bookingUrl, newTab: true },
] as const;

/** Centred in thirds of a white card on phones; in a quiet line from tablet up. */
const HELP_ROW =
  'flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg px-1 py-1.5 text-[13px] text-gray-600 outline-none transition-colors data-[highlighted]:bg-gray-50 data-[highlighted]:text-gray-900 tablet:!justify-start tablet:!rounded-md tablet:!px-2.5 tablet:!text-gray-500';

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
 * (HELP), in one line. Phones have no hover, so there every place is a row
 * with a small picture of it at the end (PhonePlaces), on a panel over the dimmed page
 * (phonePanel). From tablet up its parent moves it 4px
 * down (translate-y-1), so its label lines up with the logo's wordmark, which
 * sits below the middle of the logo under the flask; phones show the flask
 * alone, so there it stays centred.
 */
export function SiteNav({ shape = 'round' }: { readonly shape?: keyof typeof SHAPE }) {
  const pathname = usePathname();
  // Known by the time the menu can open, which is only after hydration.
  const isPhone = useMediaQuery('(max-width: 767px)') === true;
  const at = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const isOn = (place: Place) => [place.href, ...(place.also ?? [])].some(at);
  const here = PLACES.find(isOn);
  const [shown, setShown] = useState<Place>(here ?? PLACES[0]);

  return (
    <BaseMenu
      align="start"
      sideOffset={8}
      phonePanel
      onOpenChange={(open) => open && setShown(here ?? PLACES[0])}
      trigger={
        <button type="button" className={cn(PILL, SHAPE[shape], here && ON[shape])}>
          Explore
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      }
    >
      {isPhone ? (
        <PhonePlaces isOn={isOn} />
      ) : (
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
          <div aria-hidden="true" className="w-60 rounded-lg bg-gray-50 p-2">
            <ExploreVisual name={shown.visual} />
            <div className="px-1.5 pb-1 pt-2.5">
              <p className="text-sm font-medium text-gray-900">{shown.label}</p>
              <p className="mt-1 text-[13px] leading-snug text-gray-600">{shown.about}</p>
            </div>
          </div>
        </div>
      )}
      <div
        className={cn(
          PHONE_CARD,
          'mt-2 grid grid-cols-3 tablet:!mt-1.5 tablet:!flex tablet:!items-center tablet:!rounded-none tablet:!border-t tablet:!border-gray-100 tablet:!pt-1.5'
        )}
      >
        <DropdownMenu.Item onSelect={openWelcome} className={HELP_ROW}>
          How it works
        </DropdownMenu.Item>
        {HELP_LINKS.map(({ label, href, newTab }) => (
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

/**
 * Explore on a phone, which has no hover to show one scene at a time: the
 * places in one white card, each row its name and a few words, with a close-up
 * tile of its scene at the end (ExploreTile). The page you're on is named in blue.
 */
function PhonePlaces({ isOn }: { readonly isOn: (place: Place) => boolean }) {
  return (
    <div className={PHONE_CARD}>
      {PLACES.map((place) => {
        const current = isOn(place);
        return (
          <DropdownMenu.Item key={place.label} asChild>
            <Link
              href={place.href}
              aria-current={current ? 'page' : undefined}
              className={cn(MENU_ROW, 'gap-3 py-1.5')}
            >
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    'block text-sm font-medium leading-tight',
                    current ? 'text-primary-600' : 'text-gray-900'
                  )}
                >
                  {place.label}
                </span>
                <span className="mt-0.5 block truncate text-xs text-gray-500">{place.short}</span>
              </span>
              <ExploreTile name={place.visual} />
            </Link>
          </DropdownMenu.Item>
        );
      })}
    </div>
  );
}
