'use client';

import { useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  ChevronRight,
  FileText,
  MoveRight,
  Newspaper,
  Plus,
  Star,
  type LucideIcon,
} from 'lucide-react';
import { useOptionalAIMode } from '@/components/AIMode/AIModeContext';
import { AssistantActivityDot } from '@/components/AgentChat/AssistantActivityDot';
import { SHOW_DRAFTS_EVENT } from '@/components/Funding/dashboard/DraftsCarousel';
import { useFundingDrafting } from '@/components/Funding/useFundingDrafting';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useFundingNotes } from '@/contexts/FundingNotesContext';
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

/** The signed-in user's drafts in the ☰ menu; the rest are in My funding. */
const DRAFTS_SHOWN = 8;

/**
 * The user's drafts, as a row that opens the most recent eight: each opens in
 * the workspace, where the one open is marked, with a dot on the one the
 * assistant is writing; then all of them in My funding. No row without an
 * organization to draft in or with nothing drafted: Publish, just above,
 * starts one. The documents are the ones the app has loaded for the user.
 */
export function DraftsSubmenu() {
  const { drafts, status, refresh } = useFundingNotes();
  const { openDraft } = useFundingDrafting();
  const aiMode = useOptionalAIMode();
  const target = aiMode?.target;
  const workingNoteId = aiMode?.workingNoteId ?? null;
  const activeNoteId = target?.kind === 'document' ? target.noteId : null;

  if (status === 'off' || (status === 'ready' && drafts.length === 0)) return null;
  // The open document keeps its row, even when it is older than the rest.
  const shown = drafts.filter((note, index) => index < DRAFTS_SHOWN || note.id === activeNoteId);

  return (
    <SideSubmenu
      icon={FileText}
      label="Drafts"
      width={320}
      trailing={
        status === 'ready' ? (
          <span className="text-xs tabular-nums text-gray-400">{drafts.length}</span>
        ) : undefined
      }
    >
      {status === 'loading' ? (
        <div aria-busy="true" aria-label="Loading your drafts">
          {['w-[70%]', 'w-[55%]'].map((rowWidth) => (
            <div key={rowWidth} className="flex items-center gap-2.5 px-2.5 py-2.5">
              <div className="h-4 w-4 shrink-0 animate-pulse rounded bg-gray-100" />
              <div className={cn('h-3 animate-pulse rounded bg-gray-100', rowWidth)} />
            </div>
          ))}
        </div>
      ) : status === 'error' ? (
        <>
          <p className="px-2.5 py-2 text-[13px] text-gray-500">Couldn’t load your drafts.</p>
          <DropdownMenu.Item
            className={cn(MENU_ROW, 'font-medium text-primary-600')}
            // Stays open, to show them once they load.
            onSelect={(event) => {
              event.preventDefault();
              void refresh();
            }}
          >
            Try again
          </DropdownMenu.Item>
        </>
      ) : (
        <>
          {shown.map((note) => {
            const active = note.id === activeNoteId;
            return (
              <DropdownMenu.Item
                key={note.id}
                className={cn(MENU_ROW, active && 'bg-gray-50 font-medium text-gray-900')}
                // The open document stays on the chat it is on.
                onSelect={() => !active && openDraft(note)}
              >
                <FileText className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{note.title?.trim() || 'Untitled'}</span>
                {note.id === workingNoteId && (
                  <AssistantActivityDot state="working" className="shrink-0" />
                )}
              </DropdownMenu.Item>
            );
          })}
          <MenuSeparator />
          <DropdownMenu.Item
            asChild
            onSelect={() => {
              // Already on My funding, a client navigation does not remount
              // the section; elsewhere the hash scrolls to it.
              if (window.location.pathname === '/my-funding') {
                window.dispatchEvent(new Event(SHOW_DRAFTS_EVENT));
              }
            }}
          >
            <Link href="/my-funding#drafts" className={cn(MENU_ROW, 'text-gray-600')}>
              <span className="flex-1">All drafts in My funding</span>
              <MoveRight className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
            </Link>
          </DropdownMenu.Item>
        </>
      )}
    </SideSubmenu>
  );
}

/** USD or RSC, for money shown across the site. Stays open as it switches, a control rather than a link. */
export function CurrencyRow() {
  const { showUSD, toggleCurrency } = useCurrencyPreference();
  const currency = showUSD ? 'USD' : 'RSC';
  return (
    <div className="flex items-center justify-between py-1 pl-2.5 pr-1">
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
