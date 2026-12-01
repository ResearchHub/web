'use client';

import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { buttonVariants } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { rememberReturnPath } from '@/utils/authReturn';
import { cn } from '@/utils/styles';
import { PRODUCT_SHORT_NAME } from '../productName';
import { RECRUITING_START_PATH, signInHref } from '../recruitingRoutes';

/**
 * Where the landing page's buttons go. Signed in: straight to the start page,
 * which sends the user on to the tool or to onboarding. Signed out: sign in
 * (or sign up) first, coming back to the start page. Signing in comes back
 * through `callbackUrl`; a new email account comes back after its
 * verification link, so the start page is also remembered for the verify page.
 */
function useStartLink() {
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

/** The page's main call to action. */
export function GetStartedButton({ className }: { readonly className?: string }) {
  const { href, onClick } = useStartLink();
  return (
    <Link href={href} onClick={onClick} className={cn(buttonVariants({ size: 'lg' }), className)}>
      Get started
    </Link>
  );
}

/** The header's right end: "Sign in" when signed out, "Open Scientist Finder" when signed in. */
export function LandingHeaderAction() {
  const { status, href, onClick } = useStartLink();
  if (status === 'loading') return <Skeleton className="h-8 w-28" />;
  return (
    <Link
      href={href}
      onClick={onClick}
      className={buttonVariants({
        variant: status === 'authenticated' ? 'default' : 'outlined',
        size: 'sm',
      })}
    >
      {status === 'authenticated' ? `Open ${PRODUCT_SHORT_NAME}` : 'Sign in'}
    </Link>
  );
}
