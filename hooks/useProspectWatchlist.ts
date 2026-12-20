'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ProspectService } from '@/services/prospect.service';
import type { ProspectWatchlistAccount } from '@/types/prospect';

/** How often, and how many times, to ask whether X has been asked about new accounts. */
const LOOKUP_POLL_MS = 3000;
const LOOKUP_POLL_TRIES = 10;

const byHandle = (a: ProspectWatchlistAccount, b: ProspectWatchlistAccount) =>
  a.handle.localeCompare(b.handle, undefined, { sensitivity: 'base' });

/**
 * The accounts whose X posts the prospect job reads, with adding and removing.
 * Accounts just added are looked up on X in the background; the list is
 * fetched again every few seconds until they have been, for half a minute.
 */
export function useProspectWatchlist() {
  const [accounts, setAccounts] = useState<ProspectWatchlistAccount[]>([]);
  // Accounts added here and not yet looked up on X.
  const [checking, setChecking] = useState<ReadonlySet<number>>(new Set());
  const pollTries = useRef(0);
  // Bumped when an add or removal finishes, so a poll sent before it is ignored.
  const changes = useRef(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setAccounts(await ProspectService.getWatchlist());
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (checking.size === 0) return;
    const timeout = window.setTimeout(async () => {
      pollTries.current += 1;
      const sentAt = changes.current;
      try {
        const rows = await ProspectService.getWatchlist();
        if (changes.current !== sentAt) {
          // The list changed while this was in flight: ask again.
          setChecking((ids) => new Set(ids));
          return;
        }
        setAccounts(rows);
        const unchecked = new Set(
          rows.filter((row) => row.xStatus === 'unchecked').map((row) => row.id)
        );
        setChecking((ids) =>
          pollTries.current >= LOOKUP_POLL_TRIES
            ? new Set()
            : new Set([...ids].filter((id) => unchecked.has(id)))
        );
      } catch {
        // The next add or reload shows where things stand.
        setChecking(new Set());
      }
    }, LOOKUP_POLL_MS);
    return () => window.clearTimeout(timeout);
  }, [checking]);

  /** Adds the handles it can; the result says which were left out and why. */
  const add = async (handles: string[], note?: string) => {
    const result = await ProspectService.addToWatchlist(handles, note);
    changes.current += 1;
    const addedIds = new Set(result.added.map((account) => account.id));
    setAccounts((rows) =>
      [...rows.filter((row) => !addedIds.has(row.id)), ...result.added].sort(byHandle)
    );
    const unchecked = result.added.filter((account) => account.xStatus === 'unchecked');
    if (unchecked.length > 0) {
      pollTries.current = 0;
      setChecking((ids) => new Set([...ids, ...unchecked.map((account) => account.id)]));
    }
    return result;
  };

  const remove = async (accountId: number) => {
    await ProspectService.removeFromWatchlist(accountId);
    changes.current += 1;
    setAccounts((rows) => rows.filter((row) => row.id !== accountId));
  };

  return { accounts, checking, isLoading, error, reload, add, remove };
}
