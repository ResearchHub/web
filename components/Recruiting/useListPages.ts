'use client';

import { useEffect, useMemo, useState, type RefObject } from 'react';
import type { RecruitingPerson } from '@/types/recruiting';
import type { PageControls } from './CandidateListToolbar';
import { DEFAULT_SORT, PEOPLE_PER_PAGE, sortPeople, type CandidateSort } from './listOrder';

/** The list's order and pages, which another search starts over. */
export function useListPages(
  chatId: number,
  people: readonly RecruitingPerson[],
  listRef: RefObject<HTMLElement | null>
) {
  const [sort, setSort] = useState<CandidateSort>(DEFAULT_SORT);
  const [wantedPage, setWantedPage] = useState(0);
  useEffect(() => {
    setSort(DEFAULT_SORT);
    setWantedPage(0);
  }, [chatId]);

  const ordered = useMemo(() => sortPeople(people, sort), [people, sort]);
  const pageCount = Math.max(1, Math.ceil(ordered.length / PEOPLE_PER_PAGE));
  // The list may have shortened since the page was turned to.
  const page = Math.min(wantedPage, pageCount - 1);
  const start = page * PEOPLE_PER_PAGE;
  const onPage = ordered.slice(start, start + PEOPLE_PER_PAGE);

  const goToPage = (next: number) => {
    setWantedPage(next);
    listRef.current?.scrollTo({ top: 0 });
  };

  let pages: PageControls | null = null;
  if (pageCount > 1) {
    pages = {
      first: start + 1,
      last: start + onPage.length,
      onPrevious: page > 0 ? () => goToPage(page - 1) : null,
      onNext: page < pageCount - 1 ? () => goToPage(page + 1) : null,
    };
  }

  return {
    sort,
    onSort: (next: CandidateSort) => {
      setSort(next);
      goToPage(0);
    },
    /** Everyone, in the order chosen. */
    ordered,
    onPage,
    /** Null when everyone fits on one page. */
    pages,
    /** Turns to the page holding the person at `index` of `ordered`. */
    showIndex: (index: number) => setWantedPage(Math.floor(index / PEOPLE_PER_PAGE)),
  };
}
