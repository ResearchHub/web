import { createTransformer, type BaseTransformed } from './transformer';

/** Which homepage list a featured item belongs to. */
export type FeaturedItemType = 'RFP' | 'PROPOSAL';

export interface RawFeaturedItem {
  id: number;
  type: FeaturedItemType;
  position: number;
  unified_document_id: number;
  post_id: number | null;
  slug: string | null;
  title: string | null;
  image_url: string | null;
  organization: string | null;
}

/** An RFP or proposal moderators put in the homepage Featured order. */
export interface FeaturedItem extends BaseTransformed<RawFeaturedItem> {
  readonly id: number;
  readonly type: FeaturedItemType;
  readonly position: number;
  readonly unifiedDocumentId: number;
  readonly postId: number | null;
  readonly slug: string | null;
  readonly title: string | null;
  readonly imageUrl: string | null;
  /** The RFP's organization, or the proposal author's name. */
  readonly organization: string | null;
}

export const transformFeaturedItem = createTransformer<RawFeaturedItem, Omit<FeaturedItem, 'raw'>>(
  (raw) => ({
    id: raw.id,
    type: raw.type,
    position: raw.position,
    unifiedDocumentId: raw.unified_document_id,
    postId: raw.post_id,
    slug: raw.slug,
    title: raw.title,
    imageUrl: raw.image_url,
    organization: raw.organization,
  })
);
