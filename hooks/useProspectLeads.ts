'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ProspectService } from '@/services/prospect.service';
import type { ProspectLead, ProspectLeadFilters, ProspectLeadStatus } from '@/types/prospect';

/**
 * One page of prospect leads matching `filters`, with status changes applied
 * optimistically: a lead that no longer matches the status filter leaves the
 * list at once, and comes back if the change fails. One change at a time per
 * lead: `savingIds` holds the leads with a change being saved.
 */
export function useProspectLeads(filters: ProspectLeadFilters) {
  const { status, signal, source, query, sort, page } = filters;
  const latestRequest = useRef(0);
  // Goes up when the filters or the page change: the list is then another list.
  const listVersion = useRef(0);
  // The status each lead is being changed to, until its request ends.
  const saving = useRef(new Map<number, ProspectLeadStatus>());
  // A lead left the page, so the page is short and the next one has shifted.
  const needsRefill = useRef(false);
  const [savingIds, setSavingIds] = useState<ReadonlySet<number>>(new Set());
  const [leads, setLeads] = useState<ProspectLead[]>([]);
  const [count, setCount] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Only the newest request may change the list, its error or loading state.
  // A quiet load refills the page in place, without the loading state.
  const load = useCallback(
    async (quiet: boolean) => {
      const request = ++latestRequest.current;
      const isLatest = () => request === latestRequest.current;
      if (!quiet) {
        setIsLoading(true);
        setError(null);
      }
      try {
        const result = await ProspectService.getLeads({
          status,
          signal,
          source,
          query,
          sort,
          page,
        });
        if (!isLatest()) return;
        // The server may not have saved a change still on its way: keep it.
        const rows = result.results.flatMap((row) => {
          const next = saving.current.get(row.id);
          if (next === undefined) return [row];
          return status !== undefined && next !== status ? [] : [{ ...row, status: next }];
        });
        setLeads(rows);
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
    needsRefill.current = false;
    void load(false);
  }, [load]);

  /** Undo a change that failed: the lead returns to its place, as it was. */
  const putBack = (lead: ProspectLead, index: number, left: boolean) => {
    if (!left) {
      setLeads((rows) => rows.map((row) => (row.id === lead.id ? lead : row)));
      return;
    }
    setLeads((rows) => {
      if (rows.some((row) => row.id === lead.id)) return rows;
      const restored = [...rows];
      restored.splice(Math.min(Math.max(index, 0), restored.length), 0, lead);
      return restored;
    });
    setCount((value) => value + 1);
  };

  /** Throws when the change fails, after putting the lead back as it was. */
  const setLeadStatus = async (lead: ProspectLead, next: ProspectLeadStatus) => {
    // A second change before the first is saved could be answered out of order.
    if (saving.current.has(lead.id)) return;
    const version = listVersion.current;
    const sameList = () => version === listVersion.current;
    const leaves = status !== undefined && next !== status;
    const index = leads.findIndex((row) => row.id === lead.id);

    saving.current.set(lead.id, next);
    setSavingIds(new Set(saving.current.keys()));
    if (leaves) {
      setLeads((rows) => rows.filter((row) => row.id !== lead.id));
      setCount((value) => Math.max(0, value - 1));
    } else {
      setLeads((rows) => rows.map((row) => (row.id === lead.id ? { ...row, status: next } : row)));
    }

    try {
      const saved = await ProspectService.updateLeadStatus(lead.id, next);
      if (!sameList()) return;
      if (leaves) {
        needsRefill.current = true;
      } else {
        setLeads((rows) => rows.map((row) => (row.id === saved.id ? saved : row)));
      }
    } catch (err) {
      if (sameList()) putBack(lead, index, leaves);
      throw err;
    } finally {
      saving.current.delete(lead.id);
      setSavingIds(new Set(saving.current.keys()));
      // Once every change is saved, fetch the page again: the leads after
      // the ones that left move up, so no page skips a lead.
      if (saving.current.size === 0 && needsRefill.current && sameList()) {
        needsRefill.current = false;
        void load(true);
      }
    }
  };

  const pageCount = Math.max(1, Math.ceil(count / pageSize));

  return { leads, count, pageCount, isLoading, error, reload, setLeadStatus, savingIds };
}
