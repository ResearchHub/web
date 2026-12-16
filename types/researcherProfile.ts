import { createTransformer } from './transformer';

export interface OpenAlexInstitution {
  id: string;
  name: string;
  country: string | null;
}

export interface RawOpenAlexAuthor {
  openalex_author_id: string;
  display_name: string;
  institutions: string[];
  top_topics: string[];
  orcid: string | null;
  works_count: number | null;
  cited_by_count: number | null;
}

export const transformOpenAlexAuthor = createTransformer((raw: RawOpenAlexAuthor) => ({
  id: raw.openalex_author_id,
  name: raw.display_name,
  institutions: raw.institutions,
  topics: raw.top_topics,
  orcid: raw.orcid?.split('/').pop(),
  works: raw.works_count,
  citations: raw.cited_by_count,
}));

export type OpenAlexAuthor = ReturnType<typeof transformOpenAlexAuthor>;
