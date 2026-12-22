'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FeedContent } from '@/components/Feed/FeedContent';
import { ListHeading, SortButtons } from '@/components/Home/ListControls';
import { CARD_GRID_WIDE, CardGridSkeleton } from '@/components/Home/OpenFundingCard';
import { JournalV2FeedEntryItem } from '@/components/Journal/JournalV2FeedEntryItem';
import { PioneersCard, type PioneersSummary } from '@/components/Journal/PioneersCard';
import { useFeed } from '@/hooks/useFeed';

type JournalSortOption = 'newest' | 'peer_review_score';

const JOURNAL_SORT_OPTIONS: readonly { key: JournalSortOption; label: string }[] = [
  { key: 'newest', label: 'Newest' },
  { key: 'peer_review_score', label: 'Review score' },
];

function getJournalSort(value: string | null): JournalSortOption {
  return value === 'peer_review_score' ? value : 'newest';
}

/**
 * The journal's registered reports: a list heading with its sorts, kept in the
 * address, then the reports as cards, more loading as the page scrolls, and
 * The Pioneers as the last card.
 */
export function JournalPageContent({ pioneers }: { readonly pioneers: PioneersSummary }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const journalSort = getJournalSort(searchParams.get('sort'));

  const changeJournalSort = (sort: JournalSortOption) => {
    const params = new URLSearchParams(searchParams.toString());
    if (sort === 'newest') {
      params.delete('sort');
    } else {
      params.set('sort', sort);
    }

    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const { entries, isLoading, hasMore, loadMore } = useFeed('journal', {
    endpoint: 'journal_v2_feed',
    ordering: journalSort,
  });

  return (
    <section aria-labelledby="journal-reports">
      <ListHeading
        id="journal-reports"
        title="Registered reports"
        sorts={
          <SortButtons
            label="Sort registered reports"
            options={JOURNAL_SORT_OPTIONS}
            value={journalSort}
            onChange={changeJournalSort}
          />
        }
      />
      <FeedContent
        entries={entries}
        isLoading={isLoading}
        hasMore={hasMore}
        loadMore={loadMore}
        ordering={journalSort}
        wideContent
        grid={{
          className: CARD_GRID_WIDE,
          skeleton: <CardGridSkeleton count={6} className={CARD_GRID_WIDE} />,
          end: <PioneersCard {...pioneers} />,
        }}
        noEntriesElement={
          <p className="rounded-[14px] border border-dashed border-gray-200 px-4 py-10 text-center text-sm text-gray-500">
            No registered reports yet.
          </p>
        }
        renderEntry={({
          entry,
          index,
          ordering,
          registerVisibleItem,
          unregisterVisibleItem,
          getVisibleItems,
        }) => (
          <JournalV2FeedEntryItem
            entry={entry}
            index={index}
            feedOrdering={ordering}
            registerVisibleItem={registerVisibleItem}
            unregisterVisibleItem={unregisterVisibleItem}
            getVisibleItems={getVisibleItems}
          />
        )}
      />
    </section>
  );
}
