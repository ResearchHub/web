'use client';

import type { Editor } from '@tiptap/react';
import { DidNotLoad } from '@/components/DidNotLoad';
import { NotebookSkeleton } from '@/components/skeletons/NotebookSkeleton';
import { loadLater } from '@/hooks/loadLater';
import { cn } from '@/utils/styles';

// The document editor also lays out text that is only read. It is the largest
// part of the pages that show one, so their buttons don't wait for it.
const useDocumentEditor = loadLater(() =>
  import('@/components/Editor/components/BlockEditor/components/BlockEditorClientWrapper').then(
    (mod) => mod.BlockEditorClientWrapper
  )
);

interface PostBlockEditorProps {
  content?: string;
  contentJson?: string;
  editable?: boolean;
  onEditorReady?: (editor: Editor | null) => void;
  className?: string;
}

/**
 * A wrapper for BlockEditorClientWrapper in a post's card. The editor's own
 * padding comes off through `.post-content` in globals.css.
 */
export const PostBlockEditor = ({
  content,
  contentJson,
  editable = false,
  onEditorReady,
  className,
}: PostBlockEditorProps) => {
  const { Component: DocumentEditor, hasFailed, load } = useDocumentEditor();

  return (
    <div className={cn('post-content bg-white rounded-lg shadow-sm border p-6 mb-6', className)}>
      {DocumentEditor && (
        <DocumentEditor
          content={content}
          contentJson={contentJson}
          editable={editable}
          setEditor={onEditorReady}
        />
      )}
      {!DocumentEditor && !hasFailed && <NotebookSkeleton />}
      {hasFailed && <DidNotLoad what="The text" onRetry={load} />}
    </div>
  );
};
