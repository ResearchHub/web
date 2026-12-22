'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { PasskeyService } from '@/services/passkey.service';
import type { Passkey } from '@/types/passkey';
import {
  createPasskeyCredential,
  getDefaultPasskeyName,
  getPasskeyCredential,
  isPasskeySupported,
} from '@/utils/webauthn';

const noSubscription = () => () => {};
const unsupportedOnServer = () => false;

/**
 * Whether this browser can create and use passkeys. Always `false` during SSR.
 */
export function usePasskeySupport(): boolean {
  return useSyncExternalStore(noSubscription, isPasskeySupported, unsupportedOnServer);
}

/**
 * Loads the user's passkeys, and adds, renames and removes them.
 */
export function usePasskeys() {
  const [passkeys, setPasskeys] = useState<Passkey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    PasskeyService.list()
      .then((result) => {
        if (!cancelled) setPasskeys(result);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load passkeys');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const add = useCallback(async () => {
    const options = await PasskeyService.getRegistrationOptions();
    const credential = await createPasskeyCredential(options);
    const passkey = await PasskeyService.completeRegistration(credential, getDefaultPasskeyName());
    setPasskeys((current) => [passkey, ...current]);
  }, []);

  /** Shows the new name at once, and restores the old name if the request fails. */
  const rename = useCallback(async (passkey: Passkey, name: string) => {
    const setName = (value: string) =>
      setPasskeys((current) =>
        current.map((item) => (item.id === passkey.id ? { ...item, name: value } : item))
      );

    setName(name);
    try {
      await PasskeyService.rename(passkey.id, name);
    } catch (error) {
      setName(passkey.name);
      throw error;
    }
  }, []);

  const remove = useCallback(async (id: number) => {
    await PasskeyService.remove(id);
    setPasskeys((current) => current.filter((passkey) => passkey.id !== id));
  }, []);

  return { passkeys, isLoading, error, add, rename, remove };
}

/**
 * Signs in with a passkey that the browser offers, without asking for an email.
 */
export function usePasskeyLogin() {
  /**
   * Returns the auth token. Throws a `NotAllowedError` `DOMException` if the user
   * cancels the browser prompt.
   */
  const authenticate = useCallback(async (): Promise<string> => {
    const { session_id: sessionId, ...options } = await PasskeyService.getLoginOptions();
    const credential = await getPasskeyCredential(options);
    return PasskeyService.completeLogin(sessionId, credential);
  }, []);

  return { authenticate };
}
