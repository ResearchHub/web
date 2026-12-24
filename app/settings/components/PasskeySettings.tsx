'use client';

import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/modals/ConfirmModal';
import { usePasskeys, usePasskeySupport } from '@/hooks/usePasskeys';
import type { Passkey } from '@/types/passkey';
import { formatDate, formatTimeAgo } from '@/utils/date';
import { isPasskeyAlreadyOnDevice, isPasskeyCancelled } from '@/utils/webauthn';

interface PasskeyListProps {
  passkeys: Passkey[];
  isLoading: boolean;
  error: string | null;
  isSupported: boolean;
  onRemove: (passkey: Passkey) => void;
}

function PasskeyList({
  passkeys,
  isLoading,
  error,
  isSupported,
  onRemove,
}: Readonly<PasskeyListProps>) {
  if (isLoading) {
    return <div className="h-4 w-40 animate-pulse rounded bg-gray-200" />;
  }

  if (error) {
    return <div className="text-sm text-red-600">{error}</div>;
  }

  if (!passkeys.length) {
    return (
      <p className="text-sm text-gray-400">
        {isSupported ? 'No passkeys yet.' : 'This browser does not support passkeys.'}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-gray-200">
      {passkeys.map((passkey) => (
        <li key={passkey.id} className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0 text-sm">
            <p className="truncate font-medium text-gray-900">{passkey.name}</p>
            <p className="text-gray-400">
              Added on {formatDate(passkey.createdAt)} |{' '}
              {passkey.lastUsedAt ? `Last used ${formatTimeAgo(passkey.lastUsedAt)}` : 'Never used'}
            </p>
          </div>
          <Button variant="outlined" onClick={() => onRemove(passkey)}>
            Remove
          </Button>
        </li>
      ))}
    </ul>
  );
}

export function PasskeySettings() {
  const isSupported = usePasskeySupport();
  const { passkeys, isLoading, error, add, remove } = usePasskeys();
  const [isAdding, setIsAdding] = useState(false);
  const [passkeyToRemove, setPasskeyToRemove] = useState<Passkey | null>(null);

  const handleAdd = async () => {
    setIsAdding(true);
    try {
      await add();
      toast.success('Passkey added');
    } catch (err) {
      if (isPasskeyAlreadyOnDevice(err)) {
        toast.error('This device already has a passkey for your account.');
      } else if (!isPasskeyCancelled(err)) {
        toast.error('Failed to add passkey. Please try again.');
      }
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemove = async (passkey: Passkey) => {
    try {
      await remove(passkey.id);
    } catch {
      toast.error('Failed to remove passkey. Please try again.');
    }
  };

  return (
    <div>
      <div className="mb-2 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-gray-900">Passkeys</h3>
          <p className="text-sm text-gray-500">
            Sign in with your fingerprint, face or screen lock instead of a password.
          </p>
        </div>
        {isSupported && (
          <Button onClick={handleAdd} disabled={isLoading || isAdding}>
            {isAdding ? 'Adding...' : 'Add passkey'}
          </Button>
        )}
      </div>

      <PasskeyList
        passkeys={passkeys}
        isLoading={isLoading}
        error={error}
        isSupported={isSupported}
        onRemove={setPasskeyToRemove}
      />

      <ConfirmModal
        isOpen={!!passkeyToRemove}
        onClose={() => setPasskeyToRemove(null)}
        onConfirm={() => passkeyToRemove && handleRemove(passkeyToRemove)}
        title="Remove passkey"
        message="You will no longer be able to sign in with this passkey. Also delete it from your device or password manager, so that it is no longer offered."
        confirmText="Remove"
      />
    </div>
  );
}
