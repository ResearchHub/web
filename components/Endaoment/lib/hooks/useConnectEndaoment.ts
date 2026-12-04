import { useState, useCallback } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { connectEndaomentAccount } from '@/services/endaoment.service';
import toast from 'react-hot-toast';

/**
 * This hook provides a function to initiate the connection process to Endaoment.
 * It returns a function that can be called to start the connection flow by obtaining
 * an authorization URL and redirecting the user to it.
 *
 * `returnParams` are added to the page Endaoment sends the user back to, so it can
 * pick up where they left off (the fund panel keeps the amount this way).
 */
export function useConnectEndaoment(returnParams?: Record<string, string>) {
  const [isConnecting, setIsConnecting] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const connect = useCallback(async () => {
    const url = new URL(pathname, globalThis.location.origin);
    const query = searchParams.toString();
    if (query) {
      url.search = query;
    }
    for (const [key, value] of Object.entries(returnParams ?? {})) {
      url.searchParams.set(key, value);
    }

    setIsConnecting(true);
    try {
      const authUrl = await connectEndaomentAccount(url.toString());
      globalThis.location.href = authUrl;
    } catch {
      toast.error('Unable to connect to Endaoment.');
      setIsConnecting(false);
    }
  }, [pathname, searchParams, returnParams]);

  return { connect, isConnecting };
}
