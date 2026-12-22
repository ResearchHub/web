'use client';

import { type ComponentProps, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessageSquareText, Search } from 'lucide-react';
import { DraftSwitcher } from '@/components/AIMode/shell/DraftSwitcher';
import { WORKSPACE_PATH } from '@/components/AIMode/workspaceUrl';
import { FeedbackPopover } from '@/components/Feedback/FeedbackPopover';
import { SearchModal } from '@/components/Search/SearchModal';
import { SearchPopover } from '@/components/Search/SearchPopover';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/icons';
import { Logo } from '@/components/ui/Logo';
import { useAuthModalContext } from '@/contexts/AuthModalContext';
import { useTopBarSlot } from '@/contexts/TopBarSlotContext';
import { useUser } from '@/contexts/UserContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/styles';
import { PublishPopover } from '../PublishPopover';
import { TopBarBackButton, TopBarBackSpace, backFallbackAt } from './TopBarBack';
import { TopNavAccountMenu } from './TopNavAccountMenu';
import { TopNavIcons, useRscDelta } from './TopNavIcons';
import { SiteNav } from './SiteNav';

/** The flask alone: on phones, and beside what the workspace has open. */
const FLASK = <Icon name="flaskFrame" size={30} color="#3971ff" />;

/**
 * The app's top bar, on every page: the logo on the left, then Explore
 * (SiteNav: Funding, Peer review, Journal, Token, Agents, Give). On the
 * right come search, as an icon (or ⌘K), then Log in and Sign up or, signed
 * in, a + to publish (the homepage's prompt, under the bar), the moderation,
 * wallet and notification icons (TopNavIcons), and the avatar's menu, which
 * holds My funding, the AI agent connection and the currency. On a phone the
 * bar keeps the + and the avatar, whose menu holds the icons' places too, and
 * Sign up, which opens the same sign-in as Log in. Help and Contact us are at
 * the foot of Explore; the site's places are in the page's footer too
 * (SiteFooter).
 *
 * `home` leaves the hairline off, since the homepage's colored band starts
 * right under the bar, and search off for visitors, whom that page leads to
 * its prompt and Sign up. A detail page (an RFP, a proposal, a profile...) and
 * the workspace get their way back here, left of the logo (TopBarBack); from
 * tablet up other pages keep its place empty, so the logo never shifts, while
 * phones start the logo at the left edge. The workspace keeps the rest of the
 * bar to the document it has open, Feedback (elsewhere a button at the bottom
 * left, FeedbackCorner), its own controls and the account (see
 * TopBarSlotContext).
 */
export function TopNav({ variant = 'page' }: { readonly variant?: 'page' | 'home' }) {
  const { user, isLoading } = useUser();
  const { showAuthModal } = useAuthModalContext();
  const pathname = usePathname();
  const slot = useTopBarSlot();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const openSearch = () => setIsSearchOpen(true);
  // Phones open search in a panel under its button, like the bar's menus.
  const isPhone = useMediaQuery('(max-width: 767px)') === true;
  const rsc = useRscDelta(user);
  const logIn = () => showAuthModal();
  const backFallback = backFallbackAt(pathname);

  // Known from the address, so search and the rest never show in the
  // workspace, not even for a moment while it loads.
  const inWorkspace = pathname === WORKSPACE_PATH;
  const searchable = !inWorkspace && (user != null || variant === 'page');
  // '' is the loading placeholder, until the workspace names what it has open.
  const openTitle = slot?.title ?? (inWorkspace ? '' : null);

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
          {/* From tablet up the way back's place is kept on every page, so the
              logo stays put when a page shows it; phones keep the logo at the
              left edge instead. */}
          {backFallback ? (
            <TopBarBackButton fallbackHref={backFallback} flaskAlone={inWorkspace} />
          ) : (
            <TopBarBackSpace />
          )}
          {/* Phones get the flask alone; from tablet up, the full logo, or the
              flask beside what the workspace has open. */}
          <Link href="/" aria-label="ResearchHub home" className="flex shrink-0 items-center">
            <span className="tablet:!hidden">{FLASK}</span>
            <span className="hidden tablet:!block">
              {inWorkspace ? FLASK : <Logo size={32} loading="eager" />}
            </span>
          </Link>

          {slot?.leftSlot ? (
            <div className="ml-1 flex min-w-0 flex-1 items-center">{slot.leftSlot}</div>
          ) : openTitle != null ? (
            <OpenTitle title={openTitle} />
          ) : (
            <>
              {/* Explore, beside the logo; from tablet up 4px down to line up
                  with the wordmark (see SiteNav), centred on the phone flask. */}
              <div className="ml-1.5 flex items-center tablet:!ml-3 tablet:translate-y-1">
                <SiteNav />
              </div>
              <span aria-hidden className="flex-1" />
              {searchable &&
                // An icon at every width, to keep the bar clean; ⌘K opens it too.
                (isPhone ? (
                  <SearchPopover trigger={<SearchButton />} />
                ) : (
                  <SearchButton onClick={openSearch} />
                ))}
            </>
          )}

          {inWorkspace && (
            <FeedbackPopover
              side="bottom"
              align="end"
              trigger={
                <button
                  type="button"
                  aria-label="Feedback"
                  title="Feedback"
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-gray-700 transition-colors hover:bg-gray-100 data-[state=open]:bg-gray-100"
                >
                  <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden tablet:!inline">Feedback</span>
                </button>
              }
            />
          )}

          {slot?.trailing && <div className="flex shrink-0 items-center">{slot.trailing}</div>}

          {user && !inWorkspace && (
            <>
              <PublishPopover />
              <TopNavIcons user={user} rscDelta={rsc.delta} onOpenWallet={rsc.markSeen} />
            </>
          )}

          {isLoading ? (
            <div aria-hidden className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-gray-200" />
          ) : user ? (
            <TopNavAccountMenu user={user} rscDelta={rsc.delta} onOpenWallet={rsc.markSeen} />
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

      {searchable && !isPhone && (
        <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      )}
    </>
  );
}

/**
 * What the page has open, after a hairline beside the logo, as a menu of the
 * user's drafts to switch to; '' while it loads.
 */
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
        <DraftSwitcher title={title} />
      )}
    </div>
  );
}

/** The top bar's search icon; a trigger on phones, a button for the modal from tablet up. */
function SearchButton(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-label="Search"
      title="Search (⌘K)"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-100 data-[state=open]:bg-gray-100"
      {...props}
    >
      <Search className="h-[18px] w-[18px]" aria-hidden="true" />
    </button>
  );
}
