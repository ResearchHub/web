'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import { ArrowUpRight, BookOpen, CalendarDays, LifeBuoy, Mail, Megaphone } from 'lucide-react';
import { useChangelogSeen } from '@/components/changelog/useChangelogSeen';
import { CONTACT_EMAIL } from '@/constants/concierge';
import {
  ABOUT_LINKS,
  BOOKING_URL,
  DISCORD_URL,
  DOCS_URL,
  SOCIAL_LINKS,
  SUPPORT_FORM_URL,
} from './helpLinks';

/** A row of a menu built on `BaseMenu`: the top bar's menus and the help card. */
export const MENU_ROW =
  'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-gray-700 outline-none transition-colors data-[highlighted]:bg-gray-50';

export const MENU_SEPARATOR = 'mx-1 my-1.5 h-px bg-gray-100';

const ROW_ICON = 'h-4 w-4 shrink-0 text-gray-500';

/** Discord's own icon is in the card's Contact us rows; its footer row has the others. */
const FOOTER_SOCIALS = SOCIAL_LINKS.filter(({ label }) => label !== 'Discord');

function Label({ children }: { readonly children: ReactNode }) {
  return (
    <DropdownMenu.Label className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-gray-500">
      {children}
    </DropdownMenu.Label>
  );
}

/** A row that opens another site in a new tab, marked with an arrow. */
function OutRow({
  href,
  icon,
  children,
}: {
  readonly href: string;
  readonly icon: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <DropdownMenu.Item asChild>
      <a href={href} target="_blank" rel="noopener noreferrer" className={MENU_ROW}>
        {icon}
        <span className="flex-1">{children}</span>
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden="true" />
      </a>
    </DropdownMenu.Item>
  );
}

/**
 * The help card's rows (see HelpBarButton): Help (how ResearchHub works, what's
 * new, reporting a problem), then Contact us (a call, an email, Discord), then
 * our social accounts with About and the legal pages.
 */
export function HelpMenuItems() {
  const { hasSeen, markSeen } = useChangelogSeen();

  return (
    <>
      <Label>Help</Label>
      <OutRow href={DOCS_URL} icon={<BookOpen className={ROW_ICON} aria-hidden="true" />}>
        How ResearchHub works
      </OutRow>
      <DropdownMenu.Item asChild onSelect={markSeen}>
        <Link href="/changelog" className={MENU_ROW}>
          <Megaphone className={ROW_ICON} aria-hidden="true" />
          <span className="flex-1">What’s new</span>
          {!hasSeen && (
            <span className="rounded-full bg-orange-50 px-1.5 text-[11px] font-semibold text-orange-700">
              New
            </span>
          )}
        </Link>
      </DropdownMenu.Item>
      <OutRow href={SUPPORT_FORM_URL} icon={<LifeBuoy className={ROW_ICON} aria-hidden="true" />}>
        Report a problem
      </OutRow>

      <DropdownMenu.Separator className={MENU_SEPARATOR} />
      <Label>Contact us</Label>
      <OutRow href={BOOKING_URL} icon={<CalendarDays className={ROW_ICON} aria-hidden="true" />}>
        Book a 15 minute call
      </OutRow>
      <DropdownMenu.Item asChild>
        <a href={`mailto:${CONTACT_EMAIL}`} className={MENU_ROW}>
          <Mail className={ROW_ICON} aria-hidden="true" />
          <span className="flex-1">{CONTACT_EMAIL}</span>
        </a>
      </DropdownMenu.Item>
      <OutRow href={DISCORD_URL} icon={<FontAwesomeIcon icon={faDiscord} className={ROW_ICON} />}>
        Chat with us on Discord
      </OutRow>

      <DropdownMenu.Separator className={MENU_SEPARATOR} />
      <div className="flex items-center px-0.5">
        {FOOTER_SOCIALS.map(({ label, href, icon }) => (
          <DropdownMenu.Item key={label} asChild>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`ResearchHub on ${label}`}
              className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 outline-none transition-colors data-[highlighted]:bg-gray-50 data-[highlighted]:text-gray-800"
            >
              <FontAwesomeIcon icon={icon} className="h-[15px] w-[15px]" />
            </a>
          </DropdownMenu.Item>
        ))}
        <span className="flex-1" />
        <span className="flex items-center gap-1 pr-1.5 text-xs text-gray-500">
          {ABOUT_LINKS.map(({ label, href }, index) => (
            <span key={label} className="flex items-center gap-1">
              {index > 0 && <span aria-hidden="true">·</span>}
              <DropdownMenu.Item asChild>
                <Link
                  href={href}
                  className="inline-flex cursor-pointer items-center rounded outline-none hover:text-gray-800 data-[highlighted]:text-gray-800 data-[highlighted]:underline"
                >
                  {label}
                </Link>
              </DropdownMenu.Item>
            </span>
          ))}
        </span>
      </div>
    </>
  );
}
