'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { toast } from 'react-hot-toast';
import { useAIMode } from './AIModeContext';
import { SIGN_IN_TO_DRAFT, untitledDraftTitle } from './copy';
import { genericRfpGuide, type RfpGuide } from './rfpGuide';
import {
  clearHandedOffPrompt,
  forgetOrcidChoice,
  readHandedOffChoices,
  readHandedOffPrompt,
} from './promptHandoff';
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
import { connectOrcidAccount } from '@/components/Orcid/lib/services/orcid.service';
import { useOrcidCallback } from '@/components/Orcid/lib/hooks/useOrcidCallback';
import { clearReturnPath, rememberReturnPath } from '@/utils/authReturn';
import { useAuthModalContext } from '@/contexts/AuthModalContext';
import AnalyticsService, { LogEvent } from '@/services/analytics.service';
import { useFundingNotes } from '@/contexts/FundingNotesContext';
import { useOrganizationContext } from '@/contexts/OrganizationContext';
import { useUser } from '@/contexts/UserContext';
import { useAgentChatList, type UseAgentChatListResult } from '@/hooks/useAgentChat';
import { useChatSession, type ChatSession } from '@/hooks/useChatSession';
import { getAgentChatTransport, getChatTransport } from '@/services/chatTransport';
import type { AgentChat, ChatNoteRef } from '@/types/agentChat';
import type { SelectedGrantDetails } from '@/types/grant';
import type { Note } from '@/types/note';
import { isCopilotKitChatEnabled } from '@/utils/featureFlags';

/** Matches the chat hook's own poll cadence, so a background turn's dot clears as fast as the open one. */
const LIST_POLL_INTERVAL_MS = 5000;
/**
 * How long a prompt handed over from the homepage shows as sent while it
 * still waits to go out (for the organization, the allowance or the model
 * catalog); after that the start screen comes back with it in the box.
 */
const HANDOFF_WAIT_MS = 10_000;

/** A prompt handed over from the homepage that has gone out as a new draft's first message. */
interface SentHandOff {
  readonly text: string;
  /** The draft it started, once created. */
  readonly noteId: number | null;
  /**
   * `sending` until the page has opened its draft (the start screen is the
   * target till then), `opened` once it has, `shown` once its chat has it.
   */
  readonly stage: 'sending' | 'opened' | 'shown';
}

// The handed-over prompt lives in session storage, which nothing announces
// changes to: it is read again on every render. The server has none.
const subscribeToNothing = () => () => {};
const noPromptOnServer = () => null;

/**
 * A document's chat transport. The CopilotKit chat sends through the chat's
 * AG-UI agent, which then streams the turn it started to the transcript.
 */
function documentChatTransport(noteId: number) {
  return isCopilotKitChatEnabled() ? getAgentChatTransport(noteId) : getChatTransport({ noteId });
}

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
  /** The open document; titled from the documents listing until it has loaded. */
  readonly note: ChatNoteRef | null;
  /** The open chat's title, a rename shown before the server confirms it; null for a new chat. */
  readonly chatTitle: string | null;
  /**
   * No one is signed in. The start screen is open to them: they can type, and
   * sending, a suggestion or a blank page asks them to log in instead.
   */
  readonly signedOut: boolean;
  /**
   * A prompt handed over from the homepage, from the moment the page opens on
   * it until the chat it starts has it: the pane shows it as sent, with the
   * assistant at work, in place of the start screen. Null otherwise, and for
   * a signed-out visitor, who logs in on the start screen first.
   */
  readonly handOffPrompt: string | null;
  /**
   * The draft a handed-over prompt started, while it is open: its chat
   * already shows the prompt, so it is not held back for the document.
   */
  readonly handOffNoteId: number | null;
  /** The chat a new draft's first message started, while this page has been open; null before. */
  readonly startedChatId: number | null;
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
  const documentTransport = noteId != null ? documentChatTransport(noteId) : null;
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
  // The prompt under the top bar's +, the Drafts "+" or a New RFP / New
  // proposal button leads to the start screen for one side of the money; the
  // URL says which, so the screen does not ask and a reload keeps it. It
  // becomes the side remembered for a bare `/workspace`.
  const [rememberedIntent, rememberIntent] = useFundingIntent();
  const urlIntent = target.kind === 'new' ? (target.intent ?? null) : null;
  useEffect(() => {
    if (urlIntent) rememberIntent(urlIntent);
  }, [urlIntent, rememberIntent]);
  const intent = urlIntent ?? rememberedIntent;
  const [pickedGrant, setPickedGrant] = useState<SelectedGrantDetails | null>(null);
  // It answers a proposal: switched to an RFP of the user's own, the start
  // screen sets it aside, and has it again on the way back.
  const selectedGrant = intent === 'need_funding' ? pickedGrant : null;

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
    setPickedGrant(handedOff);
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
  const starterPrompt = target.kind === 'new' && rfpGuide != null ? rfpGuide.starter : null;

  // ---- the first message of a new draft ----
  // It creates the document, then a chat on it, then goes out there. A note
  // created by an attempt whose chat then failed is kept here, so a retry
  // reuses it rather than leaving a second draft behind. It belongs to the
  // start screen it was made on.
  const { selectedOrg } = useOrganizationContext();
  const fundingNotes = useFundingNotes();
  const { addDraft } = fundingNotes;
  const pendingNoteRef = useRef<Note | null>(null);
  // A prompt handed over from the homepage, once it has gone out (see below).
  const [sentHandOff, setSentHandOff] = useState<SentHandOff | null>(null);
  const [startedChatId, setStartedChatId] = useState<number | null>(null);
  const startScreenKey = target.kind === 'new' ? intent : null;
  useEffect(() => {
    pendingNoteRef.current = null;
  }, [startScreenKey]);
  const draftInitRef = useRef({ intent, selectedGrant, orgSlug: selectedOrg?.slug ?? null });
  draftInitRef.current = { intent, selectedGrant, orgSlug: selectedOrg?.slug ?? null };
  // The visibility a prompt from the homepage came with, for the draft it starts.
  const handOffIsPublicRef = useRef<boolean | undefined>(undefined);
  const createDraft = useCallback(async () => {
    const { intent: side, selectedGrant: grant, orgSlug } = draftInitRef.current;
    const isPublic = handOffIsPublicRef.current;
    if (!orgSlug) throw new Error('No organization to create the draft in');
    return createFundingDraft({
      orgSlug,
      title: untitledDraftTitle(side),
      documentType: DOCUMENT_TYPE_BY_INTENT[side],
      // Only its author sees it until it is published.
      grouping: 'PRIVATE',
      selectedGrantId: grant?.id ?? null,
      details:
        side === 'need_funding' && isPublic != null
          ? { preregistrationSettings: { isPublic } }
          : undefined,
      existingNote: pendingNoteRef.current,
      onNoteCreated: (created) => {
        pendingNoteRef.current = created;
        handOffIsPublicRef.current = undefined;
        addDraft(created);
      },
    });
  }, [addDraft]);
  const createDraftTransport = useCallback(async () => {
    const note = await createDraft();
    return documentChatTransport(note.id);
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
      setPickedGrant(null);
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
      setPickedGrant(null);
      setSentHandOff((sent) => (sent && sent.noteId == null ? { ...sent, noteId: note.id } : sent));
      setStartedChatId(created.conversation_id);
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

  // The ☰ menu's Drafts opens a document straight on the chat its row names
  // as the most recent; keep that in step as chats are started, used and deleted here.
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
  // Asked for with it: their ORCID, connected on ORCID's own page before the
  // prompt goes out. The prompt waits in the tab and is sent on the way back.
  const [orcidStep, setOrcidStep] = useState<'idle' | 'leaving' | 'done'>('idle');
  // Back from ORCID's page: say how it went, as the profile page does.
  useOrcidCallback();
  // Only on the start screen it was handed to: the homepage's funders get the
  // RFP one, its scientists the proposal one.
  const onStartScreen = target.kind === 'new';
  const { send: sessionSend, sendBlocked, composerBusy, draft: composerDraft } = session;
  useEffect(() => {
    if (!onStartScreen || userLoading || handOffRef.current === 'sent') return;
    const prompt = readHandedOffPrompt(intent);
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
        // A new email account signs in from its verification link, often in
        // another tab: that page comes back here, where the prompt waits.
        rememberReturnPath(`${window.location.pathname}${window.location.search}`);
        showAuthModal(undefined, SIGN_IN_TO_DRAFT);
      }
      return;
    }
    if (orcidStep === 'leaving') return;
    const choices = readHandedOffChoices(intent);
    if (orcidStep === 'idle' && choices.connectOrcid && !user?.authorProfile?.isOrcidConnected) {
      setOrcidStep('leaving');
      forgetOrcidChoice(intent);
      void connectOrcidAccount(window.location.href).then((result) => {
        if (result.success) {
          window.location.href = result.authUrl;
          return;
        }
        toast.error('Couldn’t connect ORCID. You can connect it from your profile.');
        setOrcidStep('done');
      });
      return;
    }
    if (selectedOrg == null || sendBlocked || composerBusy) return;
    handOffRef.current = 'sent';
    clearHandedOffPrompt();
    clearReturnPath();
    handOffIsPublicRef.current = choices.isPublic;
    setSentHandOff({ text: prompt, noteId: null, stage: 'sending' });
    void sessionSend(prompt);
  }, [
    onStartScreen,
    intent,
    userLoading,
    signedOut,
    user,
    orcidStep,
    selectedOrg,
    sendBlocked,
    composerBusy,
    composerDraft,
    setDraft,
    showAuthModal,
    sessionSend,
  ]);

  // Until its chat has it, the prompt shows as sent, with the assistant at
  // work, in the chat's own layout: what to draft has been said, so the
  // start screen that asks is skipped. That screen comes back, with the
  // prompt in its box, if the draft can't be started (its notice says why),
  // if the day's allowance is spent, or if the prompt still waits to go out
  // after HANDOFF_WAIT_MS.
  const readWaitingPrompt = useCallback(() => readHandedOffPrompt(intent), [intent]);
  const waitingPrompt = useSyncExternalStore(
    subscribeToNothing,
    readWaitingPrompt,
    noPromptOnServer
  );
  const { notice, researchAI } = session;
  const allowanceSpent = researchAI.budget != null && researchAI.isSubmissionBlocked();
  const waiting =
    onStartScreen && sentHandOff == null && waitingPrompt != null && !signedOut && !allowanceSpent;
  const [handOffStalled, setHandOffStalled] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setHandOffStalled(true), HANDOFF_WAIT_MS);
    return () => clearTimeout(timer);
  }, [waiting]);
  const openChatHasIt =
    chat.pendingSend != null ||
    (chat.chat?.messages.length ?? 0) > 0 ||
    (chat.chat?.executions.length ?? 0) > 0;
  // The start screen stays the target until the page opens the new draft.
  const onItsWay = sentHandOff?.stage === 'sending' && onStartScreen;
  const onItsDraft = sentHandOff?.noteId != null && sentHandOff.noteId === noteId;
  let handOffPrompt: string | null = null;
  if (notice == null && sentHandOff != null) {
    if (onItsWay || (onItsDraft && sentHandOff.stage !== 'shown' && !openChatHasIt)) {
      handOffPrompt = sentHandOff.text;
    }
  } else if (notice == null && waiting && !handOffStalled) {
    handOffPrompt = waitingPrompt;
  }
  // Its draft opened, then its chat has it: kept while that draft is open.
  // Not started, or not sent: forgotten, so the words back in the box with
  // the notice go out as an ordinary send. Left for somewhere else: forgotten.
  useEffect(() => {
    if (sentHandOff == null) return;
    const { stage } = sentHandOff;
    if ((!onItsWay && !onItsDraft) || (stage !== 'shown' && notice != null)) {
      setSentHandOff(null);
      return;
    }
    if (!onItsDraft || stage === 'shown') return;
    const next = openChatHasIt ? 'shown' : 'opened';
    if (next !== stage) setSentHandOff({ ...sentHandOff, stage: next });
  }, [sentHandOff, onItsWay, onItsDraft, notice, openChatHasIt]);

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
    setSelectedGrant: setPickedGrant,
    rfpGuide,
    starterPrompt,
    openChat,
    rename,
    deleteChat,
    note,
    chatTitle,
    signedOut,
    handOffPrompt,
    handOffNoteId: sentHandOff?.noteId ?? null,
    startedChatId,
  };
}
