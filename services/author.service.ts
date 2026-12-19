import { ApiClient } from './client';
import { User, transformUser } from '@/types/user';
import {
  type AuthorProfileSummary,
  type FundingGivenPage,
  transformAuthorProfileSummary,
  transformFundingGivenRow,
} from '@/types/authorProfileSummary';

interface AuthorProfileResponse {
  id: number;
  first_name: string;
  last_name: string;
  profile_image?: string | null;
  description?: string | null;
  headline?: string | null;
  facebook?: string | null;
  twitter?: string | null;
  linkedin?: string | null;
  google_scholar?: string | null;
  education?: any[];
  [key: string]: any; // Allow other properties
}

export interface AuthorUpdatePayload {
  first_name?: string;
  last_name?: string;
  description?: string;
  // Using a more generic education type that accepts both string and number for id
  education?: Array<{
    id?: string | number;
    name?: string;
    // Allow other properties
    [key: string]: any;
  }>;
  headline?: { title: string; isPublic?: boolean } | string | null;
  linkedin?: string | null;
  twitter?: string | null;
  orcid_id?: string | null;
  google_scholar?: string | null;
}

export class AuthorService {
  private static readonly AUTHORS_PATH = '/api/author';

  // Cache to store previously fetched author data
  private static authorCache: Record<number, User> = {};

  /**
   * Soft-delete an author profile. The API also deactivates any linked user.
   */
  static async deleteAuthor(authorId: number): Promise<void> {
    await ApiClient.deleteNoContent(`${this.AUTHORS_PATH}/${authorId}/`);
    delete this.authorCache[authorId];
  }

  /**
   * Get author information for the tooltip
   */
  static async getAuthorInfo(authorId: number): Promise<User> {
    // Check if we already have cached data for this author
    if (this.authorCache[authorId]) {
      return this.authorCache[authorId];
    }

    try {
      const response = await ApiClient.get<AuthorProfileResponse>(
        `${this.AUTHORS_PATH}/${authorId}/minimal_overview/`
      );

      // Check response structure and ensure it contains expected fields
      if (!response) {
        throw new Error('Received empty response from API');
      }

      // Properly prepare the data for transformUser
      let userData;
      if ('author_profile' in response) {
        // Response already has the expected structure
        userData = transformUser(response);
      } else if ('id' in response) {
        // Response is an author profile directly - wrap it properly
        // Create a user object with the author profile data
        userData = transformUser({
          id: response.id,
          first_name: response.first_name,
          last_name: response.last_name,
          is_verified: response.is_verified,
          author_profile: {
            ...response,
            id: response.id,
            first_name: response.first_name,
            last_name: response.last_name,
            profile_image: response.profile_image,
            description: response.description,
            orcid_id: response.orcid_id,
            user_id: response.user,
          },
        });
      } else {
        throw new Error('Response does not contain expected author data');
      }

      // Cache the result
      this.authorCache[authorId] = userData;

      return userData;
    } catch (error) {
      console.error(`Error fetching author info for ID ${authorId}:`, error);

      // Try to fetch using the alternative method if the first one fails
      try {
        console.log(`Trying alternative method for author ID: ${authorId}`);
        const response = await ApiClient.get<AuthorProfileResponse>(
          `${this.AUTHORS_PATH}/${authorId}/`
        );
        console.log('Alternative method response structure:', Object.keys(response || {}));

        // Ensure the response is wrapped correctly for transformUser
        const userData = transformUser({
          id: response.id,
          first_name: response.first_name,
          last_name: response.last_name,
          is_verified: response.is_verified,
          author_profile: {
            ...response,
            id: response.id,
            first_name: response.first_name,
            last_name: response.last_name,
            profile_image: response.profile_image,
            description: response.description,
            orcid_id: response.orcid_id,
          },
        });

        // Cache the result
        this.authorCache[authorId] = userData;

        return userData;
      } catch (secondError) {
        console.error(`Both fetch methods failed for author ID ${authorId}:`, secondError);
        throw error; // Throw the original error
      }
    }
  }

  /**
   * Update author profile data using JSON
   */
  static async updateAuthorProfileData(
    authorId: number,
    params: AuthorUpdatePayload
  ): Promise<void> {
    try {
      // Send JSON payload using PATCH
      await ApiClient.patch(`${this.AUTHORS_PATH}/${authorId}/`, params);
      // Invalidate cache
      delete this.authorCache[authorId];
    } catch (error) {
      console.error(`Error updating author data via PATCH JSON for ID ${authorId}:`, error);
      throw error; // Re-throw
    }
  }

  /**
   * Update author profile image using FormData
   */
  static async updateAuthorProfileImage(authorId: number, coverImage: File | Blob): Promise<void> {
    if (!coverImage) {
      throw new Error('Invalid image data URL');
    }

    try {
      const formData = new FormData();
      formData.append('profile_image', coverImage);

      // Send FormData using PATCH
      await ApiClient.patch(`${this.AUTHORS_PATH}/${authorId}/`, formData);
      // Invalidate cache
      delete this.authorCache[authorId];
    } catch (error) {
      console.error(`Error updating author image via PATCH FormData for ID ${authorId}:`, error);
      throw error; // Re-throw
    }
  }

  /**
   * What the author has given, published and reviewed, with the roles their
   * profile shows. The same for every visitor; fresh for the author themself.
   */
  static async getProfileSummary(authorId: number): Promise<AuthorProfileSummary> {
    const response = await ApiClient.get<any>(`${this.AUTHORS_PATH}/${authorId}/profile_summary/`);
    return transformAuthorProfileSummary(response);
  }

  /** Whether visitors to the author's profile see what they gave. Only the author may set it. */
  static async setFundingGivenPublic(authorId: number, isPublic: boolean): Promise<void> {
    await ApiClient.patch(`${this.AUTHORS_PATH}/${authorId}/`, {
      is_funding_given_public: isPublic,
    });
  }

  /** The proposals and RFPs the author gave to, one row per work, largest gift first. */
  static async getFundingGiven(
    authorId: number,
    { page = 1, pageSize = 20 }: { page?: number; pageSize?: number } = {}
  ): Promise<FundingGivenPage> {
    const response = await ApiClient.get<any>(
      `${this.AUTHORS_PATH}/${authorId}/funding_given/?page=${page}&page_size=${pageSize}`
    );
    return {
      rows: (response?.results ?? []).map(transformFundingGivenRow),
      count: response?.count ?? 0,
      hasMore: Boolean(response?.next),
    };
  }

  /**
   * Clear the cache for testing or when needed
   */
  static clearCache(): void {
    this.authorCache = {};
  }
}
