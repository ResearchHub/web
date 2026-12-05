'use client';

import { useCallback, useEffect, useState } from 'react';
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
  const [page, setPage] = useState(1);
  const [accounts, setAccounts] = useState<RecruitingAdminAccount[]>([]);
  const [count, setCount] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [invites, setInvites] = useState<RecruitingPassInvite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => setPage(1), [query]);

  const loadAccounts = useCallback(async () => {
    const result = await RecruitingAdminService.getAccounts(query, page);
    setAccounts(result.results);
    setCount(result.count);
    setPageSize(result.pageSize);
  }, [query, page]);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    void loadAccounts()
      .catch(setError)
      .finally(() => setIsLoading(false));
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
