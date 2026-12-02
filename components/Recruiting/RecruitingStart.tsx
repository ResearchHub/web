'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useRecruitingAccess } from '@/hooks/useRecruitingAccess';
import { clearReturnPath } from '@/utils/authReturn';
import {
  RecruitingAccessFailed,
  RecruitingNotAvailable,
  RecruitingShellSkeleton,
} from './RecruitingStates';
import { RECRUITING_SEARCH_PATH, RECRUITING_START_PATH, signInHref } from './recruitingRoutes';

/**
 * `/recruiting/start`, where "Get started" and every sign-in or sign-up from
 * the landing page lead: asks whether the account may use the tool and sends
 * it on. Shows the tool's skeleton while it decides.
 */
export function RecruitingStart() {
  const router = useRouter();
  const { status: sessionStatus } = useSession();
  const signedIn = sessionStatus === 'authenticated';
  const access = useRecruitingAccess(signedIn);

  // The proxy sends a signed-out visitor to sign in before this renders; this
  // covers a session that ends on the way.
  useEffect(() => {
    if (sessionStatus === 'unauthenticated') router.replace(signInHref(RECRUITING_START_PATH));
  }, [sessionStatus, router]);

  // Arrived: a sign-up return saved on the way here has done its job.
  useEffect(() => {
    if (signedIn) clearReturnPath();
  }, [signedIn]);

  useEffect(() => {
    if (access.status === 'ready') router.replace(RECRUITING_SEARCH_PATH);
  }, [access.status, router]);

  if (access.status === 'unavailable') return <RecruitingNotAvailable />;
  if (access.status === 'error') return <RecruitingAccessFailed onRetry={access.retry} />;
  return <RecruitingShellSkeleton />;
}
