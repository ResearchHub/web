'use client';

import { BountyFeedItem } from '@/components/Bounty/BountyFeedItem';
import { FeedContent } from '@/components/Feed/FeedContent';
import { ListHeading, SortButtons } from '@/components/Home/ListControls';
import { CARD_GRID_WIDE, CardGridSkeleton } from '@/components/Home/OpenFundingCard';
import { useBounties } from '@/hooks/useBounties';
import { BOUNTIES_ID } from './PeerReviewHero';

/** useBounties' sorts, as the API orders them. */
const SORT_OPTIONS: readonly { key: string; label: string }[] = [
  { key: '-created_date', label: 'Newest' },
  { key: 'expiration_date', label: 'Expiring soon' },
  { key: '-total_amount', label: 'Reward' },
];

/**
 * The open bounties: a list heading with its sorts, kept in the address, then
 * the bounties as cards, three across on a wide screen, as /fund lists
 * proposals. The hero's button scrolls here.
 */
export function ReviewsPageContent() {
  const { entries, isLoading, hasMore, loadMore, sort, handleSortChange } = useBounties();

  return (
    <section
      id={BOUNTIES_ID}
      aria-labelledby="peer-review-bounties"
      // Clear of the phone's top bar, which the page scrolls under.
      className="scroll-mt-[calc(var(--top-bar-height)+1rem)] tablet:!scroll-mt-4"
    >
      <ListHeading
        id="peer-review-bounties"
        title="Open peer-review bounties"
        sorts={
          <SortButtons
            label="Sort bounties"
            options={SORT_OPTIONS}
            value={sort}
            onChange={handleSortChange}
          />
        }
      />
      <FeedContent
        entries={entries}
        isLoading={isLoading}
        hasMore={hasMore}
        loadMore={loadMore}
        ordering={sort}
        wideContent
        grid={{
          className: CARD_GRID_WIDE,
          skeleton: <CardGridSkeleton count={6} className={CARD_GRID_WIDE} />,
        }}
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
    </section>
  );
}
