import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { getGrantBadgeAmount } from '@/types/grant';
import { buildWorkUrl } from '@/utils/url';

export interface Face {
  readonly src: string;
  readonly alt: string;
}

/** What the open RFPs on the homepage add up to, counted from the feed it already loaded. */
export interface OpenFundingTotals {
  readonly usd: number;
  readonly rfps: number;
  readonly proposals: number;
  /** The newest few who applied, across all of them. */
  readonly applicantFaces: readonly Face[];
}

/** One RFP with its funder on one side and the scientists who applied on the other. */
export interface FundingMatch {
  readonly title: string;
  readonly href: string;
  readonly funder: { readonly name: string; readonly image: string };
  readonly usd: number;
  readonly applicants: number;
  readonly applicantFaces: readonly Face[];
}

const FACES_SHOWN = 5;

const contentOf = (entry: FeedEntry) => entry.content as FeedGrantContent;
const applicantsOf = (entry: FeedEntry) => contentOf(entry).grant.applicants ?? [];

const facesOf = (entries: readonly FeedEntry[]): Face[] =>
  entries
    .flatMap(applicantsOf)
    .slice(0, FACES_SHOWN)
    .map(({ profile }) => ({ src: profile.profileImage || '', alt: profile.fullName }));

export function openFundingTotals(entries: readonly FeedEntry[]): OpenFundingTotals {
  return {
    usd: entries.reduce((sum, entry) => sum + getGrantBadgeAmount(contentOf(entry).grant).usd, 0),
    rfps: entries.length,
    proposals: entries.reduce((sum, entry) => sum + applicantsOf(entry).length, 0),
    applicantFaces: facesOf(entries),
  };
}

/** The open RFP most scientists applied to, or null while none has applicants. */
export function topFundingMatch(entries: readonly FeedEntry[]): FundingMatch | null {
  const top = entries.reduce<FeedEntry | null>(
    (best, entry) =>
      applicantsOf(entry).length > (best ? applicantsOf(best).length : 0) ? entry : best,
    null
  );
  if (!top) return null;
  const content = contentOf(top);
  const { grant } = content;
  return {
    title: grant.shortTitle || content.title,
    href: buildWorkUrl({ id: content.id, slug: content.slug, contentType: 'funding_request' }),
    funder: {
      name: grant.organization || content.organization || grant.createdBy.fullName,
      image: grant.createdBy.profileImage || '',
    },
    usd: getGrantBadgeAmount(grant).usd,
    applicants: applicantsOf(top).length,
    applicantFaces: facesOf([top]),
  };
}
