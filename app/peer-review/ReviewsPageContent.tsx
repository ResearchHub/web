'use client';

import { BountyFeedItem } from '@/components/Bounty/BountyFeedItem';
import { FeedContent } from '@/components/Feed/FeedContent';
import { CARD_GRID, CardGridSkeleton } from '@/components/Home/OpenFundingCard';
import { SortMenu } from '@/components/ui/SortMenu';
import { useBounties } from '@/hooks/useBounties';

const SORT_OPTIONS = [
  { label: 'Newest', value: '-created_date' },
  { label: 'Expiring soon', value: 'expiration_date' },
  { label: 'RSC amount', value: '-total_amount' },
];

/** The open bounties, two cards across from tablets up, as the homepage lists proposals. */
export function ReviewsPageContent() {
  const {
    entries,
    isLoading,
    hasMore,
    loadMore,
    sort,
    handleSortChange,
    restoredScrollPosition,
    page,
    lastClickedEntryId,
  } = useBounties();

  return (
    <FeedContent
      entries={entries}
      isLoading={isLoading}
      hasMore={hasMore}
      loadMore={loadMore}
      ordering={sort}
      wideContent
      grid={{ className: CARD_GRID, skeleton: <CardGridSkeleton count={4} /> }}
      filters={
        <div className="mb-2 mt-2 flex items-center justify-end sm:mt-4">
          <SortMenu options={SORT_OPTIONS} value={sort} onChange={handleSortChange} />
        </div>
      }
      restoredScrollPosition={restoredScrollPosition}
      page={page}
      lastClickedEntryId={lastClickedEntryId ?? undefined}
      renderEntry={({
        entry,
        index,
        ordering,
        registerVisibleItem,
        unregisterVisibleItem,
        getVisibleItems,
      }) => (
        <BountyFeedItem
          entry={entry}
          index={index}
          ordering={ordering}
          registerVisibleItem={registerVisibleItem}
          unregisterVisibleItem={unregisterVisibleItem}
          getVisibleItems={getVisibleItems}
        />
      )}
      noEntriesElement={
        <p className="rounded-[14px] border border-dashed border-gray-200 px-4 py-10 text-center text-sm text-gray-500">
          No open peer-review bounties right now.
        </p>
      }
    />
  );
}
