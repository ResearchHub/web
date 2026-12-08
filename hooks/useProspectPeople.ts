'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ProspectService } from '@/services/prospect.service';
import type { ProspectLeadFilters, ProspectLeadStatus, ProspectPerson } from '@/types/prospect';

const personKey = (person: ProspectPerson) => person.username.toLowerCase();

/** The person as they are once every lead of theirs has the status. */
const withStatus = (person: ProspectPerson, status: ProspectLeadStatus): ProspectPerson => ({
  ...person,
  contactedAt: status === 'contacted' ? new Date().toISOString() : null,
  leads: person.leads.map((lead) => ({ ...lead, status })),
});

/**
 * One page of the people with prospect leads matching `filters`, with status
 * changes, which apply to all of a person's leads, shown at once: a person
 * who no longer matches the status filter leaves the list, and comes back if
 * the change fails. One change at a time per person: `savingKeys` holds the
 * lowercased handles with a change being saved.
 */
export function useProspectPeople(filters: ProspectLeadFilters) {
  const { status, signal, source, query, sort, page } = filters;
  const latestRequest = useRef(0);
  // Goes up when the filters or the page change: the list is then another list.
  const listVersion = useRef(0);
  // The status each person is being changed to, until its request ends.
  const saving = useRef(new Map<string, ProspectLeadStatus>());
  // A change was saved, so the page is to be fetched again once none is pending.
  const needsRefresh = useRef(false);
  const [savingKeys, setSavingKeys] = useState<ReadonlySet<string>>(new Set());
  const [people, setPeople] = useState<ProspectPerson[]>([]);
  const [count, setCount] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Only the newest request may change the list, its error or loading state.
  // A quiet load refreshes the page in place, without the loading state.
  const load = useCallback(
    async (quiet: boolean) => {
      const request = ++latestRequest.current;
      const isLatest = () => request === latestRequest.current;
      if (!quiet) {
        setIsLoading(true);
        setError(null);
      }
      try {
        const result = await ProspectService.getPeople({
          status,
          signal,
          source,
          query,
          sort,
          page,
        });
        if (!isLatest()) return;
        // The server may not have saved a change still on its way: keep it.
        const rows = result.results.flatMap((person) => {
          const next = saving.current.get(personKey(person));
          if (next === undefined) return [person];
          return status !== undefined && next !== status ? [] : [withStatus(person, next)];
        });
        setPeople(rows);
        setCount(result.count - (result.results.length - rows.length));
        setPageSize(result.pageSize);
      } catch (err) {
        if (isLatest() && !quiet) setError(err as Error);
      } finally {
        if (isLatest()) setIsLoading(false);
      }
    },
    [status, signal, source, query, sort, page]
  );

  const reload = useCallback(() => load(false), [load]);

  useEffect(() => {
    listVersion.current += 1;
    needsRefresh.current = false;
    void load(false);
  }, [load]);

  /** Undo a change that failed: the person returns to their place, as they were. */
  const putBack = (person: ProspectPerson, index: number, left: boolean) => {
    const key = personKey(person);
    if (!left) {
      setPeople((rows) => rows.map((row) => (personKey(row) === key ? person : row)));
      return;
    }
    setPeople((rows) => {
      if (rows.some((row) => personKey(row) === key)) return rows;
      const restored = [...rows];
      restored.splice(Math.min(Math.max(index, 0), restored.length), 0, person);
      return restored;
    });
    setCount((value) => value + 1);
  };

  /** Throws when the change fails, after putting the person back as they were. */
  const setPersonStatus = async (person: ProspectPerson, next: ProspectLeadStatus) => {
    const key = personKey(person);
    // A second change before the first is saved could be answered out of order.
    if (saving.current.has(key)) return;
    const version = listVersion.current;
    const sameList = () => version === listVersion.current;
    const leaves = status !== undefined && next !== status;
    const index = people.findIndex((row) => personKey(row) === key);

    saving.current.set(key, next);
    setSavingKeys(new Set(saving.current.keys()));
    if (leaves) {
      setPeople((rows) => rows.filter((row) => personKey(row) !== key));
      setCount((value) => Math.max(0, value - 1));
    } else {
      setPeople((rows) =>
        rows.map((row) => (personKey(row) === key ? withStatus(row, next) : row))
      );
    }

    try {
      await ProspectService.updatePersonStatus(person.username, next);
      if (sameList()) needsRefresh.current = true;
    } catch (err) {
      if (sameList()) putBack(person, index, leaves);
      throw err;
    } finally {
      saving.current.delete(key);
      setSavingKeys(new Set(saving.current.keys()));
      // Once every change is saved, fetch the page again: the people after
      // the ones that left move up, so no page skips anyone.
      if (saving.current.size === 0 && needsRefresh.current && sameList()) {
        needsRefresh.current = false;
        void load(true);
      }
    }
  };

  const pageCount = Math.max(1, Math.ceil(count / pageSize));

  return { people, count, pageCount, isLoading, error, reload, setPersonStatus, savingKeys };
}
