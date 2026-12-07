'use client';

import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ArrowUpRight, Bot, Megaphone, Sprout } from 'lucide-react';
import { useChangelogSeen } from '@/components/changelog/useChangelogSeen';
import { RESOURCE_LINKS } from './helpLinks';

/** A row of a menu built on `BaseMenu`: the sidebar's help menu and the top bar's menus. */
export const MENU_ROW =
  'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-gray-700 outline-none transition-colors data-[highlighted]:bg-gray-50';

export const MENU_SEPARATOR = 'mx-1 my-1.5 h-px bg-gray-100';

/**
 * "Help & resources" as menu items: what's new, connecting an AI agent, the Endowment and the
 * resource links. The sidebar's help menu and the top bar's menus list these
 * same rows.
 */
export function HelpMenuItems() {
  const { hasSeen, markSeen } = useChangelogSeen();

  return (
    <>
      <DropdownMenu.Item asChild onSelect={markSeen}>
        <Link href="/changelog" className={MENU_ROW}>
          <Megaphone className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <span className="flex-1">What’s new</span>
          {!hasSeen && (
            <span className="rounded-full bg-orange-50 px-1.5 text-[11px] font-semibold text-orange-700">
              New
            </span>
          )}
        </Link>
      </DropdownMenu.Item>
      <DropdownMenu.Item asChild>
        <Link href="/agents" className={MENU_ROW}>
          <Bot className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <span className="flex-1">Connect AI agent</span>
        </Link>
      </DropdownMenu.Item>
      <DropdownMenu.Item asChild>
        <Link href="/endowment" className={MENU_ROW}>
          <Sprout className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
          <span className="flex-1">Endowment</span>
        </Link>
      </DropdownMenu.Item>
      {RESOURCE_LINKS.map(({ label, href, icon: Icon }) => (
        <DropdownMenu.Item key={label} asChild>
          <a href={href} target="_blank" rel="noopener noreferrer" className={MENU_ROW}>
            <Icon className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
            <span className="flex-1">{label}</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden="true" />
          </a>
        </DropdownMenu.Item>
      ))}
    </>
  );
}
