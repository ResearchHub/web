'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Editor } from '@tiptap/react';
import { BlockEditorClientWrapper } from '@/components/Editor/components/BlockEditor/components/BlockEditorClientWrapper';
import { AssistantActivityDot } from '@/components/AgentChat/AssistantActivityDot';
import { NoteReviewBanner } from '@/components/Notebook/NoteReview/NoteReviewBanner';
import { PublishingFormProvider } from '@/components/Notebook/PublishingForm';
import { PublishingHostProvider, type PublishingHost } from '@/contexts/PublishingHostContext';
import { useNoteDetailsSaver } from '@/hooks/useNoteDetailsSaver';
import { NoteReviewControls } from '@/components/Notebook/NoteReview/NoteReviewControls';
import { noteDiffPersistableDoc } from '@/components/Notebook/NoteReview/noteDiffOverlay';
import {
  parseVersionForEditor,
  useNoteAgentReview,
} from '@/components/Notebook/NoteReview/useNoteAgentReview';
import { Button } from '@/components/ui/Button';
import { Loader } from '@/components/ui/Loader';
import { DraftBlockPreview } from './DraftBlockPreview';
import { DocumentPaneSkeleton } from '@/components/skeletons/AIModeSkeleton';
import { useUpdateNote } from '@/hooks/useNote';
import type { AgentChat } from '@/types/agentChat';
import type { NoteContent } from '@/types/note';
import { cn } from '@/utils/styles';
import { FirstDraftAnswersSync } from '../firstDraft/FirstDraftAnswersSync';
import { FirstDraftQuestionDock } from '../firstDraft/FirstDraftQuestions';
import type { FirstDraftQuestions } from '../firstDraft/useFirstDraftQuestions';
import { EditingOnBehalfBanner } from './EditingOnBehalfBanner';
import { Masthead } from './masthead/Masthead';
import { useMastheadSlots } from './masthead/useMastheadSlots';
import { PublishDialog } from './PublishDialog';
import { PublishPill, PublishRequest, type PublishRequestOutcome } from './PublishPill';
import type { AIModeDocument } from './useAIModeDocument';
import { useDocumentTitle } from './useDocumentTitle';
import { VersionHistoryPanel } from './VersionHistoryPanel';

/** The page column: shared by the skeleton and the document so they line up. */
const DOCUMENT_PAGE_CLASS =
  'ai-mode-document mx-auto w-full max-w-[860px] px-4 py-5 tablet:!px-8 tablet:!py-8';

interface DocumentPaneProps {
  readonly document: AIModeDocument;
  /** The open chat, whose activity is one of the review's version signals. */
  readonly chat: AgentChat | null;
  /** The assistant has a turn running on this document in one of its other chats. */
  readonly assistantWorking?: boolean;
  /**
   * The document has chats. One without is being written by hand, and an
   * empty one is left to its placeholders rather than pointed at the
   * assistant.
   */
  readonly hasChats?: boolean;
  /**
   * A new RFP's or proposal's place while the assistant is on its way to its
   * first version: what to answer meanwhile. Null for anything else, which
   * shows that the document is starting.
   */
  readonly firstDraft?: ReactNode;
  /** What a new RFP's or proposal's first version asks of the person meanwhile; null otherwise. */
  readonly questions?: FirstDraftQuestions | null;
  /** Some of those are still unanswered once there is a page to see: ask under it. */
  readonly askUnderPage?: boolean;
  /** At the pane's top-right corner: the draft's ⋯ menu. */
  readonly menu?: ReactNode;
  /**
   * The document stays on its skeleton even once its editor is up: the chat
   * beside it is still coming, and the two show together.
   */
  readonly held?: boolean;
  /**
   * Told which note the pane has ready to show (its editor up, or what it
   * shows in its place), and null while it has none.
   */
  readonly onReady?: (noteId: number | null) => void;
  /**
   * Publish was pressed while the document was out of sight: open the
   * publish dialog once it has loaded, then report back through
   * `onPublishRequestHandled`.
   */
  readonly publishRequested?: boolean;
  readonly onPublishRequestHandled?: (outcome: PublishRequestOutcome) => void;
  /** The version history panel is open over the document. */
  readonly historyOpen?: boolean;
  readonly onHistoryClose?: () => void;
  readonly className?: string;
}

/**
 * The document pane: the note being drafted, by the user or the assistant, in the real editor,
 * under a masthead that holds what it needs before it can be published, with
 * a Publish button floating over it. The same in the column beside the chat
 * and on its own.
 * Each version the assistant writes is spliced into the editor as an in-note
 * review (highlighted insertions, struck removals, accept/reject). The user
 * can edit once the turn has settled; edits autosave. While a section is
 * being written the streaming prose is appended below the editor, and a turn
 * with no draft shows an in-progress row so the page never sits frozen.
 */
export function DocumentPane({
  document,
  chat,
  assistantWorking = false,
  hasChats = true,
  firstDraft = null,
  questions = null,
  askUnderPage = false,
  menu = null,
  held = false,
  onReady,
  publishRequested = false,
  onPublishRequestHandled,
  historyOpen = false,
  onHistoryClose,
  className,
}: DocumentPaneProps) {
  const {
    note,
    content,
    loading,
    error,
    status,
    draftText,
    draftBlocks,
    phaseLabel,
    markUserWrote,
  } = document;
  const noteId = note?.id ?? null;
  const writing = status === 'drafting' || status === 'working';

  // ---- the editor, its autosave, and the assistant-version review ----
  // The editor is held with the note it was made for. Switching documents
  // leaves the previous one in state until the next editor is up; read as
  // this note's, it would report the old document's heading as the new
  // one's title and save into the wrong note. Until then there is none.
  const [heldEditor, setHeldEditor] = useState<{
    readonly editor: Editor | null;
    readonly noteId: number | null;
  }>({ editor: null, noteId: null });
  const setEditor = useCallback(
    (instance: Editor | null) => setHeldEditor({ editor: instance, noteId }),
    [noteId]
  );
  const editor = heldEditor.noteId === noteId ? heldEditor.editor : null;
  // The details form reads the note, the live editor and the note's single
  // details writer through the host seam.
  const { saveDetailsSoon, saveDetailsNow } = useNoteDetailsSaver(noteId ?? undefined);
  // A save whose heading changed brings the note's saved title along. The
  // title hook that does it needs this save in turn, so it is reached
  // through a ref, set where the hook is called below.
  const syncAfterSaveRef = useRef(() => {});
  const [, updateNote, saveNoteNow] = useUpdateNote(noteId ?? undefined, {
    // Mid-review the editor holds a merged document; saves must persist it
    // without the struck (pending-removal) ranges.
    docToPersist: (instance) => noteDiffPersistableDoc(instance) ?? instance.state.doc,
    saveTitle: () => syncAfterSaveRef.current(),
  });
  // Creating the editor dispatches document-changing transactions of its own
  // (UniqueID stamps ids onto the assistant's blocks, which carry none) and
  // those arrive here before the instance has even been handed over via
  // setEditor. Saving them would write an editor-authored version the user
  // never made — on a brand-new note that also makes the assistant's first
  // edit_note stale. Only updates to the editor we hold are the user's.
  const editorRef = useRef<Editor | null>(null);
  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);
  // The editor came up empty for a note that has text: the content didn't
  // survive the load (a parse the schema rejected, say — tiptap falls back
  // to an empty document with only a console warning). Treat it as a failed
  // load rather than an empty document, or the first autosave would write
  // that emptiness over the real note.
  const loadedText = content?.plainText?.trim() ?? '';
  const editorLostContent =
    editor != null && loadedText.length > 0 && editor.state.doc.textContent.trim().length === 0;

  const handleEditorUpdate = useCallback(
    (instance: Editor) => {
      if (editorRef.current !== instance) return;
      // An empty document is never a save this surface should make: not on a
      // fresh note (the assistant's first edit_note would go stale), and not
      // on a written one (it would erase it).
      if (instance.state.doc.textContent.trim().length === 0) return;
      markUserWrote();
      updateNote(instance);
    },
    [updateNote, markUserWrote]
  );

  const publishingHost = useMemo<PublishingHost>(
    () => ({
      note: content,
      editor,
      isLoading: loading,
      saveDetailsSoon,
      saveDetailsNow,
    }),
    [content, editor, loading, saveDetailsSoon, saveDetailsNow]
  );

  const persistEditorState = useCallback(async () => {
    if (!editor || editor.isDestroyed) return false;
    return saveNoteNow(editor);
  }, [editor, saveNoteNow]);

  const loadedNote = useMemo(
    () => (content && noteId != null ? { id: noteId, versionId: content.versionId } : null),
    [content, noteId]
  );
  const review = useNoteAgentReview({
    noteId,
    editor,
    loadedNote,
    chat,
    onPersistEditorState: persistEditorState,
  });

  // Editable only once the turn has settled: typing while the assistant is
  // mid-edit would make its next edit_note stale and the review jumpy.
  const locked = writing || editorLostContent;

  // The assistant is about to write the first version: nothing to show in
  // the editor yet, so the whole pane is the progress screen from the moment
  // the message is sent, even before the note has loaded.
  const startingDocument = document.starting && review.review == null;

  // The editor builds itself over a few renders after the note has loaded.
  // Until it is up the article, masthead and all, stays out of sight behind
  // the skeleton, so the page arrives whole rather than in pieces.
  const failedToLoad = error != null && content == null;
  const loadedContent = !failedToLoad && !startingDocument && !loading ? content : null;
  const ready = failedToLoad || startingDocument || (loadedContent != null && editor != null);
  const showArticle = loadedContent != null && editor != null && !held;
  // Before paint, so the pane beside it is let go in the same frame.
  useLayoutEffect(() => {
    onReady?.(ready ? noteId : null);
  }, [onReady, ready, noteId]);

  const reviewing = review.review != null;
  const mastheadSlots = useMastheadSlots(editor);

  // The document's one title: its first heading (see useDocumentTitle).
  const { title, syncSavedTitle, syncAfterSave, writeTitle } = useDocumentTitle({
    editor,
    savedTitle: document.title,
    showSavedTitle: document.rename,
    reportHeading: document.setHeadingTitle,
    saveDetailsSoon,
    saveNoteNow,
    locked,
    reviewing,
  });
  syncAfterSaveRef.current = syncAfterSave;
  const acceptReview = review.accept;
  const accept = useCallback(() => {
    acceptReview();
    syncSavedTitle();
  }, [acceptReview, syncSavedTitle]);

  // Restoring an earlier version puts it in the editor as if typed there
  // (the heading, title and autosave all follow), then saves it at once as
  // the newest version; the version it replaces stays in the history.
  const restoreBlockedReason = restoreBlockedReasonFor({
    writing,
    reviewing,
    ready: editor != null && !editorLostContent,
  });
  const restoreVersion = useCallback(
    async (version: NoteContent): Promise<boolean> => {
      if (restoreBlockedReason != null || !editor || editor.isDestroyed) return false;
      const previous = editor.getJSON();
      const { content: restored } = parseVersionForEditor(editor, version.json, version.src);
      editor.commands.setContent(restored, { emitUpdate: true });
      const saved = await saveNoteNow(editor, { restoredFrom: Number(version.id) });
      if (editor.isDestroyed) return saved;
      if (saved) {
        syncSavedTitle();
      } else {
        // Nothing reached the server: show what it still holds.
        editor.commands.setContent(previous, { emitUpdate: false });
      }
      return saved;
    },
    [restoreBlockedReason, editor, saveNoteNow, syncSavedTitle]
  );

  // The bottom-centre spot is the assistant's first: while it writes, and
  // while its changes wait to be accepted or rejected, there is no Publish.
  const showPublish = showArticle && !writing && review.review == null && !editorLostContent;
  const publishRequestState = publishRequestStateFor({
    blocked: failedToLoad || writing || reviewing || editorLostContent,
    ready: showPublish && !review.isReloading,
  });

  return (
    <PublishingHostProvider value={publishingHost}>
      {/* The form lives as long as the note does, whichever view is showing:
          its values are the source of the masthead and the publish controls,
          and remounting it would rehydrate from the note as it was loaded,
          dropping edits saved since. */}
      <PublishingFormProvider
        publishTitle={title}
        publishConfirmation={<PublishDialog title={title} onRename={writeTitle} />}
        refreshedNote={document.details}
      >
        {questions && (
          <FirstDraftAnswersSync
            questions={questions}
            refreshedNote={document.details}
            assistantWorking={writing || assistantWorking}
          />
        )}
        <div className={cn('relative flex h-full min-h-0 flex-col bg-white', className)}>
          {/* Above the content, so it does not scroll: the one sign of the
              assistant's work on the document, flashing and named while it
              drafts, still while its changes wait to be accepted or rejected. A
              first draft's questions panel says what the assistant is doing itself. */}
          {(writing || assistantWorking) && !(startingDocument && firstDraft) && (
            <span
              className={cn(
                'absolute top-3 z-10 flex items-center gap-1.5 rounded-full bg-white/90 py-1 pl-1.5 pr-2.5 text-xs font-medium text-primary-700 backdrop-blur-sm',
                menu ? 'right-12' : 'right-3'
              )}
            >
              <AssistantActivityDot state="working" />
              Drafting
            </span>
          )}
          {!writing && !assistantWorking && reviewing && (
            <AssistantActivityDot
              state="review"
              className={cn('absolute top-4 z-10', menu ? 'right-[52px]' : 'right-4')}
            />
          )}
          {/* The draft's ⋯, in the corner over the page, so it does not scroll. */}
          {menu && <div className="absolute right-3 top-3 z-10 flex">{menu}</div>}
          <div className="relative flex min-h-0 flex-1 flex-col">
            {/* The document is the pane: no gutter, no card, just the page. */}
            <div className="min-h-0 flex-1 overflow-y-auto">
              <EditingOnBehalfBanner className="mx-6 mt-4" />
              <NoteReviewBanner review={review} className="mx-6 mt-4" />

              {failedToLoad ? (
                <div className="flex flex-col items-center gap-3 py-16 text-center">
                  <p className="text-sm text-gray-600">{error}</p>
                  <Button variant="outlined" size="sm" onClick={document.reload}>
                    Try again
                  </Button>
                </div>
              ) : startingDocument ? (
                (firstDraft ?? <StartingDocument label={phaseLabel} />)
              ) : (
                <>
                  {!showArticle && (
                    <div className={DOCUMENT_PAGE_CLASS}>
                      <DocumentPaneSkeleton />
                    </div>
                  )}
                  {loadedContent && (
                    <article
                      className={cn(
                        DOCUMENT_PAGE_CLASS,
                        // Room for the last lines to scroll clear of the floating button.
                        '!pb-28',
                        !showArticle && 'hidden'
                      )}
                    >
                      <Masthead slots={mastheadSlots} />
                      {editorLostContent && (
                        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                          This document couldn’t be displayed here; nothing has been changed.
                        </div>
                      )}
                      {status === 'empty' && review.review == null && hasChats && <EmptyDocument />}

                      {/* Mounted once per note: the editor's content prop is only read on
                    creation, and later versions arrive through the review. */}
                      <div className={cn(writing && !document.hasWrittenVersion && 'hidden')}>
                        <BlockEditorClientWrapper
                          key={noteId ?? 'none'}
                          content={loadedContent.content}
                          contentJson={loadedContent.contentJson}
                          editable
                          locked={locked}
                          requireTitle={false}
                          autofocus={false}
                          onUpdate={handleEditorUpdate}
                          setEditor={setEditor}
                        />
                      </div>

                      {status === 'drafting' && draftText && (
                        <DraftSection
                          text={draftText}
                          blocks={draftBlocks}
                          editor={editor}
                          key={document.draftKey}
                          hasSavedContent={document.hasWrittenVersion}
                        />
                      )}

                      {status === 'working' && document.hasWrittenVersion && (
                        <InProgressRow label={phaseLabel ?? 'Working'} />
                      )}
                    </article>
                  )}
                </>
              )}
            </div>

            {review.review && (
              <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
                <NoteReviewControls
                  changeCount={review.review.changeCount}
                  onAccept={accept}
                  onReject={review.reject}
                />
              </div>
            )}

            {showPublish && <PublishPill />}
          </div>
          {questions && askUnderPage && !startingDocument && (
            <FirstDraftQuestionDock questions={questions} />
          )}
          {publishRequested && onPublishRequestHandled && (
            <PublishRequest state={publishRequestState} onHandled={onPublishRequestHandled} />
          )}
          {noteId != null && onHistoryClose && (
            <VersionHistoryPanel
              isOpen={historyOpen}
              onClose={onHistoryClose}
              noteId={noteId}
              restoreBlockedReason={restoreBlockedReason}
              onRestore={restoreVersion}
            />
          )}
        </div>
      </PublishingFormProvider>
    </PublishingHostProvider>
  );
}

/**
 * Where a Publish pressed while the document was out of sight stands: the
 * document is in the way (it failed to load, or the assistant's work on it
 * is under way or waits for review), its dialog can open, or it is still
 * coming.
 */
function publishRequestStateFor({
  blocked,
  ready,
}: {
  readonly blocked: boolean;
  readonly ready: boolean;
}): 'blocked' | 'ready' | 'waiting' {
  if (blocked) return 'blocked';
  return ready ? 'ready' : 'waiting';
}

/** Why an earlier version can't be restored right now, or null when it can. */
function restoreBlockedReasonFor({
  writing,
  reviewing,
  ready,
}: {
  readonly writing: boolean;
  readonly reviewing: boolean;
  readonly ready: boolean;
}): string | null {
  if (writing) return 'The assistant is working on the document. Restore once it’s done.';
  if (reviewing) return 'Accept or reject the assistant’s changes first.';
  if (!ready) return 'The document isn’t ready yet.';
  return null;
}

/**
 * The assistant is writing the first version. Fills the pane: there is no
 * document to sit beside yet, so the progress state is the page.
 */
function StartingDocument({ label }: { readonly label: string | null }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 bg-gray-50 px-6 text-center"
    >
      <Loader size="md" className="text-primary-500" />
      <p className="text-base font-semibold text-gray-800">Starting the document…</p>
      {label && <p className="text-sm text-gray-500">{label}</p>}
    </div>
  );
}

/** The note exists, the turn has settled, and nothing was ever written. */
function EmptyDocument() {
  return (
    <div className="mb-4 flex flex-col items-center gap-2 rounded-lg bg-gray-50 px-4 py-5 text-center">
      <p className="text-sm text-gray-500">
        Nothing has been written here yet. You can start typing, or ask the assistant.
      </p>
    </div>
  );
}

/** The section being written, appended below the settled content. */
function DraftSection({
  text,
  blocks,
  editor,
  hasSavedContent,
}: {
  readonly text: string;
  readonly blocks: AIModeDocument['draftBlocks'];
  readonly editor: Editor | null;
  readonly hasSavedContent: boolean;
}) {
  return (
    <section
      aria-label="Section being written"
      className={cn(hasSavedContent && 'mt-8 border-t border-gray-100 pt-6')}
    >
      <DraftBlockPreview blocks={blocks} editor={editor} fallbackText={text} />
    </section>
  );
}

/** No draft is streaming, but a turn is running: say what it's doing. */
function InProgressRow({ label }: { readonly label: string }) {
  return (
    <div className="mt-6 flex items-center gap-2 border-t border-dashed border-gray-200 pt-4 text-sm text-gray-500">
      <Loader size="sm" className="!h-3.5 !w-3.5 text-primary-500" />
      <span>{label}…</span>
    </div>
  );
}
