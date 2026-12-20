'use client';

import { CommentFeed } from '@/components/Comment/CommentFeed';
import type { Work } from '@/types/work';
import { useStorageKey } from '@/utils/storageKeys';

/** A proposal's Discussion tab: the comment editor and the comments. Reviews have a tab of their own. */
export function ProposalDiscussionTab({ work }: { work: Work }) {
  const storageKey = useStorageKey('rh-comments');

  return (
    <div className="min-w-0 pb-8">
      <CommentFeed
        key={`comment-feed-${work.id}`}
        unifiedDocumentId={work.unifiedDocumentId || null}
        documentId={work.id}
        contentType={work.contentType}
        commentType="GENERIC_COMMENT"
        workAuthors={work.authors}
        editorProps={{ storageKey: `${storageKey}-comment-feed-${work.id}` }}
        work={work}
      />
    </div>
  );
}
