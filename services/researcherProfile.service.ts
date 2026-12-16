import { ApiClient } from './client';
import {
  type OpenAlexInstitution,
  type RawOpenAlexAuthor,
  transformOpenAlexAuthor,
} from '@/types/researcherProfile';

const BASE = '/api/user/';
type ProfileResponse = { author: RawOpenAlexAuthor | null };

export class ResearcherProfileService {
  static async get() {
    const { author } = await ApiClient.get<ProfileResponse>(BASE + 'researcher-profile/');
    return author && transformOpenAlexAuthor(author);
  }

  static async save(id: string | null) {
    const { author } = await ApiClient.patch<ProfileResponse>(BASE + 'researcher-profile/', {
      openalex_author_id: id,
    });
    return author && transformOpenAlexAuthor(author);
  }

  static async search(query: string, page: number, institutionId?: string) {
    const params = new URLSearchParams({ q: query, page: String(page) });
    if (institutionId) params.set('institution_id', institutionId);
    const { results, has_more } = await ApiClient.get<{
      results: RawOpenAlexAuthor[];
      has_more: boolean;
    }>(BASE + 'openalex/search/?' + params);
    return { matches: results.map(transformOpenAlexAuthor), hasMore: has_more };
  }

  static async institutions(query: string) {
    const { results } = await ApiClient.get<{ results: OpenAlexInstitution[] }>(
      BASE + 'openalex/institutions/?q=' + encodeURIComponent(query)
    );
    return results;
  }

  static async orcidSuggestion() {
    const { author } = await ApiClient.get<ProfileResponse>(BASE + 'openalex/orcid/');
    return author && transformOpenAlexAuthor(author);
  }

  static async publications(id: string) {
    const { titles } = await ApiClient.get<{ titles: string[] }>(
      BASE + 'openalex/' + encodeURIComponent(id) + '/publications/'
    );
    return titles;
  }
}
