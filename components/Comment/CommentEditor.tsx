'use client';

import { EditorContent } from '@tiptap/react';
import { useRef, useCallback, useState, useEffect, useMemo } from 'react';
import 'highlight.js/styles/atom-one-dark.css';
import { CommentType } from '@/types/comment';
import { useCommentEditor } from './lib/hooks/useCommentEditor';
import { useEditorHandlers } from './lib/hooks/useEditorHandlers';
import { useWordCount } from './lib/hooks/useWordCount';
import { EditorHeader } from './components/EditorHeader';
import { EditorToolbar } from './components/EditorToolbar';
import { EditorFooter } from './components/EditorFooter';
import { SimpleEditorFooter } from './components/SimpleEditorFooter';
import { EditorModals } from './components/EditorModals';
import { CommentContent } from './lib/types';
import { useIsMac } from '@/hooks/useIsMac';
import { CommentEditorBanner } from './components/CommentEditorBanner';
import { ConfirmModal } from '@/components/modals/ConfirmModal';
import { CollapsedCommentEditor, startsCollapsed } from './CollapsedCommentEditor';
import { EmbedCarousel } from '@/components/Embed';
import { extractDocEmbeds } from './lib/embedDoc';
import { cn } from '@/utils/styles';

const REVIEW_WORD_LIMIT = 3000;

export interface CommentEditorProps {
  onSubmit: (content: {
    content: CommentContent;
    rating?: number;
    sectionRatings?: Record<string, number>;
  }) => Promise<boolean | void> | void;
  onCancel?: () => void;
  onReset?: () => void;
  /** Called instead of closing to the one-line box, and after a review is submitted. */
  onCollapse?: () => void;
  onUpdate?: (content: CommentContent) => void;
  onContentChange?: (plainText: string, html: string) => void;
  placeholder?: string;
  initialContent?: CommentContent;
  format?: 'json' | 'html'; // Format of initialContent
  isReadOnly?: boolean;
  commentType?: CommentType;
  initialRating?: number;
  storageKey?: string;
  compactToolbar?: boolean;
  debug?: boolean;
  autoFocus?: boolean;
  editing?: boolean;
  showFooter?: boolean;
  showHeader?: boolean;
  isBountyReply?: boolean;
  isAuthor?: boolean;
  /** Shown in place of the "name commenting" header. */
  header?: React.ReactNode;
  /** For a short post: no formatting bar, only image and link buttons beside Submit. */
  isSimple?: boolean;
  submitLabel?: string;
  className?: string;
}

export const CommentEditor = ({
  onSubmit,
  onCancel,
  onReset,
  onCollapse,
  onUpdate,
  onContentChange,
  placeholder = 'Write a comment...',
  initialContent = '',
  format = 'json',
  isReadOnly = false,
  commentType = 'GENERIC_COMMENT',
  initialRating = 0,
  storageKey = 'comment-editor-draft',
  compactToolbar = false,
  debug = false,
  autoFocus = false,
  editing = false,
  showFooter = true,
  showHeader = true,
  isBountyReply = false,
  isAuthor = false,
  header,
  isSimple = false,
  submitLabel,
  className,
}: CommentEditorProps) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isBountyReplyBannerDismissed, setIsBountyReplyBannerDismissed] = useState(false);
  const isMac = useIsMac();
  const isReview = commentType === 'REVIEW';
  const [isCollapsed, setIsCollapsed] = useState(
    startsCollapsed({ isReadOnly, editing, autoFocus, initialContent })
  );
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);

  // Ref to store refetchAvailability from render prop for use in handler
  const refetchAvailabilityRef = useRef<() => void>(() => {});

  // Adapt the onSubmit function to the format expected by useEditorHandlers
  const adaptedOnSubmit = useCallback(
    async ({
      content,
      rating,
      sectionRatings,
    }: {
      content: CommentContent;
      rating?: number;
      sectionRatings?: Record<string, number>;
    }) => {
      return onSubmit({
        content,
        rating,
        sectionRatings,
      });
    },
    [onSubmit]
  );

  // Initialize the editor with our custom hook
  const {
    editor,
    rating,
    sectionRatings,
    setRating,
    setSectionRatings,
    lastSaved,
    saveStatus,
    formatLastSaved,
    clearDraft,
    contentRef,
  } = useCommentEditor({
    onUpdate,
    onContentChange,
    placeholder,
    initialContent,
    format,
    isReadOnly,
    commentType,
    initialRating,
    storageKey,
    debug,
    autoFocus,
  });

  // Track word count for reviews
  const wordLimit = isReview ? REVIEW_WORD_LIMIT : undefined;
  const { wordCount, isOverLimit } = useWordCount({ editor, limit: wordLimit });

  // Initialize the editor handlers with our custom hook
  const {
    isSubmitting,
    isImageModalOpen,
    setIsImageModalOpen,
    isLinkModalOpen,
    setIsLinkModalOpen,
    linkMenuPosition,
    setLinkMenuPosition,
    selectedLink,
    setSelectedLink,
    handleSubmit,
    handleLinkAdd,
    handleLinkSave,
    handleImageEmbed,
    handleAddReviewCategory,
    handleLinkClick,
  } = useEditorHandlers({
    editor,
    onSubmit: adaptedOnSubmit,
    isReview,
    rating,
    sectionRatings,
    clearDraft,
    setRating,
    setSectionRatings,
    onReviewSuccess: editing
      ? undefined
      : () => {
          refetchAvailabilityRef.current();
          onCollapse?.();
        },
  });

  // Configure editor click handler for links and keyboard shortcuts
  if (editor && !isReadOnly) {
    editor.setOptions({
      editorProps: {
        ...editor.options.editorProps,
        handleClick: (view, pos, event) => {
          if (isReadOnly) {
            const mention = (event.target as HTMLElement).closest('[data-type="mention"]');
            if (mention && mention instanceof HTMLAnchorElement) {
              event.preventDefault();
              window.location.href = mention.href;
              return true;
            }
            return false;
          }

          const link = (event.target as HTMLElement).closest('a');
          if (link) {
            event.preventDefault();
            const rect = link.getBoundingClientRect();
            // Viewport coords; the menu wrapper renders with `position: fixed`.
            setLinkMenuPosition({ x: rect.left, y: rect.bottom });
            // RichLink chips render as `<a data-rich-link-chip>` from
            // `InlineRichLink`; everything else is a regular link mark.
            // The bubble menu uses this to pick which actions to show
            // (and which conversion command to wire up).
            const isChip = link.hasAttribute('data-rich-link-chip');
            // Resolve the atom's true doc position. ProseMirror's
            // handleClick `pos` lands AFTER an inline atom most of the
            // time, so we fall back to `pos - 1` when nodeAt(pos) isn't
            // the chip we just clicked.
            let chipPos: number | undefined;
            if (isChip) {
              const nodeAt = view.state.doc.nodeAt(pos);
              if (nodeAt && nodeAt.type.name === 'richLink') {
                chipPos = pos;
              } else {
                const nodeBefore = pos > 0 ? view.state.doc.nodeAt(pos - 1) : null;
                if (nodeBefore && nodeBefore.type.name === 'richLink') {
                  chipPos = pos - 1;
                }
              }
            }
            setSelectedLink({
              url: link.href,
              text: link.textContent || '',
              kind: isChip ? 'richLink' : 'link',
              pos: chipPos,
            });
            return true;
          } else {
            setLinkMenuPosition(null);
            setSelectedLink(null);
            return false;
          }
        },
        handleKeyDown: (view, event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
            event.preventDefault();
            if (isReview && isOverLimit) return true;
            handleSubmit();
            return true;
          }
          return false;
        },
      },
    });
  }

  // Auto-expand if a draft was restored into the editor
  useEffect(() => {
    if (!editor || !isCollapsed) return;
    const text = editor.getText().trim();
    if (text.length > 0) setIsCollapsed(false);
  }, [editor, isCollapsed]);

  // Track the editor's doc shape so the embed carousel below stays in sync
  // with whatever URLs the user has typed/pasted. Bumping a counter is
  // cheaper than serialising the doc twice per keystroke; we read JSON
  // lazily inside the memo when the counter changes.
  const [docVersion, setDocVersion] = useState(0);
  useEffect(() => {
    if (!editor) return;
    const onTransaction = ({ transaction }: { transaction: { docChanged: boolean } }) => {
      if (transaction.docChanged) setDocVersion((v) => v + 1);
    };
    editor.on('transaction', onTransaction);
    // Capture the initial doc on mount.
    setDocVersion((v) => v + 1);
    return () => {
      editor.off('transaction', onTransaction);
    };
  }, [editor]);

  const carouselEmbeds = useMemo(
    () => (editor ? extractDocEmbeds(editor.getJSON()) : []),
    // `docVersion` is the trigger — `editor` is stable for the lifetime of
    // this component once initialised.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editor, docVersion]
  );

  const handleExpand = useCallback(() => {
    setIsCollapsed(false);
    setTimeout(() => editor?.commands.focus('end'), 0);
  }, [editor]);

  const collapse = useCallback(() => {
    if (onCollapse) onCollapse();
    else setIsCollapsed(true);
  }, [onCollapse]);

  const handleDiscard = useCallback(() => {
    if (editor && editor.getText().trim().length > 0) {
      setIsDiscardModalOpen(true);
      return;
    }
    collapse();
  }, [editor, collapse]);

  const confirmDiscard = useCallback(() => {
    if (editor) {
      editor.commands.clearContent();
    }
    clearDraft();
    setRating(0);
    setSectionRatings({});
    collapse();
  }, [editor, clearDraft, setRating, setSectionRatings, collapse]);

  if (isCollapsed) {
    return <CollapsedCommentEditor commentType={commentType} onExpand={handleExpand} />;
  }

  if (!editor) return null;

  const renderEditor = (canReview: boolean, banner: React.ReactNode = null) => (
    <div
      className={cn(
        'relative border border-gray-200 rounded-lg overflow-hidden bg-white focus-within:ring-blue-500 focus-within:border-blue-500 transition-all duration-200',
        // The document editor's global styles put their own words in an empty editor.
        isSimple && '[&_.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]',
        className
      )}
      data-testid="comment-editor"
    >
      {/* User info header */}
      {showHeader &&
        (header ?? (
          <EditorHeader
            isReview={isReview}
            rating={rating}
            onRatingChange={setRating}
            isReadOnly={isReadOnly || editing}
            isAuthor={isAuthor}
          />
        ))}

      {/* Editor toolbar */}
      {!isSimple && (
        <EditorToolbar
          editor={editor}
          onLinkAdd={handleLinkAdd}
          onImageAdd={() => setIsImageModalOpen(true)}
          onAddReviewCategory={handleAddReviewCategory}
          isReview={isReview}
          isReadOnly={isReadOnly}
          compactToolbar={compactToolbar}
        />
      )}

      {/* Editor content */}
      <div ref={editorRef} className="relative comment-editor-content">
        {/* Review banners */}
        {banner}

        {/* Bounty reply banner */}
        {isBountyReply && !isBountyReplyBannerDismissed && (
          <div className="mb-3 flex flex-col sm:!flex-row items-start sm:!items-center justify-between bg-blue-50 border border-blue-200 text-blue-800 rounded-md p-2 sm:!p-3 text-xs sm:!text-sm">
            <p className="pr-0 sm:!pr-2 mb-1 sm:!mb-0">
              Use this section to ask for clarifying questions.{' '}
              <span className="font-semibold">Do not submit your bounty solution in here.</span>{' '}
              Instead, follow the instructions provided in the bounty to submit.
            </p>
            <button
              onClick={() => setIsBountyReplyBannerDismissed(true)}
              aria-label="Dismiss notice"
              className="mt-1 sm:!mt-0 inline-flex items-center px-3 py-1 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded text-xs font-medium min-w-[60px]"
            >
              Got it
            </button>
          </div>
        )}

        <EditorContent editor={editor} />

        {/*
         * Embed carousel for the URLs the user has typed/pasted. Lives
         * inside the editor's bordered surface (just above the footer) so
         * it visually attaches to the comment being authored. The component
         * itself renders a horizontal divider above the strip.
         */}
        {carouselEmbeds.length > 0 && (
          <div className="px-4 pb-3">
            <EmbedCarousel embeds={carouselEmbeds} size="sm" />
          </div>
        )}
      </div>

      {/* Editor footer */}
      {showFooter && isSimple && (
        <SimpleEditorFooter
          onImageAdd={() => setIsImageModalOpen(true)}
          onLinkAdd={handleLinkAdd}
          onCancel={() => {
            onCancel?.();
            clearDraft();
          }}
          onSubmit={handleSubmit}
          submitLabel={submitLabel}
          isSubmitting={isSubmitting}
        />
      )}
      {showFooter && !isSimple && (
        <EditorFooter
          saveStatus={saveStatus}
          lastSaved={lastSaved}
          formatLastSaved={formatLastSaved}
          onCancel={onCancel}
          onReset={onReset}
          onDiscard={!onCancel && !editing ? handleDiscard : undefined}
          onSubmit={handleSubmit}
          clearDraft={clearDraft}
          isSubmitting={isSubmitting}
          isMac={isMac}
          canSubmit={isReview ? (editing || canReview) && !isOverLimit : true}
          wordCount={wordLimit ? wordCount : undefined}
          wordLimit={wordLimit}
        />
      )}

      {/* Discard confirmation */}
      <ConfirmModal
        isOpen={isDiscardModalOpen}
        onClose={() => setIsDiscardModalOpen(false)}
        onConfirm={confirmDiscard}
        title="Discard draft?"
        message="Your draft will be deleted and cannot be recovered."
        confirmText="Discard"
      />

      {/* Link/image modals + the link bubble menu */}
      <EditorModals
        editor={editor}
        isImageModalOpen={isImageModalOpen}
        setIsImageModalOpen={setIsImageModalOpen}
        isLinkModalOpen={isLinkModalOpen}
        setIsLinkModalOpen={setIsLinkModalOpen}
        linkMenuPosition={linkMenuPosition}
        setLinkMenuPosition={setLinkMenuPosition}
        selectedLink={selectedLink}
        setSelectedLink={setSelectedLink}
        handleImageEmbed={handleImageEmbed}
        handleLinkSave={handleLinkSave}
      />
    </div>
  );

  // For reviews, wrap with CommentEditorBanner which handles loading, banners, and availability state
  if (isReview) {
    return (
      <CommentEditorBanner isEditing={editing}>
        {({ canReview, refetchAvailability, banner }) => {
          refetchAvailabilityRef.current = refetchAvailability;
          return renderEditor(canReview, banner);
        }}
      </CommentEditorBanner>
    );
  }

  // For non-reviews, render editor directly
  return renderEditor(true);
};
