'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { AtSign, Search, Users } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/form/Input';
import { ConfirmationModal } from '@/components/ui/form/ConfirmationModal';
import { useProspectWatchlist } from '@/hooks/useProspectWatchlist';
import { ApiError } from '@/services/types/api';
import type { ProspectWatchlistAccount } from '@/types/prospect';
import { formatTimestamp } from '@/utils/date';
import {
  authorKindLabel,
  formatFollowers,
  isXUrl,
  watchlistOriginLabel,
  xProfileUrl,
} from './prospectLabels';

const HANDLE_PATTERN = /^[A-Za-z0-9_]{1,15}$/;

/** The accounts whose every post the job reads: add one by handle, or remove one. */
export function ProspectWatchlistTab() {
  const { accounts, isLoading, error, reload, add, remove } = useProspectWatchlist();
  const [handle, setHandle] = useState('');
  const [note, setNote] = useState('');
  const [handleError, setHandleError] = useState<string | undefined>();
  const [isAdding, setIsAdding] = useState(false);
  const [filter, setFilter] = useState('');
  const [toRemove, setToRemove] = useState<ProspectWatchlistAccount | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const shown = useMemo(() => {
    const needle = filter.trim().toLowerCase().replace(/^@/, '');
    if (!needle) return accounts;
    return accounts.filter((account) =>
      [account.handle, account.name, account.why].some((value) =>
        value.toLowerCase().includes(needle)
      )
    );
  }, [accounts, filter]);

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = handle.trim().replace(/^@/, '');
    if (!HANDLE_PATTERN.test(cleaned)) {
      setHandleError('An X handle is 1 to 15 letters, digits or underscores.');
      return;
    }
    setHandleError(undefined);
    setIsAdding(true);
    try {
      const account = await add(cleaned, note.trim() || undefined);
      toast.success(`Added @${account.handle} to the watchlist.`);
      setHandle('');
      setNote('');
    } catch (err) {
      const status = err instanceof ApiError ? err.status : undefined;
      toast.error(
        status === 409
          ? `@${cleaned} is already on the watchlist.`
          : status === 400
            ? `@${cleaned} is not a valid X handle.`
            : 'Could not add the account. Try again.'
      );
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemove = async () => {
    if (!toRemove) return;
    setIsRemoving(true);
    try {
      await remove(toRemove.id);
      setToRemove(null);
    } catch {
      toast.error('Could not remove the account. Try again.');
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div>
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-base font-semibold text-gray-900">Add an account</h2>
        <p className="mt-1 text-sm text-gray-600">
          Every post by an account on the watchlist is read. Authors of leads found by search are
          added on their own.
        </p>
        <form
          onSubmit={handleAdd}
          className="mt-3 flex flex-col gap-2 tablet:!flex-row tablet:!items-start"
        >
          <Input
            value={handle}
            onChange={(event) => {
              setHandle(event.target.value);
              setHandleError(undefined);
            }}
            placeholder="example_handle"
            aria-label="X handle"
            icon={<AtSign className="h-4 w-4 text-gray-400" />}
            error={handleError}
            wrapperClassName="tablet:!w-64"
          />
          <Input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Why watch them (optional)"
            aria-label="Note"
            wrapperClassName="tablet:!w-96"
          />
          <Button type="submit" disabled={isAdding || !handle.trim()}>
            {isAdding ? 'Adding…' : 'Add'}
          </Button>
        </form>
      </section>

      <section className="mt-6">
        <div className="flex flex-col gap-2 tablet:!flex-row tablet:!items-center tablet:!justify-between">
          <h2 className="text-base font-semibold text-gray-900">
            Accounts{' '}
            {!isLoading && !error && (
              <span className="font-normal text-gray-500">({accounts.length})</span>
            )}
          </h2>
          <Input
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            icon={<Search className="h-4 w-4 text-gray-400" />}
            placeholder="Filter by handle, name or note"
            aria-label="Filter accounts"
            wrapperClassName="tablet:!w-80"
          />
        </div>

        {error && !isLoading && (
          <div className="flex flex-col items-center gap-3 py-12">
            <p className="text-gray-600">Could not load the watchlist.</p>
            <Button variant="outlined" size="sm" onClick={() => void reload()}>
              Try again
            </Button>
          </div>
        )}
        {isLoading && <div className="mt-3 h-40 animate-pulse rounded-lg bg-gray-100" />}
        {!isLoading && !error && shown.length === 0 && (
          <div className="flex flex-col items-center py-12">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
              <Users className="h-8 w-8 text-gray-400" />
            </div>
            <p className="text-gray-600">
              {accounts.length > 0 ? 'No account matches this filter.' : 'The watchlist is empty.'}
            </p>
          </div>
        )}

        {!isLoading && !error && shown.length > 0 && (
          <div className="mt-3 overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Account</th>
                  <th className="px-4 py-2 text-right font-medium">Followers</th>
                  <th className="px-4 py-2 font-medium">How it got here</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {shown.map((account) => (
                  <tr key={account.id} className="align-top">
                    <td className="px-4 py-3">
                      <a
                        href={xProfileUrl(account.handle)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-gray-900 hover:text-primary-600"
                      >
                        @{account.handle}
                      </a>
                      <div className="text-xs text-gray-500">
                        {[account.name, authorKindLabel(account.kind)].filter(Boolean).join(' · ')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-900">
                      {/* Unknown until a run has read one of the account's posts. */}
                      {account.followers > 0 ? formatFollowers(account.followers) : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      <div>
                        {watchlistOriginLabel(account)} · {formatTimestamp(account.addedAt)}
                      </div>
                      {account.why && (
                        <p className="mt-1 whitespace-pre-line text-xs text-gray-500">
                          {account.why}
                        </p>
                      )}
                      {isXUrl(account.postUrl) && (
                        <a
                          href={account.postUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-block text-xs font-medium text-primary-600 hover:underline"
                        >
                          Open post
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <Button variant="ghost" size="sm" onClick={() => setToRemove(account)}>
                          Remove
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmationModal
        isOpen={toRemove !== null}
        onClose={() => setToRemove(null)}
        title="Remove from the watchlist"
        description={
          toRemove &&
          `Stop reading every post by @${toRemove.handle}? Their posts can still be found by search.`
        }
        confirmLabel="Remove"
        confirmVariant="destructive"
        isConfirming={isRemoving}
        onConfirm={handleRemove}
      />
    </div>
  );
}
