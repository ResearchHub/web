import { ApiClient } from './client';
import { FeedEntry, FeedApiResponse, transformFeedEntry, RawApiFeedEntry } from '@/types/feed';

export class FeedService {
  private static readonly BASE_PATH = '/api/feed';
  private static readonly FUNDING_PATH = '/api/funding_feed';
  private static readonly GRANT_PATH = '/api/grant_feed';
  private static readonly JOURNAL_V2_PATH = '/api/journal_v2_feed';
  private static readonly PENDING_MODERATION_PATH = '/api/moderator_feed/pending_moderation';

  static async getFeed(params?: {
    page?: number;
    pageSize?: number;
    feedView?: 'popular' | 'following' | 'latest' | string;
    hubSlug?: string;
    contentType?: string;
    source?: 'all' | 'researchhub';
    endpoint?: 'feed' | 'funding_feed' | 'grant_feed' | 'journal_v2_feed' | 'pending_moderation';
    fundraiseStatus?: 'OPEN' | 'CLOSED';
    grantId?: number;
    createdBy?: number;
    ordering?: string;
    includeHotScoreBreakdown?: boolean;
    filter?: string;
    status?: string;
    userId?: string;
    viewAsUserId?: number;
    includePrivate?: boolean;
    /** False leaves out what is still open but past its deadline (the API's default keeps it). */
    includeEnded?: boolean;
  }): Promise<{ entries: FeedEntry[]; hasMore: boolean; count: number }> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.pageSize) queryParams.append('page_size', params.pageSize.toString());
    if (params?.feedView) queryParams.append('feed_view', params.feedView);
    if (params?.hubSlug) queryParams.append('hub_slug', params.hubSlug);
    if (params?.contentType) queryParams.append('content_type', params.contentType);
    if (params?.source) queryParams.append('source', params.source);
    if (params?.fundraiseStatus) queryParams.append('fundraise_status', params.fundraiseStatus);
    if (params?.grantId) queryParams.append('grant_id', params.grantId.toString());
    if (params?.createdBy) queryParams.append('created_by', params.createdBy.toString());

    if (params?.ordering) {
      queryParams.append('ordering', params.ordering);
    }
    if (params?.includeHotScoreBreakdown) {
      queryParams.append('include_hot_score_breakdown', 'true');
    }
    if (params?.filter) queryParams.append('filter', params.filter);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.includeEnded === false) queryParams.append('include_ended', 'false');
    if (params?.userId) queryParams.append('user_id', params.userId);
    if (params?.viewAsUserId) {
      queryParams.append('view_as_user_id', params.viewAsUserId.toString());
    }
    if (params?.includePrivate) {
      queryParams.append('include_private', 'true');
    }

    // Determine which endpoint to use
    const endpointToPath: Record<string, string> = {
      funding_feed: this.FUNDING_PATH,
      grant_feed: this.GRANT_PATH,
      journal_v2_feed: this.JOURNAL_V2_PATH,
      pending_moderation: this.PENDING_MODERATION_PATH,
    };
    const basePath = endpointToPath[params?.endpoint ?? ''] ?? this.BASE_PATH;
    const url = `${basePath}/${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;

    try {
      // Use ApiClient for both server and client environments
      const isServer = typeof window === 'undefined';
      console.log(`Fetching feed from URL: ${url} (${isServer ? 'server-side' : 'client-side'})`);

      const response = await ApiClient.get<FeedApiResponse>(url);

      const transformedEntries = response.results
        .map((entry: RawApiFeedEntry) => {
          try {
            return transformFeedEntry(entry);
          } catch (error) {
            console.error('Error transforming feed entry:', error, entry);
            return null;
          }
        })
        .filter((entry): entry is FeedEntry => !!entry);

      // Return the transformed entries
      return {
        entries: transformedEntries,
        hasMore: !!response.next,
        count: response.count ?? transformedEntries.length,
      };
    } catch (error) {
      console.error('Error fetching feed:', error);
      // Return empty entries on error
      return {
        entries: [],
        hasMore: false,
        count: 0,
      };
    }
  }
}
