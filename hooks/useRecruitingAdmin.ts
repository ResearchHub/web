'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RecruitingAdminService } from '@/services/recruitingAdmin.service';
import type {
  RecruitingAdminAccount,
  RecruitingGrantResult,
  RecruitingPassInvite,
} from '@/types/recruitingAdmin';

/**
 * Scientist Finder accounts matching `query` (one page at a time) and the
 * unclaimed invites, with granting, revoking and withdrawing that keep both
 * lists current.
 */
export function useRecruitingAdmin(query: string) {
  // The page belongs to the query it was chosen for, so a new query reads as
  // page 1 in the same render and only one request goes out.
  const [paging, setPaging] = useState({ query, page: 1 });
  const page = paging.query === query ? paging.page : 1;
  const setPage = (next: number) => setPaging({ query, page: next });
  const latestRequest = useRef(0);
  const [accounts, setAccounts] = useState<RecruitingAdminAccount[]>([]);
  const [count, setCount] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [invites, setInvites] = useState<RecruitingPassInvite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Only the newest request may change the list, its error or loading state.
  const loadAccounts = useCallback(async () => {
    const request = ++latestRequest.current;
    const isLatest = () => request === latestRequest.current;
    setIsLoading(true);
    setError(null);
    try {
      const result = await RecruitingAdminService.getAccounts(query, page);
      if (!isLatest()) return;
      setAccounts(result.results);
      setCount(result.count);
      setPageSize(result.pageSize);
    } catch (err) {
      if (isLatest()) setError(err as Error);
    } finally {
      if (isLatest()) setIsLoading(false);
    }
  }, [query, page]);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    void RecruitingAdminService.getInvites()
      .then(setInvites)
      .catch(() => setInvites([]));
  }, []);

  const replaceAccount = (account: RecruitingAdminAccount) =>
    setAccounts((rows) => rows.map((row) => (row.id === account.id ? account : row)));

  const grant = async (
    target: { userId: number } | { email: string },
    days: number
  ): Promise<RecruitingGrantResult> => {
    const result = await RecruitingAdminService.grant(target, days);
    if (result.granted === 'invite') {
      setInvites((rows) => [result.invite, ...rows]);
    } else if (accounts.some((row) => row.id === result.account.id)) {
      replaceAccount(result.account);
    } else {
      await loadAccounts();
    }
    return result;
  };

  const revoke = async (userId: number) => {
    replaceAccount(await RecruitingAdminService.revoke(userId));
  };

  const withdrawInvite = async (inviteId: number) => {
    await RecruitingAdminService.withdrawInvite(inviteId);
    setInvites((rows) => rows.filter((row) => row.id !== inviteId));
  };

  const pageCount = Math.max(1, Math.ceil(count / pageSize));

  return {
    accounts,
    count,
    page,
    pageCount,
    setPage,
    invites,
    isLoading,
    error,
    grant,
    revoke,
    withdrawInvite,
  };
}
