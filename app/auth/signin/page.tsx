'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import AuthContent from '@/components/Auth/AuthContent';
import { AuthTakeover } from '@/components/Auth/takeover/AuthTakeover';
import { Suspense, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import toast from 'react-hot-toast';

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const authError = searchParams?.get('error');
  const error =
    authError === 'OAuthCallback'
      ? 'Unable to sign in. Please try again. For X, confirm your email address and allow email access.'
      : authError;
  const callbackUrl = searchParams?.get('callbackUrl') || '/';
  const isFailedXConnect =
    status === 'authenticated' && !!authError && callbackUrl.includes('x_connected=true');

  const getSafeCallbackUrl = () => {
    const url = new URL(callbackUrl, window.location.origin);
    url.searchParams.delete('x_connected');
    return url.origin === window.location.origin ? url.href : '/';
  };

  useEffect(() => {
    if (isFailedXConnect) {
      toast.error('Unable to connect X. It may already be linked to a different account.');
      router.replace(getSafeCallbackUrl());
    }
  }, [isFailedXConnect]);

  if ((authError && status === 'loading') || isFailedXConnect) {
    return null;
  }

  return (
    // The same full-screen sign-in as the sign-in modal; closing it goes home.
    <AuthTakeover onClose={() => router.push('/')}>
      <AuthContent initialError={error} onSuccess={() => router.push(getSafeCallbackUrl())} />
    </AuthTakeover>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInContent />
    </Suspense>
  );
}
