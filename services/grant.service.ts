import { ApiClient } from './client';
import { FeedEntry, transformFeedEntry, RawApiFeedEntry } from '@/types/feed';
import { transformGrant, type Grant } from '@/types/grant';

interface GrantFeedResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: RawApiFeedEntry[];
}

export interface GetGrantsParams {
  page?: number;
  pageSize?: number;
  status?: 'OPEN' | 'CLOSED';
  ordering?: 'newest' | 'oldest' | 'best' | 'most_applicants' | 'upvotes' | 'amount_raised';
  createdBy?: number | string;
}

export class GrantService {
  private static readonly BASE_PATH = '/api/grant';
  private static readonly GRANT_FEED_PATH = '/api/grant_feed';

  /**
   * Fetches grants from the grant feed endpoint
   * @param params Query parameters for filtering grants
   * @returns Array of grant feed entries and pagination info
   */
  static async getGrants(params?: GetGrantsParams): Promise<{
    grants: FeedEntry[];
    hasMore: boolean;
    total: number;
  }> {
    const queryParams = new URLSearchParams();
    queryParams.append('content_type', 'GRANT');
    queryParams.append('page', (params?.page || 1).toString());
    queryParams.append('page_size', (params?.pageSize || 20).toString());

    if (params?.status) {
      queryParams.append('status', params.status);
    }

    if (params?.ordering) {
      queryParams.append('ordering', params.ordering);
    }

    if (params?.createdBy) {
      queryParams.append('created_by', params.createdBy.toString());
    }

    const url = `${this.GRANT_FEED_PATH}/?${queryParams.toString()}`;

    try {
      const response = await ApiClient.get<GrantFeedResponse>(url);

      const grants = response.results
        .map((entry) => {
          try {
            return transformFeedEntry(entry);
          } catch (error) {
            console.error('Error transforming grant entry:', error, entry);
            return null;
          }
        })
        .filter((entry): entry is FeedEntry => entry !== null);

      return {
        grants,
        hasMore: !!response.next,
        total: response.count,
      };
    } catch (error) {
      console.error('Error fetching grants:', error);
      return {
        grants: [],
        hasMore: false,
        total: 0,
      };
    }
  }

  /**
   * One grant with its proposals (`applications`), ranked as the RFP page
   * shows them. Only proposals the viewer may see are included.
   */
  static async getGrant(id: number | string): Promise<Grant> {
    const raw = await ApiClient.get<unknown>(`${this.BASE_PATH}/${id}/`);
    return transformGrant(raw);
  }
}
