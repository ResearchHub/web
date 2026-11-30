'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { RecruitingPerson } from '@/types/recruiting';

/**
 * The people ticked on the list, across its pages. Someone who leaves the
 * list leaves the selection, for good: they are not ticked if they return.
 */
export function usePeopleSelection(chatId: number, people: readonly RecruitingPerson[]) {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => setIds(new Set()), [chatId]);
  useEffect(() => {
    setIds((prev) => {
      const listed = people.filter((person) => prev.has(person.openalexId));
      return listed.length === prev.size
        ? prev
        : new Set(listed.map((person) => person.openalexId));
    });
  }, [people]);

  const setChecked = useCallback(
    (some: readonly RecruitingPerson[], checked: boolean) =>
      setIds((prev) => {
        const next = new Set(prev);
        for (const { openalexId } of some) {
          if (checked) next.add(openalexId);
          else next.delete(openalexId);
        }
        return next;
      }),
    []
  );
  const clear = useCallback(() => setIds(new Set()), []);

  const selected = useMemo(
    () => people.filter((person) => ids.has(person.openalexId)),
    [people, ids]
  );
  return { ids, selected, setChecked, clear };
}
