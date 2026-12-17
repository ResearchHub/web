'use client';

import Link from 'next/link';
import { TopNavSiteMenu } from '@/app/layouts/topnav/TopNavSiteMenu';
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
 * The site's ☰ menu and logo, then the agents, (for a funder) a call with
 * us, Log in and Sign up. It stays at the top while the page scrolls.
 */
export function Header({ className }: { readonly className?: string }) {
  const { side } = useVisitor();
  const { showAuthModal } = useAuthModalContext();
  const logIn = () => showAuthModal();

  return (
    <header className={cn('flex h-16 items-center bg-white', className)}>
      {/* Down a little, so the ☰ lines up with the logo's word rather than its flask. */}
      <span className="flex translate-y-1">
        <TopNavSiteMenu signedIn={false} onLogIn={logIn} />
      </span>
      <Link href="/" aria-label="ResearchHub home" className={cn('ml-3 rounded-sm', FOCUS)}>
        <Logo size={28} loading="eager" />
      </Link>
      <nav className="ml-auto flex items-center gap-7">
        <Link href={HEADER.agents.href} className={LINK}>
          {HEADER.agents.label}
        </Link>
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
