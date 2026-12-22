'use client';

import { useState } from 'react';
import { DidNotLoad } from '@/components/DidNotLoad';
import { loadLater } from '@/hooks/loadLater';
import { CollapsedCommentEditor, startsCollapsed } from './CollapsedCommentEditor';
import type { CommentEditorProps } from './CommentEditor';

const useCommentEditor = loadLater(() =>
  import('./CommentEditor').then((mod) => mod.CommentEditor)
);

/**
 * The comment editor, loaded the first time someone who can write is shown one:
 * its text engine outweighs the rest of a comment feed, and signed-out readers
 * never use it. Until it arrives its collapsed box stands in, and a press on
 * that opens the editor as soon as it can; a gray box holds the place of an
 * editor that opens ready to write.
 */
export function LazyCommentEditor(props: Readonly<CommentEditorProps>) {
  const { Component: CommentEditor, hasFailed, load } = useCommentEditor();
  const [isPressed, setIsPressed] = useState(false);

  if (CommentEditor) {
    return <CommentEditor {...props} autoFocus={props.autoFocus || isPressed} />;
  }
  if (hasFailed) return <DidNotLoad what="The comment box" onRetry={load} />;
  if (startsCollapsed(props)) {
    return (
      <CollapsedCommentEditor commentType={props.commentType} onExpand={() => setIsPressed(true)} />
    );
  }
  return <div className="h-40 animate-pulse rounded-lg bg-gray-100" />;
}
