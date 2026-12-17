'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { FeaturedItemsService } from '@/services/featured-items.service';
import { FeedService } from '@/services/feed.service';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import type { FeaturedItem, FeaturedItemType } from '@/types/featuredItem';
import type { FeedEntry, FeedGrantContent, FeedPostContent } from '@/types/feed';

/** A row of the list being edited: saved already, or added from a card since. */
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

/** A card's feed entry as a row: the same title, cover and organization the card shows. */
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

/**
 * The Featured list of one type as the moderator edits it. Adding, removing
 * and dragging change only this page; `save` sends the whole list in one
 * request, so the homepage changes once. `discard` puts back what is saved.
 */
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

/**
 * The feed entries of the featured items, by unified document id, so the
 * list can show each one's amount as its card does. One request per tab, from
 * the feed's Featured order; an item added here is recorded from its card.
 */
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
