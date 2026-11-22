'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { useAIMode } from './AIModeContext';
import { untitledDraftTitle } from './copy';
import { genericRfpGuide, type RfpGuide } from './rfpGuide';
import { clearHandedOffPrompt, readHandedOffPrompt } from './promptHandoff';
import { readHandedOffRfp, readHandedOffRfpGuide } from './rfpHandoff';
import { rememberWorkspaceView } from './shell/workspaceView';
import { useFundingIntent } from './start/useFundingIntent';
import { mostRecentChat, useWorkspaceTarget } from './useWorkspaceTarget';
import { documentTarget, type WorkspaceTarget } from './workspaceUrl';
import {
  createFundingDraft,
  DOCUMENT_TYPE_BY_INTENT,
} from '@/components/Funding/createFundingDraft';
import type { FundingIntent } from '@/components/Funding/fundingDirection';
import { useAuthModalContext } from '@/contexts/AuthModalContext';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import { useFundingNotes } from '@/contexts/FundingNotesContext';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { useUser } from '@/contexts/UserContext';
import { useAgentChatList, type UseAgentChatListResult } from '@/hooks/useAgentChat';
import { useChatSession, type ChatSession } from '@/hooks/useChatSession';
import { getChatTransport } from '@/services/chatTransport';
import type { AgentChat, ChatNoteRef } from '@/types/agentChat';
import type { SelectedGrantDetails } from '@/types/grant';
import type { Note } from '@/types/note';

/** Matches the chat hook's own poll cadence, so a background turn's dot clears as fast as the open one. */
const LIST_POLL_INTERVAL_MS = 5000;

export interface AIModeChatState extends ChatSession {
  readonly target: WorkspaceTarget;
  /** The open chat; null on the start screen, on a new chat, and while the latest is being found. */
  readonly chatId: number | null;
  /**
   * Start the draft without the assistant: an empty document, opened on its
   * own, with no chat until the user asks for one.
   */
  readonly startBlank: () => Promise<void>;
  /** The blank draft is being created. */
  readonly startingBlank: boolean;
  /** A blank draft can be started: the organization it goes in has loaded, and none is under way. */
  readonly canStartBlank: boolean;
  /** The open document's most recent chat is being looked up. */
  readonly resolvingChat: boolean;
  /** The open document's chats; empty on the start screen. */
  readonly list: UseAgentChatListResult;
  /** `list` is the open document's, not, for a render after a switch, the previous one's. */
  readonly listReady: boolean;
  /** A chat on the open document has a turn running. */
  readonly anyTurnActive: boolean;
  /**
   * What the next draft is: an RFP (`fund`) or a proposal (`need_funding`).
   * Named by the URL the door led to (`?new=rfp`), else the last one used.
   */
  readonly intent: FundingIntent;
  /** The RFP the next proposal answers, chosen on the start screen. */
  readonly selectedGrant: SelectedGrantDetails | null;
  readonly setSelectedGrant: (grant: SelectedGrantDetails | null) => void;
  /** What the picked RFP expects from a proposal, when its landing page handed that over. */
  readonly rfpGuide: RfpGuide | null;
  /**
   * What the composer opens with on a proposal's start screen once an RFP
   * is picked: the RFP's own starter, or a generic one naming it. Null
   * with no RFP picked, and anywhere but the start screen.
   */
  readonly starterPrompt: string | null;
  /** Open one of the document's chats, or a new one. */
  readonly openChat: (chat: number | 'new') => void;
  /** Rename the open chat. */
  readonly rename: (title: string) => Promise<boolean>;
  /**
   * Delete one of the document's chats; deleting the open one opens the next
   * most recent, or a new chat. The document is never touched.
   */
  readonly deleteChat: (chatId: number) => Promise<boolean>;
  /** The open document; titled from the sidebar's list until it has loaded. */
  readonly note: ChatNoteRef | null;
  /** The open chat's title, a rename shown before the server confirms it; null for a new chat. */
  readonly chatTitle: string | null;
  /**
   * No one is signed in. The start screen is open to them: they can type, and
   * sending, a suggestion or a blank page asks them to log in instead.
   */
  readonly signedOut: boolean;
}

/**
 * Orchestration for the workspace: the open document's chats, the open
 * chat's session, selection through the URL, renames and deletes, and the
 * first message of a new draft, which creates the document and then its
 * chat. The session itself — the chat, its draft and the send path — is
 * `useChatSession`; every chat here is scoped to its document.
 */
export function useAIModeChat(): AIModeChatState {
  const { target: urlTarget, selectTarget } = useAIMode();
  const noteId = urlTarget.kind === 'document' ? urlTarget.noteId : null;
  const documentTransport = noteId != null ? getChatTransport({ noteId }) : null;
  // The start screen has no document yet. Its session still holds the draft
  // text, the model choice and the budget, on the assistant's transport;
  // the first message creates its chat on the new document's instead.
  const transport = documentTransport ?? getChatTransport({ noteId: null });

  const list = useAgentChatList(documentTransport, documentTransport != null);
  const listReady = documentTransport != null && list.scopeKey === documentTransport.key;
  const { target, chatId, resolving } = useWorkspaceTarget(list, documentTransport);
  const refreshList = list.refresh;
  const listRef = useRef(list.chats);
  listRef.current = listReady ? list.chats : [];
  const targetRef = useRef(target);
  targetRef.current = target;

  // ---- what the next draft is ----
  // A Publish menu item, the Drafts "+" or a New RFP / New proposal button
  // leads to the start screen for one side of the money; the URL says which,
  // so the screen does not ask and a reload keeps it. It becomes the side
  // remembered for a bare `/workspace`.
  const [rememberedIntent, rememberIntent] = useFundingIntent();
  const urlIntent = target.kind === 'new' ? (target.intent ?? null) : null;
  useEffect(() => {
    if (urlIntent) rememberIntent(urlIntent);
  }, [urlIntent, rememberIntent]);
  const intent = urlIntent ?? rememberedIntent;
  const [selectedGrant, setSelectedGrant] = useState<SelectedGrantDetails | null>(null);

  // An RFP page's Apply leads here with the RFP named (`?rfp=<id>`) and hands
  // over what it knows of it, so it starts out picked, as if chosen on this
  // screen, with no request for it. It can still be changed. Without the
  // handover (a link opened in another tab) nothing is picked.
  const urlGrantId = target.kind === 'new' ? (target.grantId ?? null) : null;
  // A landing page may hand over what the RFP expects too; it holds only
  // while that RFP stays picked.
  const [handedOffGuide, setHandedOffGuide] = useState<{
    grantId: string;
    guide: RfpGuide;
  } | null>(null);
  useEffect(() => {
    if (urlGrantId == null) return;
    const handedOff = readHandedOffRfp(urlGrantId);
    if (!handedOff) return;
    setSelectedGrant(handedOff);
    const guide = readHandedOffRfpGuide(urlGrantId);
    setHandedOffGuide(guide ? { grantId: urlGrantId, guide } : null);
    AnalyticsService.logEvent(LogEvent.RFP_APPLY_STARTED, {
      grant_id: urlGrantId,
      has_guide: guide != null,
    });
  }, [urlGrantId]);
  // Any picked RFP gets a guide: the one its landing page wrote, or the generic one.
  const rfpGuide = useMemo(() => {
    if (selectedGrant == null) return null;
    if (handedOffGuide?.grantId === selectedGrant.id) return handedOffGuide.guide;
    return genericRfpGuide(selectedGrant);
  }, [selectedGrant, handedOffGuide]);
  const starterPrompt =
    target.kind === 'new' && intent === 'need_funding' && rfpGuide != null
      ? rfpGuide.starter
      : null;

  // ---- the first message of a new draft ----
  // It creates the document, then a chat on it, then goes out there. A note
  // created by an attempt whose chat then failed is kept here, so a retry
  // reuses it rather than leaving a second draft behind. It belongs to the
  // start screen it was made on.
  const { selectedOrg } = useOrganizationContext();
  const fundingNotes = useFundingNotes();
  const { addDraft } = fundingNotes;
  const pendingNoteRef = useRef<Note | null>(null);
  const startScreenKey = target.kind === 'new' ? intent : null;
  useEffect(() => {
    pendingNoteRef.current = null;
  }, [startScreenKey]);
  const draftInitRef = useRef({ intent, selectedGrant, orgSlug: selectedOrg?.slug ?? null });
  draftInitRef.current = { intent, selectedGrant, orgSlug: selectedOrg?.slug ?? null };
  const createDraft = useCallback(async () => {
    const { intent: side, selectedGrant: grant, orgSlug } = draftInitRef.current;
    if (!orgSlug) throw new Error('No organization to create the draft in');
    return createFundingDraft({
      orgSlug,
      title: untitledDraftTitle(side),
      documentType: DOCUMENT_TYPE_BY_INTENT[side],
      // Only its author sees it until it is published.
      grouping: 'PRIVATE',
      selectedGrantId: grant?.id ?? null,
      existingNote: pendingNoteRef.current,
      onNoteCreated: (created) => {
        pendingNoteRef.current = created;
        addDraft(created);
      },
    });
  }, [addDraft]);
  const createDraftTransport = useCallback(async () => {
    const note = await createDraft();
    return getChatTransport({ noteId: note.id });
  }, [createDraft]);

  // ---- a draft written without the assistant ----
  // The same document, empty, opened on its own with no chat yet; the RFP
  // picked on the start screen goes with it.
  const [startingBlank, setStartingBlank] = useState(false);
  const startBlank = useCallback(async () => {
    setStartingBlank(true);
    try {
      const note = await createDraft();
      rememberWorkspaceView(note.id, 'document');
      setSelectedGrant(null);
      selectTarget(documentTarget(note.id, 'new'));
    } catch {
      toast.error('Couldn’t start the draft. Please try again.');
    } finally {
      setStartingBlank(false);
    }
  }, [createDraft, selectTarget]);

  const onChatCreated = useCallback(
    (created: AgentChat) => {
      const current = targetRef.current;
      if (current.kind === 'document') {
        selectTarget(documentTarget(current.noteId, created.conversation_id));
        return;
      }
      const note = pendingNoteRef.current;
      if (note == null) return;
      const grantId = draftInitRef.current.selectedGrant?.id;
      if (grantId != null) {
        AnalyticsService.logEvent(LogEvent.RFP_APPLY_DRAFT_CREATED, {
          grant_id: grantId,
          note_id: note.id,
        });
      }
      // The RFP went with the draft it was picked for.
      setSelectedGrant(null);
      selectTarget(documentTarget(note.id, created.conversation_id));
    },
    [selectTarget]
  );

  const session = useChatSession({
    transport,
    chatId,
    onChatCreated,
    onListStale: refreshList,
    transportForNewChat: target.kind === 'new' ? createDraftTransport : undefined,
  });
  const { chat } = session;
  const clearAttachments = session.attachments.clear;

  // ---- keep the document's chats fresh ----
  // The session refreshes them as the open chat's turns settle; poll while
  // any other chat on the document has a turn running, so its dot clears
  // without the user having to open it.
  const anyTurnActive = listReady && list.chats.some((item) => item.has_active_turn);
  useEffect(() => {
    if (!anyTurnActive) return;
    const timer = setInterval(() => {
      refreshList();
    }, LIST_POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [anyTurnActive, refreshList]);

  // The sidebar opens a document straight on the chat its row names as the
  // most recent; keep that in step as chats are started, used and deleted here.
  const { patch } = fundingNotes;
  const mostRecentChatId =
    listReady && list.access === 'ok' ? (mostRecentChat(list.chats)?.id ?? null) : undefined;
  useEffect(() => {
    if (noteId == null || mostRecentChatId === undefined) return;
    patch(noteId, { latestChatId: mostRecentChatId });
  }, [noteId, mostRecentChatId, patch]);

  // ---- choosing a chat ----
  const openChat = useCallback(
    (next: number | 'new') => {
      const current = targetRef.current;
      if (current.kind === 'document') selectTarget(documentTarget(current.noteId, next));
    },
    [selectTarget]
  );

  // The open chat was deleted somewhere else (or never was on this
  // document): the document opens on its most recent chat instead.
  const chatGone = chatId != null && chat.access === 'not_found';
  useEffect(() => {
    if (!chatGone || noteId == null) return;
    let cancelled = false;
    void refreshList().then(() => {
      if (!cancelled) selectTarget(documentTarget(noteId, 'latest'));
    });
    return () => {
      cancelled = true;
    };
  }, [chatGone, noteId, refreshList, selectTarget]);

  // ---- rename, shown before the server confirms it ----
  // A rename is the user's own words; making them wait for the PATCH just
  // flashes the old title back at them.
  const [pendingTitle, setPendingTitle] = useState<{ chatId: number; title: string } | null>(null);
  const rename = useCallback(
    async (title: string): Promise<boolean> => {
      if (chatId == null) return false;
      setPendingTitle({ chatId, title });
      const renamed = await chat.rename(title);
      setPendingTitle((current) => (current?.chatId === chatId ? null : current));
      if (renamed) refreshList();
      return renamed;
    },
    [chatId, chat, refreshList]
  );
  const listedTitle = listReady
    ? (list.chats.find((item) => item.id === chatId)?.title ?? null)
    : null;
  const chatTitle =
    chatId == null
      ? null
      : pendingTitle?.chatId === chatId
        ? pendingTitle.title
        : (chat.chat?.title ?? listedTitle);

  // ---- delete; the document stays ----
  const deleteChat = useCallback(
    async (id: number): Promise<boolean> => {
      if (documentTransport == null) return false;
      try {
        await documentTransport.deleteChat(id);
      } catch {
        return false;
      }
      clearAttachments(id);
      const current = targetRef.current;
      if (current.kind === 'document' && current.chat === id) {
        const next = mostRecentChat(listRef.current.filter((item) => item.id !== id));
        selectTarget(documentTarget(current.noteId, next?.id ?? 'new'));
      }
      refreshList();
      return true;
    },
    [documentTransport, selectTarget, refreshList, clearAttachments]
  );

  // ---- the open document ----
  const { drafts, published } = fundingNotes;
  const listedTitleOfNote =
    noteId == null
      ? ''
      : ([...drafts, ...published].find((item) => item.id === noteId)?.title ?? '');
  const note = useMemo<ChatNoteRef | null>(
    () => (noteId == null ? null : { id: noteId, title: listedTitleOfNote }),
    [noteId, listedTitleOfNote]
  );

  // ---- a signed-out visitor ----
  // What would start a draft asks them to log in, and keeps what they typed
  // (or the suggestion they picked) in the box for when they are back.
  const { user, isLoading: userLoading } = useUser();
  const { showAuthModal } = useAuthModalContext();
  const signedOut = user == null && !userLoading;
  const { setDraft } = session;
  const askToLogIn = useCallback(
    async (text?: string) => {
      if (typeof text === 'string' && text.trim()) setDraft(text);
      showAuthModal();
    },
    [setDraft, showAuthModal]
  );

  // ---- a prompt handed over from the homepage ----
  // It goes in the box at once, so the visitor sees their words, and goes
  // out as the first message once the composer could send it: the same send
  // as typing it here, which creates the note and its chat. A signed-out
  // visitor is asked to log in first; the prompt waits in the tab until they
  // are back signed in, and is sent then.
  const handOffRef = useRef<'idle' | 'shown' | 'asked' | 'sent'>('idle');
  // Only the RFP start screen it was handed to: the homepage asks for funding.
  const onRfpStartScreen = target.kind === 'new' && intent === 'fund';
  const { send: sessionSend, sendBlocked, composerBusy, draft: composerDraft } = session;
  useEffect(() => {
    if (!onRfpStartScreen || userLoading || handOffRef.current === 'sent') return;
    const prompt = readHandedOffPrompt();
    if (prompt == null) return;
    if (handOffRef.current === 'idle') {
      setDraft(prompt);
      handOffRef.current = 'shown';
      return;
    }
    // Edited (or cleared) before it went out: the box is theirs now, and
    // what they send is up to them.
    if (composerDraft.trim() !== prompt) {
      handOffRef.current = 'sent';
      clearHandedOffPrompt();
      return;
    }
    if (signedOut) {
      if (handOffRef.current !== 'asked') {
        handOffRef.current = 'asked';
        showAuthModal();
      }
      return;
    }
    if (selectedOrg == null || sendBlocked || composerBusy) return;
    handOffRef.current = 'sent';
    clearHandedOffPrompt();
    void sessionSend(prompt);
  }, [
    onRfpStartScreen,
    userLoading,
    signedOut,
    selectedOrg,
    sendBlocked,
    composerBusy,
    composerDraft,
    setDraft,
    showAuthModal,
    sessionSend,
  ]);

  return {
    ...session,
    // The catalog and the budget are the signed-in user's: without them the
    // composer would sit disabled rather than offer to log in.
    ...(signedOut ? { send: askToLogIn, sendBlocked: false, composerBusy: false } : {}),
    target,
    chatId,
    startBlank: signedOut ? askToLogIn : startBlank,
    startingBlank,
    canStartBlank: signedOut || (selectedOrg != null && !startingBlank),
    resolvingChat: resolving,
    list,
    listReady,
    anyTurnActive,
    intent,
    selectedGrant,
    setSelectedGrant,
    rfpGuide,
    starterPrompt,
    openChat,
    rename,
    deleteChat,
    note,
    chatTitle,
    signedOut,
  };
}
