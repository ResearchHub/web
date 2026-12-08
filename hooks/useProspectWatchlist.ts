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

  /** Throws `ApiError` 400 for an invalid handle and 409 when it is already listed. */
  const add = async (handle: string, note?: string) => {
    const account = await ProspectService.addToWatchlist(handle, note);
    setAccounts((rows) => [...rows.filter((row) => row.id !== account.id), account].sort(byHandle));
    return account;
  };

  const remove = async (accountId: number) => {
    await ProspectService.removeFromWatchlist(accountId);
    setAccounts((rows) => rows.filter((row) => row.id !== accountId));
  };

  return { accounts, isLoading, error, reload, add, remove };
}
