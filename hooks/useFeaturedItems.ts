'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { FeaturedItemsService } from '@/services/featured-items.service';
import { FeedService } from '@/services/feed.service';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import type { FeaturedItem, FeaturedItemType } from '@/types/featuredItem';
import type { FeedEntry, FeedGrantContent, FeedPostContent } from '@/types/feed';

export interface FeaturedDraftItem {
  readonly unifiedDocumentId: number;
  readonly title: string;
  readonly imageUrl: string | null;
  readonly organization: string | null;
}

const fromSaved = (item: FeaturedItem): FeaturedDraftItem => ({
  unifiedDocumentId: item.unifiedDocumentId,
  title: item.title ?? 'Untitled',
  imageUrl: item.imageUrl,
  organization: item.organization,
});

export function draftItemFromEntry(entry: FeedEntry): FeaturedDraftItem | null {
  const content = entry.content as FeedGrantContent | FeedPostContent;
  const unifiedDocumentId = Number(content.unifiedDocumentId);
  if (!unifiedDocumentId) return null;
  const organization =
    'grant' in content && content.grant
      ? content.grant.organization || content.organization || null
      : (content.authors?.[0]?.fullName ?? null);
  return {
    unifiedDocumentId,
    title: content.title,
    imageUrl: content.previewImage ?? null,
    organization,
  };
}

const sameOrder = (a: readonly FeaturedDraftItem[], b: readonly FeaturedDraftItem[]) =>
  a.length === b.length && a.every((item, i) => item.unifiedDocumentId === b[i].unifiedDocumentId);

export function useFeaturedDraft(type: FeaturedItemType) {
  const [saved, setSaved] = useState<readonly FeaturedDraftItem[] | null>(null);
  const [draft, setDraft] = useState<readonly FeaturedDraftItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setSaved(null);
    setDraft([]);
    FeaturedItemsService.list(type).then(
      (items) => {
        if (cancelled) return;
        const rows = items.map(fromSaved);
        setSaved(rows);
        setDraft(rows);
      },
      (error) => {
        if (cancelled) return;
        setSaved([]);
        toast.error(extractApiErrorMessage(error, 'Could not load the Featured list.'));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [type]);

  const add = useCallback((item: FeaturedDraftItem) => {
    setDraft((rows) =>
      rows.some((row) => row.unifiedDocumentId === item.unifiedDocumentId) ? rows : [...rows, item]
    );
  }, []);

  const remove = useCallback((unifiedDocumentId: number) => {
    setDraft((rows) => rows.filter((row) => row.unifiedDocumentId !== unifiedDocumentId));
  }, []);

  const discard = useCallback(() => setDraft(saved ?? []), [saved]);

  const save = useCallback(async () => {
    setIsSaving(true);
    try {
      const items = await FeaturedItemsService.replace(
        type,
        draft.map((row) => row.unifiedDocumentId)
      );
      const rows = items.map(fromSaved);
      setSaved(rows);
      setDraft(rows);
      toast.success('Featured saved. The homepage shows the new order.');
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Could not save Featured.'));
    } finally {
      setIsSaving(false);
    }
  }, [draft, type]);

  const isDirty = useMemo(() => saved != null && !sameOrder(saved, draft), [saved, draft]);

  return {
    items: draft,
    isLoading: saved == null,
    isSaving,
    isDirty,
    add,
    remove,
    reorder: setDraft,
    save,
    discard,
  };
}

export function useFeaturedEntries(type: FeaturedItemType) {
  const [entries, setEntries] = useState<ReadonlyMap<number, FeedEntry>>(new Map());

  useEffect(() => {
    let cancelled = false;
    setEntries(new Map());
    const request =
      type === 'RFP'
        ? FeedService.getFeed({
            endpoint: 'grant_feed',
            contentType: 'GRANT',
            status: 'OPEN',
            ordering: 'featured',
            page: 1,
            pageSize: 50,
          })
        : FeedService.getFeed({
            endpoint: 'funding_feed',
            contentType: 'PREREGISTRATION',
            fundraiseStatus: 'OPEN',
            ordering: 'featured',
            page: 1,
            pageSize: 50,
          });
    request.then(
      (result) => {
        if (cancelled) return;
        setEntries(
          (known) =>
            new Map([
              ...result.entries.map(
                (entry) => [Number(entry.content.unifiedDocumentId), entry] as const
              ),
              ...known,
            ])
        );
      },
      () => undefined
    );
    return () => {
      cancelled = true;
    };
  }, [type]);

  const remember = useCallback((entry: FeedEntry) => {
    setEntries((known) => new Map(known).set(Number(entry.content.unifiedDocumentId), entry));
  }, []);

  return { entries, remember };
}
