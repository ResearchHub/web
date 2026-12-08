'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ProspectService } from '@/services/prospect.service';
import type { ProspectLead, ProspectLeadFilters, ProspectLeadStatus } from '@/types/prospect';

/**
 * One page of prospect leads matching `filters`, with status changes applied
 * optimistically: a lead that no longer matches the status filter leaves the
 * list at once, and comes back if the change fails.
 */
export function useProspectLeads(filters: ProspectLeadFilters) {
  const { status, signal, source, query, sort, page } = filters;
  const latestRequest = useRef(0);
  const [leads, setLeads] = useState<ProspectLead[]>([]);
  const [count, setCount] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Only the newest request may change the list, its error or loading state.
  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    const isLatest = () => request === latestRequest.current;
    setIsLoading(true);
    setError(null);
    try {
      const result = await ProspectService.getLeads({ status, signal, source, query, sort, page });
      if (!isLatest()) return;
      setLeads(result.results);
      setCount(result.count);
      setPageSize(result.pageSize);
    } catch (err) {
      if (isLatest()) setError(err as Error);
    } finally {
      if (isLatest()) setIsLoading(false);
    }
  }, [status, signal, source, query, sort, page]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** Throws when the change fails, after putting the lead back as it was. */
  const setLeadStatus = async (lead: ProspectLead, next: ProspectLeadStatus) => {
    const request = latestRequest.current;
    const listUnchanged = () => request === latestRequest.current;
    const leaves = status !== undefined && next !== status;
    const index = leads.findIndex((row) => row.id === lead.id);
    // The clicked lead was the last one shown and more match elsewhere.
    const refill = leaves && leads.length === 1 && count > 1;

    if (leaves) {
      setLeads((rows) => rows.filter((row) => row.id !== lead.id));
      setCount((value) => Math.max(0, value - 1));
    } else {
      setLeads((rows) => rows.map((row) => (row.id === lead.id ? { ...row, status: next } : row)));
    }

    try {
      const saved = await ProspectService.updateLeadStatus(lead.id, next);
      if (!listUnchanged()) return;
      if (refill) {
        void reload();
      } else if (!leaves) {
        setLeads((rows) => rows.map((row) => (row.id === saved.id ? saved : row)));
      }
    } catch (err) {
      if (listUnchanged()) {
        if (leaves) {
          setLeads((rows) => {
            if (rows.some((row) => row.id === lead.id)) return rows;
            const restored = [...rows];
            restored.splice(Math.min(Math.max(index, 0), restored.length), 0, lead);
            return restored;
          });
          setCount((value) => value + 1);
        } else {
          setLeads((rows) => rows.map((row) => (row.id === lead.id ? lead : row)));
        }
      }
      throw err;
    }
  };

  const pageCount = Math.max(1, Math.ceil(count / pageSize));

  return { leads, count, pageCount, isLoading, error, reload, setLeadStatus };
}
