'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { Search, Users } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/form/Input';
import { ConfirmationModal } from '@/components/ui/form/ConfirmationModal';
import { Textarea } from '@/components/ui/form/Textarea';
import { useProspectWatchlist } from '@/hooks/useProspectWatchlist';
import type { ProspectWatchlistAccount } from '@/types/prospect';
import { formatTimestamp } from '@/utils/date';
import {
  authorKindLabel,
  formatFollowers,
  isXUrl,
  watchlistOriginLabel,
  xProfileUrl,
} from './prospectLabels';

/** The most handles one request adds. */
const MAX_HANDLES = 500;

/** The handles in a pasted list: split on commas, semicolons and white space. */
const pastedHandles = (text: string): string[] =>
  text
    .split(/[\s,;]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);

/** What X said of the handle, when there is something to say. */
function XStatusNote({
  account,
  isChecking,
}: Readonly<{ account: ProspectWatchlistAccount; isChecking: boolean }>) {
  if (account.xStatus === 'not_found') {
    return (
      <Badge variant="error" className="mt-1">
        Not found on X: mistyped, renamed or suspended. Not read.
      </Badge>
    );
  }
  if (account.xStatus === 'unchecked') {
    return (
      <div className="mt-1 text-xs text-gray-400">
        {isChecking ? 'Looking it up on X…' : 'Not looked up on X yet'}
      </div>
    );
  }
  return null;
}

/** The accounts whose every post the job reads: paste handles to add them, or remove one. */
export function ProspectWatchlistTab() {
  const { accounts, checking, isLoading, error, reload, add, remove } = useProspectWatchlist();
  const [pasted, setPasted] = useState('');
  const [note, setNote] = useState('');
  const [pastedError, setPastedError] = useState<string | undefined>();
  const [isAdding, setIsAdding] = useState(false);
  const [filter, setFilter] = useState('');
  const [toRemove, setToRemove] = useState<ProspectWatchlistAccount | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const shown = useMemo(() => {
    const needle = filter.trim().toLowerCase().replace(/^@/, '');
    if (!needle) return accounts;
    return accounts.filter((account) =>
      [account.handle, account.name, account.bio, account.why].some((value) =>
        value.toLowerCase().includes(needle)
      )
    );
  }, [accounts, filter]);

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const handles = pastedHandles(pasted);
    if (handles.length === 0) return;
    if (handles.length > MAX_HANDLES) {
      setPastedError(`Add up to ${MAX_HANDLES} handles at a time.`);
      return;
    }
    setPastedError(undefined);
    setIsAdding(true);
    try {
      const { added, alreadyListed, invalid } = await add(handles, note.trim() || undefined);
      const skipped =
        alreadyListed.length > 0 ? ` ${alreadyListed.length} already on the watchlist.` : '';
      if (added.length > 0) {
        const accounts = added.length === 1 ? `@${added[0].handle}` : `${added.length} accounts`;
        toast.success(`Added ${accounts}.${skipped}`);
      } else if (alreadyListed.length > 0) {
        toast('Every handle is already on the watchlist.');
      }
      // What could not be added stays in the box to be corrected.
      setPasted(invalid.join(', '));
      if (invalid.length > 0) {
        const what = invalid.length === 1 ? 'This is not an X handle' : 'These are not X handles';
        setPastedError(`${what}: 1 to 15 letters, digits or underscores.`);
      } else {
        setNote('');
      }
    } catch {
      toast.error('Could not add the accounts. Try again.');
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
        <h2 className="text-base font-semibold text-gray-900">Add accounts</h2>
        <p className="mt-1 text-sm text-gray-600">
          Every post by an account on the watchlist is read. Paste one X handle or a list of them:
          each is looked up on X, which fills in who it is and flags handles X does not know.
          Authors of leads found by search are added on their own.
        </p>
        <form onSubmit={handleAdd} className="mt-3 flex flex-col gap-2">
          <Textarea
            value={pasted}
            onChange={(event) => {
              setPasted(event.target.value);
              setPastedError(undefined);
            }}
            placeholder="example_handle, another_handle"
            aria-label="X handles"
            helperText="Separate handles with commas, spaces or new lines. The @ is optional."
            error={pastedError}
            rows={3}
          />
          <div className="flex flex-col gap-2 tablet:!flex-row tablet:!items-start">
            <Input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Why watch them (optional)"
              aria-label="Note"
              wrapperClassName="tablet:!w-96"
            />
            <Button type="submit" disabled={isAdding || pastedHandles(pasted).length === 0}>
              {isAdding ? 'Adding…' : 'Add'}
            </Button>
          </div>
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
            placeholder="Filter by handle, name, bio or note"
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
                      <XStatusNote account={account} isChecking={checking.has(account.id)} />
                      {account.bio && (
                        <p className="mt-1 line-clamp-2 max-w-md whitespace-pre-line text-xs text-gray-600">
                          {account.bio}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-900">
                      {/* Unknown until the account is looked up on X. */}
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
