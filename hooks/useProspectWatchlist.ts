'use client';

import { useCallback, useEffect, useState } from 'react';
import { ProspectService } from '@/services/prospect.service';
import type { ProspectWatchlistAccount } from '@/types/prospect';

const byHandle = (a: ProspectWatchlistAccount, b: ProspectWatchlistAccount) =>
  a.handle.localeCompare(b.handle, undefined, { sensitivity: 'base' });

/** The accounts whose X posts the prospect job reads, with adding and removing. */
export function useProspectWatchlist() {
  const [accounts, setAccounts] = useState<ProspectWatchlistAccount[]>([]);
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

  /** Adds the handles it can; the result says which were left out and why. */
  const add = async (handles: string[], note?: string) => {
    const result = await ProspectService.addToWatchlist(handles, note);
    const addedIds = new Set(result.added.map((account) => account.id));
    setAccounts((rows) =>
      [...rows.filter((row) => !addedIds.has(row.id)), ...result.added].sort(byHandle)
    );
    return result;
  };

  const remove = async (accountId: number) => {
    await ProspectService.removeFromWatchlist(accountId);
    setAccounts((rows) => rows.filter((row) => row.id !== accountId));
  };

  return { accounts, isLoading, error, reload, add, remove };
}
