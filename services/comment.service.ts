import { ContentType } from '@/types/work';
import { ApiClient } from './client';
import {
  Comment,
  CommentFilter,
  CommentSort,
  CommentPrivacyType,
  ContentFormat,
  CommentType,
  QuillContent,
  transformComment,
} from '@/types/comment';
import { ID } from '@/types/root';
import { mapAppContentTypeToApiType } from '@/utils/contentTypeMapping';

/** Top-level comments per page on every comment list (the API allows up to 500). */
export const COMMENTS_PAGE_SIZE = 50;

interface FetchCommentsOptions {
  documentId: number;
  contentType: ContentType;
  filter?: CommentFilter;
  sort?: CommentSort;
  page?: number;
  pageSize?: number;
  childPageSize?: number;
  ascending?: boolean;
  privacyType?: CommentPrivacyType;
}

interface CommentResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: any[];
}

export interface CreateCommentOptions {
  workId: ID;
  contentType: ContentType;
  content?: QuillContent | string;
  contentFormat?: ContentFormat;
  threadId?: ID;
  parentId?: ID;
  privacyType?: CommentPrivacyType;
  bountyAmount?: number;
  bountyType?: CommentType;
  expirationDate?: string;
  commentType?: CommentType;
  threadType?: string;
  mentions: string[];
  /** Key insight points a review bounty asks about, with their questions. */
  keyInsightPoints?: BountyPointSelection;
}

export interface BountyPointSelection {
  itemIds: number[];
  questions: Record<number, string | null>;
}

export interface UpdateCommentOptions {
  commentId: ID;
  documentId: ID;
  contentType: ContentType;
  content: string | QuillContent;
  contentFormat?: ContentFormat;
  mentions: string[];
}

export interface DeleteCommentOptions {
  commentId: ID;
  documentId: ID;
  contentType: ContentType;
}

export interface CreateCommunityReviewOptions {
  unifiedDocumentId: ID;
  commentId: ID;
  score: number | null;
}

export interface FetchCommentOptions {
  commentId: ID;
  documentId: ID;
  contentType: ContentType;
}

export interface FetchCommentRepliesOptions {
  commentId: ID;
  documentId: ID;
  contentType: ContentType;
  page?: number;
  pageSize?: number;
  sort?: CommentSort;
  ascending?: boolean;
}

export class CommentService {
  private static readonly BASE_PATH = '/api';

  static async createComment({
    workId,
    contentType,
    content,
    parentId,
    bountyAmount,
    bountyType,
    expirationDate,
    privacyType = 'PUBLIC',
    commentType = 'GENERIC_COMMENT',
    threadType,
    mentions,
    keyInsightPoints,
  }: CreateCommentOptions): Promise<Comment> {
    const contentTypePath = mapAppContentTypeToApiType(contentType);
    const path =
      `${this.BASE_PATH}/${contentTypePath}/${workId}/comments/` +
      (bountyAmount ? 'create_comment_with_bounty/' : 'create_rh_comment/');

    // Default threadType to commentType if not specified
    const effectiveThreadType = threadType || commentType;

    // Keep thread_type as original value (no mapping)
    const backendThreadType = effectiveThreadType;

    const payload = {
      comment_content_json: content,
      comment_content_type: 'TIPTAP',
      thread_type: backendThreadType,
      privacy_type: privacyType,
      ...(bountyAmount && { amount: bountyAmount, bounty_type: bountyType }),
      ...(expirationDate && { expiration_date: expirationDate }),
      ...(commentType && { comment_type: commentType }),
      ...(parentId && {
        parent_id: parentId,
        comment_type: commentType,
        thread_type: threadType,
      }),
      ...(mentions && { mentions }),
      ...(bountyAmount &&
        keyInsightPoints?.itemIds.length && {
          key_insight_item_ids: keyInsightPoints.itemIds,
          key_insight_questions: keyInsightPoints.questions,
        }),
    };

    const response = await ApiClient.post<any>(path, payload);
    const transformedComment = transformComment(response);

    return transformedComment;
  }

  static async fetchComments({
    documentId,
    contentType,
    filter,
    sort = 'BEST',
    page,
    pageSize = COMMENTS_PAGE_SIZE,
    childPageSize = 9,
    ascending = false,
    privacyType = 'PUBLIC',
  }: FetchCommentsOptions): Promise<{ comments: Comment[]; count: number }> {
    const contentTypePath = mapAppContentTypeToApiType(contentType);
    const queryParams = new URLSearchParams({
      page_size: pageSize.toString(),
      child_page_size: childPageSize.toString(),
      ascending: ascending.toString(),
      privacy_type: privacyType,
      ordering: sort,
      parent__isnull: 'true',
    });

    if (filter) {
      queryParams.append('filtering', filter);
    }

    if (page) {
      queryParams.append('page', page.toString());
    }

    const path = `${this.BASE_PATH}/${contentTypePath}/${documentId}/comments/?${queryParams.toString()}`;

    const response = await ApiClient.get<CommentResponse>(path);

    return {
      comments: response.results.map(transformComment),
      count: response.count,
    };
  }

  static async updateComment({
    commentId,
    documentId,
    contentType,
    content,
    contentFormat,
    mentions,
  }: UpdateCommentOptions): Promise<Comment> {
    const contentTypePath = mapAppContentTypeToApiType(contentType);
    const path = `${this.BASE_PATH}/${contentTypePath}/${documentId}/comments/${commentId}/`;
    const payload = {
      comment_content_json: content,
      comment_content_type: contentFormat,
      ...(mentions && { mentions }),
    };

    const response = await ApiClient.patch<any>(path, payload);
    return transformComment(response);
  }

  static async deleteComment({
    commentId,
    documentId,
    contentType,
  }: DeleteCommentOptions): Promise<void> {
    const contentTypePath = mapAppContentTypeToApiType(contentType);
    const path = `${this.BASE_PATH}/${contentTypePath}/${documentId}/comments/${commentId}/censor/`;
    await ApiClient.patch(path);
  }

  static async createCommunityReview({
    unifiedDocumentId,
    commentId,
    score,
  }: CreateCommunityReviewOptions): Promise<any> {
    const path = `${this.BASE_PATH}/researchhub_unified_document/${unifiedDocumentId}/review/`;
    const payload = {
      score,
      object_id: commentId,
      content_type: 'rhcommentmodel',
    };

    const response = await ApiClient.post<any>(path, payload);
    return response;
  }

  static async fetchComment({
    commentId,
    documentId,
    contentType,
  }: FetchCommentOptions): Promise<Comment> {
    const contentTypePath = mapAppContentTypeToApiType(contentType);
    const path = `${this.BASE_PATH}/${contentTypePath}/${documentId}/comments/${commentId}/`;
    const response = await ApiClient.get<any>(path);
    return transformComment(response);
  }

  static async fetchCommentReplies({
    commentId,
    documentId,
    contentType,
    page = 1,
    pageSize = 10,
    sort = 'BEST',
    ascending = false,
  }: FetchCommentRepliesOptions): Promise<{ replies: Comment[]; count: number }> {
    const contentTypePath = mapAppContentTypeToApiType(contentType);
    // Calculate child_offset based on page and pageSize
    const childOffset = (page - 1) * pageSize;

    const queryParams = new URLSearchParams({
      ordering: sort,
      child_count: pageSize.toString(),
      child_offset: childOffset.toString(),
      ascending: ascending.toString(),
    });

    // Note: The URL format is different - we're getting the comment itself with its replies
    const path = `${this.BASE_PATH}/${contentTypePath}/${documentId}/comments/${commentId}/?${queryParams}`;

    console.log(`[CommentService] Fetching more replies with URL: ${path}`);

    const response = await ApiClient.get<any>(path);

    if (!response) {
      return { replies: [], count: 0 };
    }

    // The response structure is different - the replies are in the children field of the comment
    const replies = (response.children || []).map(transformComment);
    const count = response.children_count || 0;

    return { replies, count };
  }

  /**
   * Fetches all author posts for a document. Backed by the AUTHOR_UPDATE
   * comment filter — the backend constant remains unchanged for compatibility
   * even though the frontend surfaces these as "posts".
   */
  static async fetchAuthorPosts({
    documentId,
    contentType,
  }: {
    documentId: number;
    contentType: ContentType;
  }): Promise<Comment[]> {
    try {
      const { comments } = await this.fetchComments({
        documentId,
        contentType,
        filter: 'AUTHOR_UPDATE',
        sort: 'CREATED_DATE',
        ascending: false, // newest first — consumed by the AuthorPosts carousel
        pageSize: 100,
      });

      return comments;
    } catch (error) {
      console.error('Error fetching author posts:', error);
      return [];
    }
  }
}
