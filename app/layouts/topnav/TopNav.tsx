'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HandCoins, Search } from 'lucide-react';
import { WORKSPACE_PATH } from '@/components/AIMode/workspaceUrl';
import { SearchModal } from '@/components/Search/SearchModal';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/icons';
import { Logo } from '@/components/ui/Logo';
import { useAuthModalContext } from '@/contexts/AuthModalContext';
import { useTopBarSlot } from '@/contexts/TopBarSlotContext';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/utils/styles';
import { PublishMenu } from '../PublishMenu';
import { TopBarSearchButton } from '../topbar/TopBarSearchButton';
import { TopNavAccountMenu } from './TopNavAccountMenu';
import { TopNavBack, detailPageAt } from './TopNavBack';
import { TopNavFundTabs } from './TopNavFundTabs';
import { TopNavSiteMenu } from './TopNavSiteMenu';

/** The flask alone, where the bar keeps its room for other things. */
const FLASK = <Icon name="flaskFrame" size={30} color="#3971ff" />;

/**
 * The app's top bar, on every page. Everyone gets the ☰ menu and the logo on
 * the left, then search, and on the right Log in and Sign up or, signed in,
 * My funding, Publish and the avatar's menu. On a phone search is an icon,
 * Publish is in the ☰ menu only and My funding in the avatar's.
 *
 * `home` leaves the hairline off, since the homepage's colored band starts
 * right under the bar, and search off for visitors, whom that page leads to
 * its prompt and Sign up. A detail page (an RFP, a proposal, a paper...) gets
 * a back arrow and its kind beside the logo (TopNavBack). The workspace keeps
 * the bar to the document it has open, its own controls and the account (see
 * TopBarSlotContext). On the feed's pages, its tabs follow under the bar once
 * they scroll away.
 */
export function TopNav({ variant = 'page' }: { readonly variant?: 'page' | 'home' }) {
  const { user, isLoading } = useUser();
  const { showAuthModal } = useAuthModalContext();
  const pathname = usePathname();
  const slot = useTopBarSlot();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const openSearch = () => setIsSearchOpen(true);
  const logIn = () => showAuthModal();

  // Known from the address, so search and the rest never show in the
  // workspace, not even for a moment while it loads.
  const inWorkspace = pathname === WORKSPACE_PATH;
  const searchable = !inWorkspace && (user != null || variant === 'page');
  // '' is the loading placeholder, until the workspace names what it has open.
  const openTitle = slot?.title ?? (inWorkspace ? '' : null);
  const detailPage = inWorkspace ? null : detailPageAt(pathname);

  useEffect(() => {
    if (!searchable) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        setIsSearchOpen(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [searchable]);

  return (
    <>
      <div
        className={cn(
          'bg-white/95 backdrop-blur',
          variant === 'page' && 'border-b border-gray-200'
        )}
      >
        <div className="flex h-[var(--top-bar-height)] items-center gap-1.5 px-4 tablet:!gap-2 tablet:!px-8">
          {/* There while the user loads too, so the logo never moves over. */}
          <TopNavSiteMenu
            signedIn={Boolean(user)}
            onLogIn={!isLoading && !user ? logIn : undefined}
          />
          {/* The full logo fits beside the bar's buttons from 360px up, signed in or
              out, and beside a detail page's back arrow from lg up; otherwise, or
              beside what the workspace has open, the flask alone. */}
          <Link href="/" aria-label="ResearchHub home" className="flex shrink-0 items-center">
            {inWorkspace ? (
              FLASK
            ) : detailPage ? (
              <>
                <span className="lg:!hidden">{FLASK}</span>
                <span className="hidden lg:!block">
                  <Logo size={32} loading="eager" />
                </span>
              </>
            ) : (
              <>
                <span className="min-[360px]:!hidden">{FLASK}</span>
                <span className="hidden min-[360px]:!block">
                  <Logo size={32} loading="eager" />
                </span>
              </>
            )}
          </Link>

          {slot?.leftSlot ? (
            <div className="ml-1 flex min-w-0 flex-1 items-center">{slot.leftSlot}</div>
          ) : openTitle != null ? (
            <OpenTitle title={openTitle} />
          ) : (
            <>
              {detailPage && <TopNavBack page={detailPage} />}
              {searchable ? (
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
                </>
              ) : (
                <span aria-hidden className="flex-1" />
              )}
            </>
          )}

          {slot?.trailing && <div className="flex shrink-0 items-center">{slot.trailing}</div>}

          {user && !inWorkspace && (
            <>
              <Link
                href="/my-funding"
                className="hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 tablet:!inline-flex"
              >
                <HandCoins className="h-4 w-4" aria-hidden="true" />
                My funding
              </Link>
              <div className="hidden tablet:!block">
                <PublishMenu />
              </div>
            </>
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
        {variant === 'page' && <TopNavFundTabs />}
      </div>

      {searchable && <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />}
    </>
  );
}

/** What the page has open, after a hairline beside the logo; '' while it loads. */
function OpenTitle({ title }: { readonly title: string }) {
  return (
    <div className="flex min-w-0 flex-1 items-center">
      <span aria-hidden className="mx-2 h-5 w-px shrink-0 bg-gray-200" />
      {title === '' ? (
        <span
          aria-busy="true"
          aria-label="Loading"
          className="block h-5 w-32 animate-pulse rounded bg-gray-100 tablet:!w-56"
        />
      ) : (
        <span
          className="min-w-0 truncate text-[17px] font-semibold tracking-[-0.2px] text-gray-900"
          title={title}
        >
          {title}
        </span>
      )}
    </div>
  );
}
