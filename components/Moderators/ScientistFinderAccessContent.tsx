'use client';

import { useState, type FormEvent } from 'react';
import { MailPlus, Search, Users } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/form/Input';
import { ConfirmationModal } from '@/components/ui/form/ConfirmationModal';
import { PRODUCT_SHORT_NAME } from '@/components/Recruiting/productName';
import { useRecruitingAdmin } from '@/hooks/useRecruitingAdmin';
import { extractApiErrorMessage } from '@/services/lib/serviceUtils';
import type { RecruitingAccessKind, RecruitingAdminAccount } from '@/types/recruitingAdmin';
import { formatTimestamp } from '@/utils/date';
import { cn } from '@/utils/styles';

const DEFAULT_DAYS = 14;

const ACCESS_LABEL: Record<RecruitingAccessKind, string> = {
  staff: 'Staff',
  subscription: 'Subscribed',
  pass: 'Pass',
  free: 'Free',
};

const ACCESS_CLASS: Record<RecruitingAccessKind, string> = {
  staff: 'bg-gray-100 text-gray-700',
  subscription: 'bg-green-100 text-green-800',
  pass: 'bg-primary-100 text-primary-800',
  free: 'bg-yellow-50 text-yellow-800',
};

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '—';

function DaysInput({ value, onChange }: { value: number; onChange: (days: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <Input
        type="number"
        min={1}
        max={365}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label="Days"
        wrapperClassName="!w-24"
      />
      <span className="text-sm text-gray-600">days</span>
    </div>
  );
}

/**
 * Who uses Scientist Finder, and hand-granted passes: grant one to an account
 * or to an email nobody has signed up with yet, revoke one, or withdraw an
 * unclaimed invite.
 */
export function ScientistFinderAccessContent() {
  const [query, setQuery] = useState('');
  const {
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
  } = useRecruitingAdmin(query);

  const [email, setEmail] = useState('');
  const [emailDays, setEmailDays] = useState(DEFAULT_DAYS);
  const [isGranting, setIsGranting] = useState(false);
  const [toGrant, setToGrant] = useState<RecruitingAdminAccount | null>(null);
  const [grantDays, setGrantDays] = useState(DEFAULT_DAYS);
  const [toRevoke, setToRevoke] = useState<RecruitingAdminAccount | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  const validDays = (days: number) => Number.isInteger(days) && days >= 1 && days <= 365;

  const handleGrantByEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const target = email.trim();
    if (!target || !validDays(emailDays)) return;
    setIsGranting(true);
    try {
      const result = await grant({ email: target }, emailDays);
      toast.success(
        result.granted === 'invite'
          ? `No account yet. ${target} gets ${emailDays} days when they sign up.`
          : `Granted ${emailDays} days to ${result.account.email}.`
      );
      setEmail('');
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Could not grant the pass.'));
    } finally {
      setIsGranting(false);
    }
  };

  const handleGrantAccount = async () => {
    if (!toGrant || !validDays(grantDays)) return;
    setIsWorking(true);
    try {
      await grant({ userId: toGrant.id }, grantDays);
      toast.success(`Granted ${grantDays} days to ${toGrant.email}.`);
      setToGrant(null);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Could not grant the pass.'));
    } finally {
      setIsWorking(false);
    }
  };

  const handleRevoke = async () => {
    if (!toRevoke) return;
    setIsWorking(true);
    try {
      await revoke(toRevoke.id);
      toast.success(`Revoked the pass of ${toRevoke.email}.`);
      setToRevoke(null);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Could not revoke the pass.'));
    } finally {
      setIsWorking(false);
    }
  };

  const handleWithdraw = async (inviteId: number) => {
    try {
      await withdrawInvite(inviteId);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Could not withdraw the invite.'));
    }
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setQuery(String(new FormData(event.currentTarget).get('query') ?? '').trim());
  };

  return (
    <div className="flex h-full flex-col p-4 pb-20 tablet:!pb-4">
      <h1 className="text-2xl font-semibold text-gray-900">{PRODUCT_SHORT_NAME}</h1>
      <p className="mt-1 text-sm text-gray-600">
        Who has used {PRODUCT_SHORT_NAME}, and passes granted by hand. A pass gives the paid plan
        for the days you choose and ends on its own.
      </p>

      <section className="mt-6 rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-base font-semibold text-gray-900">Grant a pass by email</h2>
        <p className="mt-1 text-sm text-gray-600">
          If nobody has signed up with this email yet, the pass starts when they sign up and confirm
          it.
        </p>
        <form
          onSubmit={handleGrantByEmail}
          className="mt-3 flex flex-col gap-2 tablet:!flex-row tablet:!items-center"
        >
          <Input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@company.com"
            aria-label="Email"
            icon={<MailPlus className="h-4 w-4" />}
            wrapperClassName="tablet:!w-80"
          />
          <DaysInput value={emailDays} onChange={setEmailDays} />
          <Button type="submit" disabled={isGranting || !validDays(emailDays)}>
            {isGranting ? 'Granting…' : 'Grant'}
          </Button>
        </form>

        {invites.length > 0 && (
          <div className="mt-4 border-t border-gray-100 pt-3">
            <h3 className="text-sm font-medium text-gray-900">
              Waiting for sign-up ({invites.length})
            </h3>
            <ul className="mt-2 divide-y divide-gray-100">
              {invites.map((invite) => (
                <li key={invite.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0 text-sm">
                    <span className="font-medium text-gray-900">{invite.email}</span>{' '}
                    <span className="text-gray-500">
                      · {invite.days} days · left {formatTimestamp(invite.createdDate)}
                      {invite.createdBy ? ` by ${invite.createdBy}` : ''}
                    </span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => handleWithdraw(invite.id)}>
                    Withdraw
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="mt-6">
        <div className="flex flex-col gap-2 tablet:!flex-row tablet:!items-center tablet:!justify-between">
          <h2 className="text-base font-semibold text-gray-900">
            Accounts {!isLoading && <span className="font-normal text-gray-500">({count})</span>}
          </h2>
          <form onSubmit={handleSearch}>
            <Input
              name="query"
              icon={<Search className="h-4 w-4" />}
              placeholder="Find by name or email, then press Enter"
              aria-label="Find an account"
              wrapperClassName="tablet:!w-80"
            />
          </form>
        </div>

        {error && <p className="py-12 text-center text-red-500">{error.message}</p>}
        {isLoading && <div className="mt-3 h-40 animate-pulse rounded-lg bg-gray-100" />}
        {!isLoading && !error && accounts.length === 0 && (
          <div className="flex flex-col items-center py-12">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
              <Users className="h-8 w-8 text-gray-400" />
            </div>
            <p className="text-gray-600">
              {query ? `No account matches “${query}”.` : 'Nobody has used it yet.'}
            </p>
          </div>
        )}

        {!isLoading && !error && accounts.length > 0 && (
          <div className="mt-3 overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Account</th>
                  <th className="px-4 py-2 font-medium">Joined</th>
                  <th className="px-4 py-2 font-medium">First used</th>
                  <th className="px-4 py-2 font-medium">Last active</th>
                  <th className="px-4 py-2 text-right font-medium">Searches</th>
                  <th className="px-4 py-2 font-medium">Plan</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {accounts.map((account) => (
                  <tr key={account.id} className="align-top">
                    <td className="px-4 py-3">
                      {account.authorId ? (
                        <a
                          href={`/author/${account.authorId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-gray-900 hover:text-primary-600"
                        >
                          {account.name || `User ${account.id}`}
                        </a>
                      ) : (
                        <span className="font-medium text-gray-900">
                          {account.name || `User ${account.id}`}
                        </span>
                      )}
                      <div className="text-xs text-gray-500">{account.email}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {formatDate(account.dateJoined)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {formatDate(account.firstSeenAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {account.lastActiveAt ? formatTimestamp(account.lastActiveAt) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-900">
                      {account.searches}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-xs font-medium',
                          ACCESS_CLASS[account.access]
                        )}
                      >
                        {ACCESS_LABEL[account.access]}
                      </span>
                      {account.passExpiresAt && (
                        <div className="mt-1 whitespace-nowrap text-xs text-gray-500">
                          until {formatDate(account.passExpiresAt)}
                        </div>
                      )}
                      {account.hasHandGrant && account.lastGrantedBy && (
                        <div className="text-xs text-gray-500">by {account.lastGrantedBy}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outlined"
                          size="sm"
                          onClick={() => {
                            setGrantDays(DEFAULT_DAYS);
                            setToGrant(account);
                          }}
                        >
                          {account.hasHandGrant ? 'Extend' : 'Grant'}
                        </Button>
                        {account.hasHandGrant && (
                          <Button variant="ghost" size="sm" onClick={() => setToRevoke(account)}>
                            Revoke
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pageCount > 1 && (
          <div className="mt-3 flex items-center justify-end gap-2 text-sm text-gray-600">
            <Button
              variant="outlined"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span>
              Page {page} of {pageCount}
            </span>
            <Button
              variant="outlined"
              size="sm"
              disabled={page >= pageCount}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </section>

      <ConfirmationModal
        isOpen={toGrant !== null}
        onClose={() => setToGrant(null)}
        title={toGrant?.hasHandGrant ? 'Extend pass' : 'Grant pass'}
        description={
          toGrant &&
          (toGrant.passExpiresAt
            ? `${toGrant.email} has access until ${formatDate(toGrant.passExpiresAt)}. The new days start then.`
            : `${toGrant.email} gets the paid plan starting now.`)
        }
        confirmLabel="Grant"
        confirmDisabled={!validDays(grantDays)}
        isConfirming={isWorking}
        onConfirm={handleGrantAccount}
      >
        <div className="mb-5">
          <DaysInput value={grantDays} onChange={setGrantDays} />
        </div>
      </ConfirmationModal>

      <ConfirmationModal
        isOpen={toRevoke !== null}
        onClose={() => setToRevoke(null)}
        title="Revoke pass"
        description={
          toRevoke &&
          `${toRevoke.email} loses the passes granted by hand now. A subscription they pay for is not affected; that is cancelled in Stripe.`
        }
        confirmLabel="Revoke"
        confirmVariant="destructive"
        isConfirming={isWorking}
        onConfirm={handleRevoke}
      />
    </div>
  );
}
