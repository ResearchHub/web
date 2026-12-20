'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { JSONContent } from '@tiptap/core';
import { NoteError, NoteService } from '@/services/note.service';
import type { NoteWithContent } from '@/types/note';
import {
  isActiveExecutionStatus,
  type ChatExecution,
  type ChatStreamItem,
  type ChatNoteRef,
  type AgentChat,
} from '@/types/agentChat';
import { titleFromContentJson } from './masthead/title';

export type DocumentStatus =
  /** No document is open: the pane has nothing to show. */
  | 'absent'
  /** The note exists but the agent hasn't written a version yet. */
  | 'empty'
  /** A turn is running and the model is composing an `edit_note` right now. */
  | 'drafting'
  /**
   * A turn is running with no draft streaming (other providers, or between
   * edits), or a message to the assistant is on its way.
   */
  | 'working'
  /** No turn running: content only. */
  | 'settled';

export interface AIModeDocument {
  readonly note: ChatNoteRef | null;
  /**
   * The note as loaded for the editor: title, organization and the version
   * the editor was seeded with. Loaded once per note — later agent versions
   * reach the editor through the review, not through a reload here.
   */
  readonly content: NoteWithContent | null;
  /**
   * The note's saved title: what it loaded with, or what the document's
   * heading has been saved as since. Empty while it is not known yet. Not
   * what to show for the document; that is `displayTitle`.
   */
  readonly title: string;
  /** Shows a new title at once. Saving it is the caller's, through the note's details writer. */
  readonly rename: (title: string) => void;
  /**
   * The title to show for the document: its first heading, which is what
   * gets published, as the open editor has it, or as the note loaded with
   * it before the editor is up; the saved title when it has no heading.
   * Display only; it reaches the saved `title` when the document next saves.
   * Null until the note has loaded, so nothing stands in for it meanwhile.
   */
  readonly displayTitle: string | null;
  /** The document pane reports its first heading here as it changes. */
  readonly setHeadingTitle: (title: string | null) => void;
  /** When the note was last changed, as far as this pane knows. */
  readonly updatedDate: string | null;
  /**
   * The note as fetched again after the assistant worked on it, which may
   * have renamed it or filled in its details on the server. Null until then.
   */
  readonly details: NoteWithContent | null;
  readonly loading: boolean;
  readonly error: string | null;
  /** The note does not exist (any more). */
  readonly missing: boolean;
  /**
   * The assistant is about to write the first version: a message is on its
   * way or a turn is running, and nothing is written or being written yet.
   */
  readonly starting: boolean;
  readonly status: DocumentStatus;
  /**
   * Someone has written at least one version: the loaded note had one, the
   * user has written in the editor since it loaded, or the chat's activity
   * reports a succeeded edit_note since.
   */
  readonly hasWrittenVersion: boolean;
  /**
   * The editor reports here that the user wrote in it. A note opened empty
   * and written by hand still loaded with no version, and without this the
   * next message would read as the assistant writing its first version:
   * the pane would swap the editor for the progress screen and remount it
   * from that empty load.
   */
  readonly markUserWrote: () => void;
  /** Prose of the `edit_note` call being composed, paragraphs split by blank lines. */
  readonly draftText: string | null;
  readonly draftBlocks: JSONContent[] | null;
  readonly draftKey: string;
  /** What the assistant is doing, for the in-progress row when there is no draft. */
  readonly phaseLabel: string | null;
  readonly reload: () => void;
}

interface UseAIModeDocumentOptions {
  readonly note: ChatNoteRef | null;
  readonly chat: AgentChat | null;
  readonly latestExecution: ChatExecution | null;
  /** The assistant has a turn running on this document, in any of its chats. */
  readonly assistantWorking: boolean;
  /** A message to the assistant is on its way from this chat, its turn not yet started. */
  readonly messagePending: boolean;
}

/** Any succeeded `edit_note` in the chat carries the version it produced. */
function chatHasEditedNote(chat: AgentChat | null): boolean {
  return (chat?.executions ?? []).some((execution) =>
    (execution.activity ?? []).some(
      (item) =>
        item.type === 'tool_call' && item.status === 'succeeded' && item.note_version_id != null
    )
  );
}

/** A draft as the pane shows it. */
interface ShownDraft {
  readonly key: string;
  readonly text: string;
  readonly blocks: JSONContent[] | null;
}

/** The `edit_note` draft the active turn is composing, if any. */
function currentEditDraft(
  execution: ChatExecution | null
): Extract<ChatStreamItem, { type: 'tool_draft' }> | null {
  if (execution == null || !isActiveExecutionStatus(execution.status)) return null;
  const items = execution.stream?.items ?? [];
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index];
    if (item.type === 'tool_draft' && item.tool === 'edit_note') {
      return item;
    }
  }
  return null;
}

/**
 * The open document: loads it for the editor and derives the pane's state
 * from the active turn. Keeping the document current as the assistant writes
 * is the review hook's job (see useNoteAgentReview), which splices each new
 * version into the live editor instead of reloading it.
 */
export function useAIModeDocument({
  note,
  chat,
  latestExecution,
  assistantWorking,
  messagePending,
}: UseAIModeDocumentOptions): AIModeDocument {
  const noteId = note?.id ?? null;
  const [loadedContent, setContent] = useState<NoteWithContent | null>(null);
  const [loadedDetails, setDetails] = useState<NoteWithContent | null>(null);
  // Right after a switch, until the reset below has run, these still hold
  // the previous note: nothing of it may be shown or saved as this one's.
  const content = loadedContent?.id === noteId ? loadedContent : null;
  const details = loadedDetails?.id === noteId ? loadedDetails : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  // Kept beside the loaded note rather than written into it: the editor and
  // the review are seeded from that object and must not see it change.
  const [renamed, setRenamed] = useState<{ noteId: number; title: string } | null>(null);
  // The title the server last reported, to tell a rename made there (by the
  // assistant) from a stale copy of one the user made here and is saving.
  const serverTitleRef = useRef<string | null>(null);
  const seqRef = useRef(0);

  const fetchNote = useCallback(async () => {
    if (noteId == null) return;
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const fetched = await NoteService.getNote(String(noteId));
      if (seq !== seqRef.current) return;
      serverTitleRef.current = fetched.title;
      setContent(fetched);
      setError(null);
      setMissing(false);
    } catch (err) {
      if (seq !== seqRef.current) return;
      setError(err instanceof Error ? err.message : 'Couldn’t load the document.');
      setMissing(err instanceof NoteError && err.status === 404);
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [noteId]);

  // Reset and load whenever the note changes.
  useEffect(() => {
    seqRef.current += 1;
    serverTitleRef.current = null;
    setContent(null);
    setDetails(null);
    setError(null);
    setMissing(false);
    setLoading(noteId != null);
    if (noteId != null) fetchNote();
  }, [noteId, fetchNote]);

  // A turn on this document settled. The assistant may have renamed it or
  // filled in its details, on the server: fetch them again for the masthead,
  // the top bar and the ☰ menu's Drafts. The loaded note itself is left alone; the
  // editor's content arrives through the review.
  const detailsSeqRef = useRef(0);
  const refreshDetails = useCallback(async () => {
    if (noteId == null) return;
    const seq = ++detailsSeqRef.current;
    try {
      const fetched = await NoteService.getNote(String(noteId));
      if (seq !== detailsSeqRef.current) return;
      setDetails(fetched);
      if (fetched.title !== serverTitleRef.current) {
        serverTitleRef.current = fetched.title;
        setRenamed({ noteId, title: fetched.title });
      }
    } catch {
      // The details shown stay as they are until the next turn settles.
    }
  }, [noteId]);
  useEffect(() => {
    detailsSeqRef.current += 1;
  }, [noteId]);
  const wasWorkingRef = useRef(assistantWorking);
  useEffect(() => {
    const wasWorking = wasWorkingRef.current;
    wasWorkingRef.current = assistantWorking;
    if (wasWorking && !assistantWorking) void refreshDetails();
  }, [assistantWorking, refreshDetails]);

  const turnActive = latestExecution != null && isActiveExecutionStatus(latestExecution.status);
  const phaseLabel = turnActive ? (latestExecution?.phase?.label ?? null) : null;

  const [userWroteNoteId, setUserWroteNoteId] = useState<number | null>(null);
  const markUserWrote = useCallback(() => setUserWroteNoteId(noteId), [noteId]);
  const hasWrittenVersion =
    (content != null && content.versionId > 0) ||
    (noteId != null && userWroteNoteId === noteId) ||
    chatHasEditedNote(chat);

  // The stream drops a draft the moment it is complete, a beat before the
  // version it becomes is saved. The first version has nothing under it to
  // show meanwhile, so its draft stays up until that version exists.
  const streamedDraft = currentEditDraft(latestExecution);
  const lastDraftRef = useRef<{ executionId: number; draft: ShownDraft } | null>(null);
  const liveDraft: ShownDraft | null = streamedDraft?.text
    ? {
        key: `${latestExecution?.stream?.id}:${streamedDraft.id}`,
        text: streamedDraft.text,
        blocks: Array.isArray(streamedDraft.blocks) ? streamedDraft.blocks : null,
      }
    : null;
  useEffect(() => {
    if (liveDraft != null && latestExecution != null) {
      lastDraftRef.current = { executionId: latestExecution.id, draft: liveDraft };
    }
  });
  const lastDraft =
    turnActive && !hasWrittenVersion && lastDraftRef.current?.executionId === latestExecution.id
      ? lastDraftRef.current.draft
      : null;
  const draft = liveDraft ?? lastDraft;
  const draftText = draft?.text ?? null;

  const rename = useCallback(
    (title: string) => {
      if (noteId != null) setRenamed({ noteId, title });
    },
    [noteId]
  );
  const [heading, setHeading] = useState<{ noteId: number; title: string | null } | null>(null);
  const setHeadingTitle = useCallback(
    (headingTitle: string | null) => {
      if (noteId != null) setHeading({ noteId, title: headingTitle });
    },
    [noteId]
  );
  const title = (
    (renamed?.noteId === noteId ? renamed?.title : null) ??
    content?.title ??
    note?.title ??
    ''
  ).trim();

  const loadedHeading = useMemo(
    () => titleFromContentJson(content?.contentJson),
    [content?.contentJson]
  );
  const editorHeading = heading?.noteId === noteId ? heading : null;
  const displayTitle =
    content == null
      ? null
      : (editorHeading ? editorHeading.title : loadedHeading) || title || 'Untitled';

  // A sent message counts as work from the moment it leaves: the turn it
  // starts takes a moment to show up, and the document must not read as
  // idle (or empty) in between.
  const working = turnActive || messagePending;
  const status: DocumentStatus = useMemo(() => {
    if (noteId == null) return 'absent';
    if (draftText != null) return 'drafting';
    if (working) return 'working';
    if (content != null && !hasWrittenVersion) return 'empty';
    return 'settled';
  }, [noteId, draftText, working, content, hasWrittenVersion]);

  // Before the note has loaded, only a message sent from here says it is
  // about to be written: a turn found running on a document just opened may
  // be editing one that already has text.
  const starting =
    noteId != null &&
    draftText == null &&
    !hasWrittenVersion &&
    (content == null ? messagePending : working);

  return {
    note,
    content,
    title,
    rename,
    displayTitle,
    setHeadingTitle,
    updatedDate: details?.updatedDate ?? content?.updatedDate ?? null,
    details,
    loading,
    error,
    missing,
    status,
    starting,
    hasWrittenVersion,
    markUserWrote,
    draftText,
    draftBlocks: draft?.blocks ?? null,
    draftKey: draft?.key ?? '',
    phaseLabel,
    reload: fetchNote,
  };
}
