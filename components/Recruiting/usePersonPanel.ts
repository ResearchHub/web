'use client';

import { useCallback, useEffect, useState, type RefObject } from 'react';
import type { RecruitingPerson } from '@/types/recruiting';

/** Which person's panel is open, and the way to the people before and after them. */
export function usePersonPanel(
  chatId: number,
  ordered: readonly RecruitingPerson[],
  /** The list has been fetched, so someone not on it has left it. */
  listLoaded: boolean,
  listRef: RefObject<HTMLElement | null>,
  showIndex: (index: number) => void
) {
  const [openId, setOpenId] = useState<string | null>(null);
  // Bumped by each opening, which moves focus into the panel; stepping from
  // one person to the next leaves it on the arrow.
  const [openings, setOpenings] = useState(0);
  const index = ordered.findIndex((person) => person.openalexId === openId);
  const person = index < 0 ? null : ordered[index];

  // The person left the list (removed here, or by the agent): close their panel.
  const gone = openId != null && listLoaded && person == null;
  useEffect(() => {
    if (gone) setOpenId(null);
  }, [gone]);
  // Another search: nothing of this one's stays open.
  useEffect(() => setOpenId(null), [chatId]);

  /** Closes it and hands focus back to the person's card. */
  const close = useCallback(() => {
    setOpenId(null);
    const rows = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>('[data-row-open]') ?? []
    );
    rows.find((row) => row.dataset.rowOpen === openId)?.focus();
  }, [openId, listRef]);

  const stepTo = (next: number) => {
    setOpenId(ordered[next].openalexId);
    showIndex(next);
  };

  return {
    openId,
    openings,
    person,
    position: `${index + 1} of ${ordered.length}`,
    onPrevious: index > 0 ? () => stepTo(index - 1) : null,
    onNext: index < ordered.length - 1 ? () => stepTo(index + 1) : null,
    open: (opened: RecruitingPerson) => {
      setOpenId(opened.openalexId);
      setOpenings((count) => count + 1);
    },
    close,
  };
}
