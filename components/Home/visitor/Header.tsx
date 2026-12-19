'use client';

import Link from 'next/link';
import { SiteNav } from '@/app/layouts/topnav/SiteNav';
import { Icon } from '@/components/ui/icons';
import { Logo } from '@/components/ui/Logo';
import { CONCIERGE } from '@/constants/concierge';
import { useAuthModalContext } from '@/contexts/AuthModalContext';
import { cn } from '@/utils/styles';
import { HEADER } from './content';
import { useVisitor } from './side';

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4';

const LINK = cn(
  'hidden whitespace-nowrap rounded-sm text-[15px] font-medium transition-opacity hover:opacity-60 tablet:block',
  FOCUS
);

/**
 * The logo and the Explore menu (SiteNav, square here, which lists Agents),
 * then (for a funder) a call with us, Log in and Sign up. It stays at the top
 * while the page scrolls. Help and the site's places are in Explore, and the
 * places in the footer too.
 */
export function Header({ className }: { readonly className?: string }) {
  const { side } = useVisitor();
  const { showAuthModal } = useAuthModalContext();
  const logIn = () => showAuthModal();

  return (
    <header className={cn('flex h-16 items-center bg-white', className)}>
      <Link href="/" aria-label="ResearchHub home" className={cn('rounded-sm', FOCUS)}>
        {/* Phones get the flask alone. */}
        <Icon name="flaskFrame" size={30} color="#3971ff" className="block tablet:!hidden" />
        <Logo size={28} loading="eager" className="hidden tablet:!block" />
      </Link>
      {/* From tablet up 4px down, to line up with the wordmark (see SiteNav). */}
      <div className="ml-4 flex items-center tablet:!ml-6 tablet:translate-y-1">
        <SiteNav shape="square" />
      </div>
      <nav className="ml-auto flex items-center gap-7">
        {side === 'fund' && (
          <a href={CONCIERGE.bookingUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
            {HEADER.talk}
          </a>
        )}
        <button type="button" onClick={logIn} data-testid="topbar-login-button" className={LINK}>
          Log in
        </button>
        <button
          type="button"
          onClick={logIn}
          className={cn(
            'h-9 whitespace-nowrap border border-navy px-4 text-[15px] font-medium transition-colors hover:bg-navy hover:text-white',
            FOCUS
          )}
        >
          Sign up
        </button>
      </nav>
    </header>
  );
}
