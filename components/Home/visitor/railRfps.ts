import { isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import type { FeedEntry, FeedGrantContent } from '@/types/feed';
import { buildWorkUrl } from '@/utils/url';
import { rfpAmount, type CardFace } from '../OpenFundingCard';
import { RFP_NOTES, SHOWN_RFPS, type ExampleId } from './examples';

/** An open RFP from the live feed, as the rail beside the square shows it. */
export interface RailRfp {
  readonly key: string;
  readonly id: number;
  readonly title: string;
  readonly cover?: string;
  readonly href: string;
  /** Its money, the same figure as on the homepage. */
  readonly usd: number;
  /** What the money is ("goal", "available"), for its preview on the square. */
  readonly word: string;
  /** Who put it up, if not ResearchHub's own. */
  readonly organization?: string;
  /** A line on what it is after, and its timing, where its page gives them. */
  readonly description?: string;
  readonly facts: readonly string[];
  readonly prize: boolean;
  readonly funders: number;
  readonly faces: readonly CardFace[];
  /** One of the two RFPs the square has a full preview for. */
  readonly example?: ExampleId;
}

export function toRailRfp(entry: FeedEntry): RailRfp {
  const content = entry.content as FeedGrantContent;
  const { usd, word } = rfpAmount(content);
  const notes = RFP_NOTES[content.id];
  const organization = content.grant.organization;
  const shown = SHOWN_RFPS.find(({ postId }) => postId === content.id);
  const pool = content.grant.fundingPool?.contributors;
  return {
    key: `rfp-${content.id}`,
    id: content.id,
    title: content.grant.shortTitle || content.title,
    cover: content.previewImage,
    href:
      shown?.href ??
      buildWorkUrl({ id: content.id, slug: content.slug, contentType: 'funding_request' }),
    usd,
    word,
    // Not ResearchHub's own calls: it would read as funding our own work.
    organization:
      organization && !organization.startsWith('ResearchHub') ? organization : undefined,
    description: notes?.description,
    facts: notes?.facts ?? [],
    prize: isAwardMechanism(content.grant.fundingMechanism),
    funders: pool?.total ?? 0,
    faces: (pool?.top ?? []).map(({ fullName, profileImage, authorProfileId }) => ({
      src: profileImage,
      alt: fullName,
      authorId: authorProfileId,
    })),
    example: shown?.id,
  };
}
