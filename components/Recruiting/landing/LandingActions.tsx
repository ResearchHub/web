'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { buttonVariants } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { rememberReturnPath } from '@/utils/authReturn';
import { cn } from '@/utils/styles';
import { PRODUCT_SHORT_NAME } from '../productName';
import { RECRUITING_START_PATH, signInHref } from '../recruitingRoutes';

/**
 * Where the landing page leads. Signed in: straight to the start page, which
 * sends the user on to the tool or to onboarding. Signed out: sign in (or sign
 * up) first, coming back to the start page. Signing in comes back through
 * `callbackUrl`; a new email account comes back after its verification link,
 * so the start page is also remembered for the verify page.
 */
export function useStartLink() {
  const { status } = useSession();
  const signedOut = status === 'unauthenticated';
  return {
    status,
    href: signedOut ? signInHref(RECRUITING_START_PATH) : RECRUITING_START_PATH,
    onClick: () => {
      // While the session is still loading the link goes to the start page,
      // which the proxy sends through sign-in when needed: remember it then too.
      if (status !== 'authenticated') rememberReturnPath(RECRUITING_START_PATH);
    },
  };
}

/**
 * The page's call to action: signed out, sign in (or sign up) to start the
 * trial; signed in, the tool itself.
 */
export function TrialLink({
  outlined = false,
  icon,
  className,
}: {
  readonly outlined?: boolean;
  readonly icon?: ReactNode;
  readonly className?: string;
}) {
  const { status, href, onClick } = useStartLink();
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(buttonVariants({ variant: outlined ? 'outlined' : 'default' }), className)}
    >
      {status === 'authenticated' ? `Open ${PRODUCT_SHORT_NAME}` : 'Start free trial'}
      {icon}
    </Link>
  );
}

/** The header's right end: log in and the trial, or the way into the tool when signed in. */
export function LandingHeaderActions() {
  const { status, href, onClick } = useStartLink();
  if (status === 'loading') return <Skeleton className="h-10 w-32 rounded-[10px]" />;
  return (
    <>
      {status !== 'authenticated' && (
        <Link
          href={href}
          onClick={onClick}
          className="inline-flex h-10 items-center whitespace-nowrap rounded-[10px] px-2 text-sm font-semibold text-gray-900 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 tablet:px-3.5"
        >
          Log in
        </Link>
      )}
      <TrialLink className="h-10 whitespace-nowrap rounded-[10px] bg-primary-600 px-3 font-semibold hover:bg-primary-700 tablet:px-4" />
    </>
  );
}
