'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, History, Pencil, Trash2 } from 'lucide-react';
import { ChatTitleField } from '@/components/AIMode/chat/ChatTitleField';
import { BaseModal } from '@/components/ui/BaseModal';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import { RadiatingDot } from '@/components/ui/RadiatingDot';
import { Skeleton } from '@/components/ui/Skeleton';
import type { ChatListAccess } from '@/hooks/useAgentChat';
import type { AgentChatListItem } from '@/types/agentChat';
import { formatTimeAgo } from '@/utils/date';
import { cn } from '@/utils/styles';
import { searchHref } from './recruitingRoutes';

const UNTITLED = 'Untitled search';

interface SearchesMenuProps {
  /** Newest first. */
  readonly searches: AgentChatListItem[];
  readonly access: ChatListAccess;
  readonly activeId: number | null;
  /** Refresh the listing; called when the menu opens. */
  readonly onOpen: () => void;
  readonly onRename: (chatId: number, title: string) => void;
  /** Called only after the user confirms. */
  readonly onDelete: (chatId: number) => void;
}

/**
 * The user's searches, newest first, the open one marked, each with rename
 * (inline) and delete (behind a confirmation). A popover rather than a menu:
 * each row holds a link and its own buttons.
 */
export function SearchesMenu({
  searches,
  access,
  activeId,
  onOpen,
  onRename,
  onDelete,
}: SearchesMenuProps) {
  const [open, setOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [confirming, setConfirming] = useState<AgentChatListItem | null>(null);

  const titleOf = (item: AgentChatListItem) => item.title?.trim() || UNTITLED;

  return (
    <>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setRenamingId(null);
          if (next) onOpen();
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 data-[state=open]:bg-gray-100"
          >
            {/* On a phone the bar has room for the icon only. */}
            <History className="h-4 w-4 text-gray-500 tablet:hidden" aria-hidden="true" />
            <span className="sr-only tablet:not-sr-only">Searches</span>
            <ChevronDown className="hidden h-4 w-4 text-gray-500 tablet:block" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[340px] p-1.5" aria-label="Your searches">
          {access === 'loading' && searches.length === 0 && (
            <div className="space-y-2 p-2" aria-hidden="true">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          )}
          {access === 'error' && searches.length === 0 && (
            <div className="flex items-center justify-between gap-2 px-2.5 py-2">
              <span className="text-sm text-gray-600">Couldn’t load your searches.</span>
              <Button variant="ghost" size="sm" onClick={onOpen}>
                Try again
              </Button>
            </div>
          )}
          {access === 'ok' && searches.length === 0 && (
            <p className="px-2.5 py-2 text-sm text-gray-500">No searches yet.</p>
          )}
          {searches.length > 0 && (
            <ul className="max-h-[60vh] overflow-y-auto">
              {searches.map((item) => {
                const active = item.id === activeId;
                const title = titleOf(item);
                return (
                  <li
                    key={item.id}
                    className={cn(
                      'group flex items-center gap-1 rounded-md pr-1',
                      active ? 'bg-primary-50/70' : 'hover:bg-gray-50'
                    )}
                  >
                    {renamingId === item.id ? (
                      <div className="min-w-0 flex-1 px-1.5 py-1">
                        <ChatTitleField
                          initialValue={item.title ?? ''}
                          className="w-full"
                          onCancel={() => setRenamingId(null)}
                          onCommit={(value) => {
                            setRenamingId(null);
                            const next = value.trim();
                            if (next && next !== (item.title ?? '')) onRename(item.id, next);
                          }}
                        />
                      </div>
                    ) : (
                      <Link
                        href={searchHref(item.id)}
                        scroll={false}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setOpen(false)}
                        className="flex min-w-0 flex-1 items-start gap-2 rounded-md px-2.5 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                      >
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                          {active && (
                            <Check className="h-4 w-4 text-primary-600" aria-label="Open" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span
                              className="min-w-0 truncate text-sm font-medium text-gray-800"
                              title={title}
                            >
                              {title}
                            </span>
                            {item.has_active_turn && (
                              <span
                                role="status"
                                aria-label="The agent is working on this search"
                                className="inline-flex shrink-0"
                              >
                                <RadiatingDot ring size="md" color="bg-primary-500" isRadiating />
                              </span>
                            )}
                          </span>
                          <span className="mt-0.5 block text-xs text-gray-500">
                            {formatTimeAgo(item.updated_date)}
                          </span>
                        </span>
                      </Link>
                    )}
                    {renamingId !== item.id && (
                      <>
                        <RowButton
                          label={`Rename “${title}”`}
                          onClick={() => setRenamingId(item.id)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </RowButton>
                        <RowButton
                          label={`Delete “${title}”`}
                          onClick={() => {
                            setOpen(false);
                            setConfirming(item);
                          }}
                          danger
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </RowButton>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </PopoverContent>
      </Popover>

      <BaseModal
        isOpen={confirming != null}
        onClose={() => setConfirming(null)}
        title="Delete search?"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outlined" size="sm" onClick={() => setConfirming(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                const target = confirming;
                setConfirming(null);
                if (target) onDelete(target.id);
              }}
            >
              Delete
            </Button>
          </div>
        }
      >
        <p className="text-sm text-gray-600">
          “{confirming ? titleOf(confirming) : ''}”, its chat and its list will be deleted. This
          can’t be undone.
        </p>
      </BaseModal>
    </>
  );
}

function RowButton({
  label,
  onClick,
  danger = false,
  children,
}: {
  readonly label: string;
  readonly onClick: () => void;
  readonly danger?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        'flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-gray-100 hover:text-gray-700'
      )}
    >
      {children}
    </button>
  );
}
