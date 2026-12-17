'use client';

import { type ReactNode, useEffect, useState } from 'react';
import { arrayMove } from '@dnd-kit/helpers';
import { DragDropProvider } from '@dnd-kit/react';
import { isSortable, useSortable } from '@dnd-kit/react/sortable';
import type { DragEndEvent } from '@dnd-kit/dom';
import { Check, GripVertical, Plus, X } from 'lucide-react';
import { ListHeading, ShowMoreButton, SortButtons } from '@/components/Home/ListControls';
import { OpenFundingGrid, RFP_SORTS, type RfpSort } from '@/components/Home/OpenFundingGrid';
import { ProposalGrid } from '@/components/Home/proposals/ProposalGrid';
import { PROPOSAL_SORTS, type ProposalSort } from '@/components/Home/proposals/useOpenProposals';
import { useFeedPages } from '@/components/Home/useFeedPages';
import { useOpenFunding } from '@/components/Home/useOpenFunding';
import { Button } from '@/components/ui/Button';
import { Loader } from '@/components/ui/Loader';
import { Tabs } from '@/components/ui/Tabs';
import { AMOUNT, cardUsd, MONEY_GREEN, rfpAmount } from '@/components/Home/OpenFundingCard';
import {
  draftItemFromEntry,
  type FeaturedDraftItem,
  useFeaturedDraft,
  useFeaturedEntries,
} from '@/hooks/useFeaturedItems';
import type { FeaturedItemType } from '@/types/featuredItem';
import type { FeedEntry, FeedGrantContent, FeedPostContent } from '@/types/feed';
import { cn } from '@/utils/styles';

const TABS: readonly { readonly id: FeaturedItemType; readonly label: string }[] = [
  { id: 'RFP', label: 'RFPs' },
  { id: 'PROPOSAL', label: 'Proposals' },
];

function Thumb({ src, className }: { readonly src: string | null; readonly className?: string }) {
  return src ? (
    <img src={src} alt="" className={cn('object-cover', className)} />
  ) : (
    <div aria-hidden className={cn('bg-gray-100', className)} />
  );
}

/** The one amount the item's card shows: "$70K available" for an RFP, "$25K goal" for a proposal. */
function amountOf(entry: FeedEntry | undefined): { usd: number; word: string } | null {
  if (!entry) return null;
  if (entry.contentType === 'GRANT') return rfpAmount(entry.content as FeedGrantContent);
  const goal = (entry.content as FeedPostContent).fundraise?.goalAmount.usd ?? 0;
  return goal > 0 ? { usd: goal, word: 'goal' } : null;
}

function FeaturedRow({
  item,
  entry,
  index,
  count,
  disabled,
  onRemove,
}: {
  readonly item: FeaturedDraftItem;
  readonly entry?: FeedEntry;
  readonly index: number;
  readonly count: number;
  readonly disabled: boolean;
  readonly onRemove: () => void;
}) {
  const { ref, handleRef, isDragging } = useSortable({
    id: item.unifiedDocumentId,
    index,
    disabled,
  });
  const title = item.title;
  const amount = amountOf(entry);

  return (
    <li
      ref={ref}
      className={cn(
        'flex items-center gap-2.5 border-b border-gray-100 bg-white py-2 pl-1 pr-2 last:border-b-0',
        isDragging && 'relative z-10 shadow-lg ring-2 ring-primary-400'
      )}
    >
      <button
        ref={handleRef}
        type="button"
        disabled={disabled}
        aria-label={`Reorder ${title}, position ${index + 1} of ${count}`}
        className="flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-default"
      >
        <GripVertical className="h-4 w-4" aria-hidden />
      </button>
      <Thumb src={item.imageUrl} className="h-10 w-[52px] shrink-0 rounded-md" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-gray-900">{title}</div>
        <div className="flex min-w-0 items-baseline gap-1.5 text-[13px] text-gray-600">
          <span className="truncate">{item.organization}</span>
          {amount && (
            <span className="shrink-0">
              {item.organization && '· '}
              <strong className={cn(AMOUNT, MONEY_GREEN, 'font-semibold')}>
                {cardUsd(amount.usd)}
              </strong>{' '}
              {amount.word}
            </span>
          )}
        </div>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onRemove}
        aria-label={`Remove ${title} from Featured`}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </li>
  );
}

/** A card's Add, in place of Contribute and Apply: Added once the item is featured. */
function AddButton({
  entry,
  featured,
  disabled,
  onAdd,
}: {
  readonly entry: FeedEntry;
  readonly featured: ReadonlySet<number>;
  readonly disabled: boolean;
  readonly onAdd: () => void;
}) {
  const unifiedDocumentId = Number(entry.content.unifiedDocumentId);
  if (!unifiedDocumentId) return null;
  const title = 'title' in entry.content ? String(entry.content.title) : '';
  const added = featured.has(unifiedDocumentId);
  return (
    <Button
      variant={added ? 'outlined' : 'dark'}
      size="sm"
      disabled={added || disabled}
      onClick={onAdd}
      aria-label={added ? `Already featured: ${title}` : `Add to Featured: ${title}`}
      className="h-7 gap-1.5 px-2.5 text-[13px] font-semibold"
    >
      {added ? (
        <Check className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <Plus className="h-3.5 w-3.5" aria-hidden />
      )}
      {added ? 'Added' : 'Add'}
    </Button>
  );
}

/** Open RFPs as on the homepage and /fund, with Add on each card. */
function RfpCandidates({ actions }: { readonly actions: (entry: FeedEntry) => ReactNode }) {
  // Moderators see the Foundation's unfunded placeholders too: they may feature one.
  const openFunding = useOpenFunding({ showAll: true });
  const [sort, setSort] = useState<RfpSort>('newest');
  return (
    <>
      <ListHeading
        id="featured-candidates"
        title="Open RFPs"
        sorts={
          <SortButtons label="Sort RFPs" options={RFP_SORTS} value={sort} onChange={setSort} />
        }
      />
      <OpenFundingGrid openFunding={openFunding} sort={sort} page="fund" actions={actions} />
    </>
  );
}

/** Proposals raising now as on the homepage and /proposals, with Add on each card. */
function ProposalCandidates({ actions }: { readonly actions: (entry: FeedEntry) => ReactNode }) {
  const [sort, setSort] = useState<ProposalSort>('best');
  const open = useFeedPages({
    endpoint: 'funding_feed',
    contentType: 'PREREGISTRATION',
    fundraiseStatus: 'OPEN',
    ordering: sort,
  });
  return (
    <>
      <ListHeading
        id="featured-candidates"
        title="Proposals"
        sorts={
          <SortButtons
            label="Sort proposals"
            options={PROPOSAL_SORTS}
            value={sort}
            onChange={setSort}
          />
        }
      />
      <ProposalGrid proposals={open} page="fund" actions={actions} />
      <ShowMoreButton
        hasMore={open.hasMore}
        isLoadingMore={open.isLoadingMore}
        onClick={open.loadMore}
      />
    </>
  );
}

/**
 * Moderators pick which open RFPs and proposals the homepage opens on, and in
 * what order. Every change saves at once; the page is covered until it has.
 */
export function FeaturedContent() {
  const [type, setType] = useState<FeaturedItemType>('RFP');
  const { items, isLoading, isSaving, isDirty, add, remove, reorder, save, discard } =
    useFeaturedDraft(type);
  // Remounted after every drop, so the rows always follow the list's own order.
  const [listKey, setListKey] = useState(0);
  // While a row is dragged its lift can overflow the box for a moment: no scrollbar flashing in.
  const [isDraggingRow, setIsDraggingRow] = useState(false);
  const { entries, remember } = useFeaturedEntries(type);
  const featuredIds = new Set(items.map((item) => item.unifiedDocumentId));
  const actions = (entry: FeedEntry) => (
    <AddButton
      entry={entry}
      featured={featuredIds}
      disabled={isSaving || isLoading}
      onAdd={() => {
        const item = draftItemFromEntry(entry);
        if (!item) return;
        remember(entry);
        add(item);
      }}
    />
  );

  // Leaving with changes not saved asks first.
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const changeTab = (next: FeaturedItemType) => {
    if (next === type) return;
    if (isDirty && !window.confirm('Leave without saving? Your changes to this list will be lost.'))
      return;
    setType(next);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setIsDraggingRow(false);
    const { source } = event.operation;
    if (!event.canceled && isSortable(source) && source.initialIndex !== source.index) {
      reorder(arrayMove([...items], source.initialIndex, source.index));
    }
    setListKey((key) => key + 1);
  };

  return (
    <div className="p-4 tablet:!p-8">
      <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Featured</h1>
      <p className="mb-4 mt-1.5 text-sm text-gray-600">
        The homepage opens on these, in this order. Nothing else shows under Featured. Changes reach
        the homepage when you save.
      </p>

      <Tabs
        tabs={TABS.map((tab) => ({
          id: tab.id,
          label: tab.label,
          count: tab.id === type && !isLoading ? items.length : undefined,
        }))}
        activeTab={type}
        onTabChange={(id) => changeTab(id as FeaturedItemType)}
        className="mb-6"
      />

      <div className="relative grid grid-cols-1 items-start gap-8 content-lg:!grid-cols-[360px_minmax(0,1fr)]">
        <section
          aria-labelledby="featured-list"
          className={cn(
            'w-full min-w-0 max-w-2xl overflow-hidden rounded-[13px] border border-gray-200 content-lg:!sticky content-lg:!top-4 content-lg:!max-h-[calc(100vh-2rem)] content-lg:!max-w-none content-lg:!overflow-y-auto content-lg:!overflow-x-hidden',
            isDraggingRow && '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
          )}
        >
          <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-2.5">
            <h2 id="featured-list" className="text-base font-semibold text-gray-900">
              Featured
            </h2>
            <span className="text-[13px] text-gray-600">{isLoading ? '' : items.length}</span>
            <span className="ml-auto flex items-center gap-1.5">
              {isDirty && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={discard}
                  disabled={isSaving}
                  className="h-8 px-2.5 text-[13px]"
                >
                  Discard
                </Button>
              )}
              <Button
                variant="dark"
                size="sm"
                onClick={() => void save()}
                disabled={!isDirty || isSaving}
                className="h-8 px-3 text-[13px] font-semibold"
              >
                Save
              </Button>
            </span>
          </div>
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader size="md" />
            </div>
          ) : items.length === 0 ? (
            <p className="px-4 py-6 text-sm text-gray-600">
              Nothing featured yet. Add from the list.
            </p>
          ) : (
            <DragDropProvider onDragStart={() => setIsDraggingRow(true)} onDragEnd={handleDragEnd}>
              <ol key={listKey} className="m-0 list-none p-0">
                {items.map((item, index) => (
                  <FeaturedRow
                    key={item.unifiedDocumentId}
                    item={item}
                    entry={entries.get(item.unifiedDocumentId)}
                    index={index}
                    count={items.length}
                    disabled={isSaving}
                    onRemove={() => remove(item.unifiedDocumentId)}
                  />
                ))}
              </ol>
            </DragDropProvider>
          )}
        </section>

        <section aria-labelledby="featured-candidates" className="min-w-0">
          {type === 'RFP' ? (
            <RfpCandidates actions={actions} />
          ) : (
            <ProposalCandidates actions={actions} />
          )}
        </section>

        {isSaving && (
          <div
            role="status"
            className="absolute -inset-2 z-20 flex flex-col items-center gap-3 rounded-[13px] bg-white/80 pt-44"
          >
            <Loader size="lg" />
            <span className="text-sm font-semibold text-gray-900">Saving</span>
          </div>
        )}
      </div>
    </div>
  );
}
