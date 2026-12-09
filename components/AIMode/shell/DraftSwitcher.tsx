'use client';

import Link from 'next/link';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, FileText, MoveRight } from 'lucide-react';
import { MENU_ROW, MENU_SEPARATOR } from '@/app/layouts/components/HelpMenuItems';
import { useOptionalAIMode } from '@/components/AIMode/AIModeContext';
import { AssistantActivityDot } from '@/components/AgentChat/AssistantActivityDot';
import { SHOW_DRAFTS_EVENT } from '@/components/Funding/dashboard/DraftsCarousel';
import { useFundingDrafting } from '@/components/Funding/useFundingDrafting';
import { BaseMenu } from '@/components/ui/form/BaseMenu';
import { useFundingNotes } from '@/contexts/FundingNotesContext';
import { cn } from '@/utils/styles';

/** The most recent drafts the menu lists; the rest are in My funding. */
const DRAFTS_SHOWN = 8;

const TITLE_TEXT = 'min-w-0 truncate text-[17px] font-semibold tracking-[-0.2px] text-gray-900';

/**
 * The workspace's open title in the top bar, as a menu of the user's drafts
 * to switch to: the most recent eight, the open one checked and a dot on the
 * one the assistant is writing, then all of them in My funding. With no
 * organization to draft in, or nothing drafted, it is the title alone.
 */
export function DraftSwitcher({ title }: { readonly title: string }) {
  const { drafts, status, refresh } = useFundingNotes();
  const { openDraft } = useFundingDrafting();
  const aiMode = useOptionalAIMode();
  const target = aiMode?.target;
  const workingNoteId = aiMode?.workingNoteId ?? null;
  const activeNoteId = target?.kind === 'document' ? target.noteId : null;

  if (status === 'off' || (status === 'ready' && drafts.length === 0)) {
    return (
      <span className={TITLE_TEXT} title={title}>
        {title}
      </span>
    );
  }

  // The open document keeps its row, even when it is older than the rest.
  const shown = drafts.filter((note, index) => index < DRAFTS_SHOWN || note.id === activeNoteId);

  return (
    <BaseMenu
      align="start"
      sideOffset={8}
      className="w-[320px] rounded-xl p-1.5 shadow-lg"
      trigger={
        <button
          type="button"
          aria-label={`${title}, switch draft`}
          className="-ml-1.5 flex min-w-0 items-center gap-1 rounded-lg px-1.5 py-1 transition-colors hover:bg-gray-100 data-[state=open]:bg-gray-100"
        >
          <span className={TITLE_TEXT}>{title}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
        </button>
      }
    >
      <DropdownMenu.Label className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-gray-400">
        Your drafts
      </DropdownMenu.Label>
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
        shown.map((note) => {
          const active = note.id === activeNoteId;
          return (
            <DropdownMenu.Item
              key={note.id}
              className={cn(MENU_ROW, active && 'font-medium text-gray-900')}
              // The open document stays on the chat it is on.
              onSelect={() => !active && openDraft(note)}
            >
              <FileText className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{note.title?.trim() || 'Untitled'}</span>
              {note.id === workingNoteId && (
                <AssistantActivityDot state="working" className="shrink-0" />
              )}
              {active && <Check className="h-4 w-4 shrink-0 text-primary-600" aria-label="Open" />}
            </DropdownMenu.Item>
          );
        })
      )}
      <DropdownMenu.Separator className={MENU_SEPARATOR} />
      <DropdownMenu.Item
        asChild
        onSelect={() => {
          // Already on My funding, a client navigation does not remount the
          // section; elsewhere the hash scrolls to it.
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
    </BaseMenu>
  );
}
