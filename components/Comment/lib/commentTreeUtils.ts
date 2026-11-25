import { Comment } from '@/types/comment';

/**
 * This file contains utilities for manipulating comment trees, including
 * traversing, finding, adding, updating, and removing comments.
 */

/**
 * Traverses a comment tree and applies a transform function to each comment
 * @param comments The array of comments to traverse
 * @param transformFn The function to apply to each comment
 * @param parent Optional parent comment
 * @returns A new array of comments with the transform function applied
 */
export const traverseCommentTree = (
  comments: Comment[],
  transformFn: (comment: Comment, parent?: Comment) => Comment | null,
  parent?: Comment
): Comment[] => {
  if (!comments || !Array.isArray(comments)) {
    console.warn('traverseCommentTree called with invalid comments:', comments);
    return [];
  }

  console.log(
    `[traverseCommentTree] Processing ${comments.length} comments${parent ? ` under parent ${parent.id}` : ''}`
  );

  return comments
    .map((comment) => {
      // Apply the transform function to the current comment
      const transformedComment = transformFn(comment, parent);

      // If the transform function returns null, filter out this comment
      if (transformedComment === null) {
        console.log(`[traverseCommentTree] Comment ${comment.id} was filtered out`);
        return null;
      }

      // If the comment has replies, recursively traverse them
      if (transformedComment.replies && transformedComment.replies.length > 0) {
        console.log(
          `[traverseCommentTree] Processing ${transformedComment.replies.length} replies of comment ${transformedComment.id}`
        );

        // Create a new comment object with transformed replies
        const commentWithTransformedReplies = {
          ...transformedComment,
          replies: traverseCommentTree(transformedComment.replies, transformFn, transformedComment),
        };

        return commentWithTransformedReplies;
      }

      // If the comment has no replies, return it as is
      return transformedComment;
    })
    .filter(Boolean) as Comment[]; // Filter out null comments
};

/**
 * Finds a comment in the comment tree by ID
 * @param comments The comment tree to search
 * @param commentId The ID of the comment to find
 * @returns The found comment or null if not found
 */
export const findCommentById = (comments: Comment[], commentId: number): Comment | null => {
  // Helper function to search recursively
  const search = (commentsToSearch: Comment[], depth: number = 0): Comment | null => {
    if (!commentsToSearch || !Array.isArray(commentsToSearch)) {
      return null;
    }

    // Check if the comment is in the current level
    for (const comment of commentsToSearch) {
      if (comment.id === commentId) {
        return comment;
      }

      // If the comment has replies, search them recursively
      if (comment.replies && comment.replies.length > 0) {
        const found = search(comment.replies, depth + 1);
        if (found) {
          return found;
        }
      }
    }

    return null;
  };

  return search(comments);
};

/**
 * Adds a reply to a parent comment in the comment tree
 * @param comments The comment tree
 * @param parentId The ID of the parent comment
 * @param reply The reply to add
 * @returns The updated comment tree
 */
export const addReplyDeep = (comments: Comment[], parentId: number, reply: Comment): Comment[] => {
  // Make a deep copy to avoid mutation issues
  const result = JSON.parse(JSON.stringify(comments));
  console.log(`Adding reply to parent ${parentId}`);

  // Ensure the reply has the correct parentId
  const replyToAdd = {
    ...reply,
    parentId,
  };

  // Check if this reply already exists in the tree
  const existingReply = findCommentById(result, reply.id);
  if (existingReply) {
    console.log(`Reply ${reply.id} already exists in the tree, skipping addition`);
    return result;
  }

  // Find the parent comment
  const found = findCommentById(result, parentId);

  if (found) {
    console.log(`Found parent comment ${parentId}, adding reply ${reply.id}`);

    // Initialize replies array if it doesn't exist
    if (!found.replies) {
      found.replies = [];
    }

    // Check if the reply is already in the parent's replies
    const alreadyExists = found.replies.some(
      (existingReply: Comment) => existingReply.id === reply.id
    );
    if (alreadyExists) {
      console.log(
        `Reply ${reply.id} already exists in parent ${parentId}'s replies, skipping addition`
      );
      return result;
    }

    // Add the reply
    found.replies.push(replyToAdd);

    // Update reply count
    found.replyCount = (found.replyCount || 0) + 1;
    found.childrenCount = (found.childrenCount || 0) + 1;
  } else {
    console.error(`Could not find parent comment with ID ${parentId}`);
  }

  return result;
};

/**
 * Updates a comment in the comment tree
 * @param comments The comment tree
 * @param updatedComment The updated comment
 * @returns The updated comment tree
 */
export const updateReplyDeep = (comments: Comment[], updatedComment: Comment): Comment[] => {
  // Make a deep copy to avoid mutation issues
  const result = JSON.parse(JSON.stringify(comments));
  console.log(`Updating comment ${updatedComment.id}`);

  // Check if this is an optimistic comment being updated with real data
  const isOptimisticUpdate =
    updatedComment.metadata?.wasOptimistic ||
    updatedComment.metadata?.originalOptimisticId !== undefined;

  // If this is an optimistic update, also look for the original optimistic ID
  const originalOptimisticId = updatedComment.metadata?.originalOptimisticId;

  return traverseCommentTree(result, (comment) => {
    if (comment.id === updatedComment.id) {
      console.log(`Found and updating comment ${updatedComment.id}`);
      return {
        ...comment,
        ...updatedComment,
        // Preserve replies
        replies: comment.replies || updatedComment.replies || [],
      };
    }

    // If this is an optimistic update, also check for the original optimistic ID
    if (isOptimisticUpdate && originalOptimisticId && comment.id === originalOptimisticId) {
      console.log(
        `Found optimistic comment ${originalOptimisticId} and updating with real data ${updatedComment.id}`
      );
      return {
        ...comment,
        ...updatedComment,
        id: updatedComment.id, // Replace the optimistic id with the real one
        // Preserve replies
        replies: comment.replies || updatedComment.replies || [],
      };
    }

    return comment;
  });
};

/**
 * One line of a comment's thread: a reply, or the "show more replies" control for
 * the comment whose replies aren't all loaded yet. A flattened reply to another reply
 * names that reply's author in `replyingTo`, since it no longer sits under it.
 */
export type ThreadEntry =
  | { kind: 'reply'; comment: Comment; replyingTo?: string }
  | { kind: 'more'; parentId: number; remaining: number };

/**
 * Lists the "show more replies" entry when not all of a comment's replies are loaded.
 * With none loaded, the count covers every reply below, since loading brings them all.
 */
const listMoreReplies = (parent: Comment): ThreadEntry[] => {
  const loaded = parent.replies?.length ?? 0;
  const remaining = loaded ? parent.childrenCount - loaded : parent.hiddenRepliesCount;
  return parent.childrenCount > loaded ? [{ kind: 'more', parentId: parent.id, remaining }] : [];
};

/** Lists a comment's direct replies, each to draw its own thread beneath it. */
export const listReplies = (parent: Comment): ThreadEntry[] => [
  ...(parent.replies ?? []).map(
    (reply): ThreadEntry => ({ kind: 'reply', comment: { ...reply, parentId: parent.id } })
  ),
  ...listMoreReplies(parent),
];

/**
 * Flattens a comment's replies, and replies to those replies, into one column in
 * reading order, so the thread shows only one level deep under its comment.
 * `replyingTo` is the author of `parent` when `parent` is itself a reply.
 */
export const flattenThread = (parent: Comment, replyingTo?: string): ThreadEntry[] => {
  const entries: ThreadEntry[] = [];
  for (const reply of parent.replies ?? []) {
    entries.push(
      { kind: 'reply', comment: { ...reply, parentId: parent.id }, replyingTo },
      ...flattenThread(reply, reply.createdBy.fullName)
    );
  }
  return [...entries, ...listMoreReplies(parent)];
};
