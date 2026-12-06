'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import {
  POLL_INTERVAL_MS,
  useAgentChatList,
  type UseAgentChatListResult,
} from '@/hooks/useAgentChat';
import { useChatSession, type ChatSession } from '@/hooks/useChatSession';
import { useRecruitingList, type UseRecruitingListResult } from '@/hooks/useRecruitingList';
import { chatErrorDetail, chatErrorStatus } from '@/services/notebookChat.service';
import { recruitingChatTransport } from '@/services/recruitingChat.service';
import type { AgentChat, AgentChatListItem } from '@/types/agentChat';
import {
  latestActivityListVersion,
  OPEN_CHAT_ACCESS,
  readChatAccess,
  readListSummary,
  type RecruitingChatAccess,
  type RecruitingListSummary,
} from '@/types/recruiting';
import { newSearchHref, searchHref } from './recruitingRoutes';

export interface RecruitingChatState {
  readonly session: ChatSession;
  /** The open search; null for a new one. */
  readonly chatId: number | null;
  /** The user's searches, for the Searches menu. */
  readonly searches: UseAgentChatListResult;
  /** `searches.chats`, newest first, with a rename in flight already shown. */
  readonly searchItems: AgentChatListItem[];
  /** The open search's list. */
  readonly list: UseRecruitingListResult;
  /** What the open chat last said about its list; null before it loads. */
  readonly listSummary: RecruitingListSummary | null;
  /** Whether the recruiter may write in the open chat; open while it loads, or for a new search. */
  readonly chatAccess: RecruitingChatAccess;
  /** `list` is at the newest version the chat has reported: no newer copy is still to come. */
  readonly listIsCurrent: boolean;
  /**
   * People to show: the fetched list's count once it is current, else the
   * chat's own summary. Decides whether the table docks beside the chat.
   */
  readonly peopleCount: number;
  /** The open search's title, a rename shown before the server confirms it. */
  readonly title: string | null;
  readonly openSearch: (chatId: number) => void;
  readonly newSearch: () => void;
  readonly renameSearch: (chatId: number, title: string) => Promise<boolean>;
  /** Deleting the open search goes to a new one. */
  readonly deleteSearch: (chatId: number) => Promise<boolean>;
}

/**
 * Orchestrates one recruiting page: the open search's chat session (the
 * assistant's engine, unchanged), the user's searches, the list beside the
 * chat, and selection through the URL. A search is created by its first
 * message, so an abandoned new-search screen leaves nothing behind.
 */
export function useRecruitingChat(chatId: number | null, enabled: boolean): RecruitingChatState {
  const router = useRouter();
  const transport = recruitingChatTransport;
  const searches = useAgentChatList(transport, enabled);
  const refreshSearches = searches.refresh;

  const onChatCreated = useCallback(
    (created: AgentChat) => {
      // Replaced, not pushed: the new-search screen became this search, so
      // Back should not land on an empty box that no longer means anything.
      router.replace(searchHref(created.conversation_id), { scroll: false });
      void refreshSearches();
    },
    [router, refreshSearches]
  );

  const session = useChatSession({ transport, chatId, onChatCreated });
  const { chat } = session;

  // ---- the list follows the chat ----
  const openChat = chat.chat?.conversation_id === chatId ? chat.chat : null;
  const listSummary = useMemo(() => readListSummary(openChat), [openChat]);
  const chatAccess = useMemo(
    () => (openChat == null ? OPEN_CHAT_ACCESS : readChatAccess(openChat)),
    [openChat]
  );
  const activityVersion = useMemo(
    () => latestActivityListVersion(openChat?.executions ?? []),
    [openChat]
  );
  const serverVersion =
    chatId == null || openChat == null
      ? null
      : Math.max(listSummary?.version ?? 0, activityVersion);
  const list = useRecruitingList(chatId, serverVersion);
  const listIsCurrent =
    list.list != null && serverVersion != null && list.list.version >= serverVersion;
  const peopleCount = listIsCurrent
    ? (list.list?.people.length ?? 0)
    : Math.max(list.list?.people.length ?? 0, listSummary?.count ?? 0);

  // A refill job is no turn, so the chat does not poll for it. Without its own
  // poll a dropped socket, or a job that died without saying so, would leave
  // the list updating for good. Like the chat's poll, one request at a time;
  // while a turn runs the chat's own poll does it.
  const refilling = list.list?.refill.status === 'running';
  const pollRefill = refilling && chat.access === 'ok' && !chat.isBusy;
  const refetchChat = chat.refetch;
  const refreshList = list.refresh;
  useEffect(() => {
    if (!pollRefill) return;
    let inFlight = false;
    const timer = setInterval(() => {
      if (inFlight) return;
      inFlight = true;
      void Promise.all([refetchChat(), refreshList()]).finally(() => {
        inFlight = false;
      });
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [pollRefill, refetchChat, refreshList]);

  // ---- choosing a search ----
  const openSearch = useCallback(
    (id: number) => router.push(searchHref(id), { scroll: false }),
    [router]
  );
  const newSearch = useCallback(() => router.push(newSearchHref(), { scroll: false }), [router]);

  // ---- rename, shown before the server confirms it ----
  const [pendingTitle, setPendingTitle] = useState<{ chatId: number; title: string } | null>(null);
  const renameOpen = chat.rename;
  const renameSearch = useCallback(
    async (id: number, title: string): Promise<boolean> => {
      setPendingTitle({ chatId: id, title });
      let renamed: boolean;
      if (id === chatId) {
        renamed = await renameOpen(title);
      } else {
        try {
          await transport.renameChat(id, title);
          renamed = true;
        } catch {
          renamed = false;
        }
      }
      setPendingTitle((current) => (current?.chatId === id ? null : current));
      if (!renamed) toast.error('Couldn’t rename the search. Please try again.');
      void refreshSearches();
      return renamed;
    },
    [chatId, renameOpen, transport, refreshSearches]
  );

  // ---- delete ----
  const chatIdRef = useRef(chatId);
  chatIdRef.current = chatId;
  const clearAttachments = session.attachments.clear;
  const deleteSearch = useCallback(
    async (id: number): Promise<boolean> => {
      try {
        await transport.deleteChat(id);
      } catch (error) {
        toast.error(
          chatErrorStatus(error) === 409
            ? (chatErrorDetail(error) ?? 'The agent is still working on this search.')
            : 'Couldn’t delete the search. Please try again.'
        );
        return false;
      }
      clearAttachments(id);
      if (chatIdRef.current === id) router.replace(newSearchHref(), { scroll: false });
      void refreshSearches();
      return true;
    },
    [transport, clearAttachments, router, refreshSearches]
  );

  const searchItems = useMemo(
    () =>
      pendingTitle == null
        ? searches.chats
        : searches.chats.map((item) =>
            item.id === pendingTitle.chatId ? { ...item, title: pendingTitle.title } : item
          ),
    [searches.chats, pendingTitle]
  );

  const listedTitle = searches.chats.find((item) => item.id === chatId)?.title ?? null;
  const title =
    chatId == null
      ? null
      : pendingTitle?.chatId === chatId
        ? pendingTitle.title
        : (openChat?.title ?? listedTitle);

  return {
    session,
    chatId,
    searches,
    searchItems,
    list,
    listSummary,
    chatAccess,
    listIsCurrent,
    peopleCount,
    title,
    openSearch,
    newSearch,
    renameSearch,
    deleteSearch,
  };
}
