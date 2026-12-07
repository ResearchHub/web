'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { HandCoins, Search } from 'lucide-react';
import { SearchModal } from '@/components/Search/SearchModal';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/icons';
import { Logo } from '@/components/ui/Logo';
import { useAuthModalContext } from '@/contexts/AuthModalContext';
import { useUser } from '@/contexts/UserContext';
import { PublishMenu } from '../PublishMenu';
import { TopBarSearchButton } from '../topbar/TopBarSearchButton';
import { TopNavAccountMenu } from './TopNavAccountMenu';
import { TopNavSiteMenu } from './TopNavSiteMenu';

/**
 * The top bar of a page without the left sidebar, holding what the sidebar
 * did. A visitor gets the ☰ menu, the logo, Log in and Sign up. A signed-in
 * user gets the logo and the search field on the left, and My funding,
 * Publish and the avatar's menu on the right. On a phone search and My
 * funding are icons, and Publish moves into the avatar's menu.
 */
export function TopNav() {
  const { user, isLoading } = useUser();
  const { showAuthModal } = useAuthModalContext();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const openSearch = () => setIsSearchOpen(true);
  const logIn = () => showAuthModal();

  useEffect(() => {
    if (!user) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        setIsSearchOpen(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [user]);

  return (
    <>
      <div className="bg-white/95 backdrop-blur">
        <div className="flex h-[var(--top-bar-height)] items-center gap-1.5 px-4 tablet:!gap-2 tablet:!px-8">
          {!isLoading && !user && <TopNavSiteMenu onLogIn={logIn} />}
          {/* The full logo fits beside the bar's buttons from 360px up, signed in or
              out; narrower, the flask alone. */}
          <Link href="/" aria-label="ResearchHub home" className="flex shrink-0 items-center">
            <span className="min-[360px]:!hidden">
              <Icon name="flaskFrame" size={30} color="#3971ff" />
            </span>
            <span className="hidden min-[360px]:!block">
              <Logo size={32} loading="eager" />
            </span>
          </Link>

          {user ? (
            <>
              <div className="ml-4 mr-auto hidden min-w-0 max-w-[360px] flex-1 tablet:!block wide:!ml-6">
                <TopBarSearchButton onClick={openSearch} className="md:!w-full" />
              </div>
              <button
                type="button"
                onClick={openSearch}
                aria-label="Search"
                className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-100 tablet:!hidden"
              >
                <Search className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
              <Link
                href="/my-funding"
                aria-label="My funding"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-gray-200 bg-white px-2.5 text-sm font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 tablet:!px-3"
              >
                <HandCoins className="h-4 w-4" aria-hidden="true" />
                <span className="hidden tablet:!inline">My funding</span>
              </Link>
              <div className="hidden tablet:!block">
                <PublishMenu variant="topBar" />
              </div>
            </>
          ) : (
            <span aria-hidden className="flex-1" />
          )}

          {isLoading ? (
            <div aria-hidden className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-gray-200" />
          ) : user ? (
            <TopNavAccountMenu user={user} />
          ) : (
            <>
              <Button
                variant="ghost"
                size="md"
                onClick={logIn}
                className="hidden whitespace-nowrap text-gray-700 hover:text-gray-900 tablet:!inline-flex"
                data-testid="topbar-login-button"
              >
                Log in
              </Button>
              <Button
                size="md"
                onClick={logIn}
                className="whitespace-nowrap bg-rhBlue-500 text-white hover:bg-rhBlue-600"
              >
                Sign up
              </Button>
            </>
          )}
        </div>
      </div>

      {user && <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />}
    </>
  );
}
