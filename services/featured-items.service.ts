import { ApiClient } from './client';
import {
  transformFeaturedItem,
  type FeaturedItem,
  type FeaturedItemType,
  type RawFeaturedItem,
} from '@/types/featuredItem';

export class FeaturedItemsService {
  private static readonly BASE_PATH = '/api/featured_items';

  static async list(type: FeaturedItemType): Promise<FeaturedItem[]> {
    const response = await ApiClient.get<RawFeaturedItem[]>(`${this.BASE_PATH}/?type=${type}`);
    return response.map(transformFeaturedItem);
  }

  static async replace(
    type: FeaturedItemType,
    unifiedDocumentIds: readonly number[]
  ): Promise<FeaturedItem[]> {
    const response = await ApiClient.put<RawFeaturedItem[]>(`${this.BASE_PATH}/replace/`, {
      type,
      unified_document_ids: unifiedDocumentIds,
    });
    return response.map(transformFeaturedItem);
  }
}
