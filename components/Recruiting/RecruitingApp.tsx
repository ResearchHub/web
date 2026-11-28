'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Tabs } from '@/components/ui/Tabs';
import { useUser } from '@/contexts/UserContext';
import { RECRUITING_REFUSAL_CODES } from '@/types/recruiting';
import type { User } from '@/types/user';
import { cn } from '@/utils/styles';
import { CandidateListPane } from './CandidateListPane';
import { PassReturnBanner } from './pass/PassReturnBanner';
import { RecruitingPassProvider } from './pass/RecruitingPassContext';
import { RecruitingChatPane, type ChatPaneVariant } from './RecruitingChatPane';
import {
  RecruitingNotAvailable,
  RecruitingShellSkeleton,
  SearchLoadFailed,
  SearchNotFound,
} from './RecruitingStates';
import { RecruitingTopBar } from './RecruitingTopBar';
import {
  onboardingHref,
  parseSearchPath,
  RECRUITING_SEARCH_PATH,
  signInHref,
} from './recruitingRoutes';
import { useRecruitingChat } from './useRecruitingChat';

/**
 * ResearchHub Recruiting, the tool: its own bar, then a new search's box, or
 * a search's chat with its list beside it. Mounted by the `/recruiting/search`
 * layout so it stays mounted as the URL moves between searches (a first
 * message's chat is created, and the page moves to it, mid-send).
 */
export function RecruitingApp() {
  const pathname = usePathname();
  const router = useRouter();
  const { status } = useSession();
  const { user, isLoading } = useUser();

  // The proxy sends a signed-out visitor to sign in before this renders; this
  // covers a session that ends while the page is open.
  const signedOut = status === 'unauthenticated';
  useEffect(() => {
    if (signedOut) router.replace(signInHref(pathname ?? '/recruiting/search'));
  }, [signedOut, router, pathname]);

  if (signedOut || isLoading || user == null) return <RecruitingShellSkeleton />;
  return <RecruitingTool user={user} pathname={pathname} />;
}

function RecruitingTool({
  user,
  pathname,
}: {
  readonly user: User;
  readonly pathname: string | null;
}) {
  const route = parseSearchPath(pathname);
  const chatId = route.kind === 'search' ? route.chatId : null;
  const state = useRecruitingChat(chatId, true);
  const { session, searches } = state;
  const { chat } = session;

  // On a phone the list and the chat are two tabs.
  const [mobileTab, setMobileTab] = useState<'list' | 'chat'>('list');

  // Every page asks for the listing, and a refused one says why: an account
  // that may use Recruiting but has not onboarded goes to onboarding, and
  // comes back here once it is done.
  const router = useRouter();
  const needsOnboarding =
    searches.access === 'hidden' &&
    searches.accessCode === RECRUITING_REFUSAL_CODES.onboardingRequired;
  useEffect(() => {
    if (needsOnboarding) router.replace(onboardingHref(pathname ?? RECRUITING_SEARCH_PATH));
  }, [needsOnboarding, router, pathname]);

  // Until the listing has answered, it is not known whether this account may
  // use the tool at all: the open chat (if any) loads meanwhile.
  if (searches.scopeKey == null || needsOnboarding) return <RecruitingShellSkeleton />;
  // Any other 403, from the listing or from the open chat.
  if (searches.access === 'hidden' || chat.access === 'unauthorized') {
    return <RecruitingNotAvailable />;
  }

  const body = () => {
    if (route.kind === 'invalid' || chat.access === 'not_found') {
      return <SearchNotFound onNewSearch={state.newSearch} />;
    }
    if (chatId != null && chat.chat == null && chat.access === 'error') {
      return <SearchLoadFailed onRetry={chat.refetch} />;
    }

    const loaded = chatId != null && chat.chat != null;
    const hasMessages =
      chat.pendingSend != null ||
      session.messagePending ||
      (loaded &&
        ((chat.chat?.messages.length ?? 0) > 0 || (chat.chat?.executions.length ?? 0) > 0));
    const docked = loaded && state.peopleCount > 0;
    const variant: ChatPaneVariant = docked
      ? 'docked'
      : chatId == null || (loaded && !hasMessages)
        ? 'start'
        : 'centred';

    return (
      // The chat keeps its place in the tree as the table docks beside it, so
      // the composer is not torn down when the first people arrive.
      <div className="flex min-h-0 flex-1 flex-col tablet:flex-row">
        {docked && (
          <Tabs
            className="shrink-0 border-b border-gray-200 px-4 tablet:hidden"
            tabs={[
              { id: 'list', label: 'List', count: state.peopleCount },
              { id: 'chat', label: 'Chat' },
            ]}
            activeTab={mobileTab}
            onTabChange={(id) => setMobileTab(id === 'chat' ? 'chat' : 'list')}
          />
        )}
        {docked && chatId != null && (
          <section
            aria-label="List"
            className={cn(
              'min-h-0 min-w-0 flex-1 flex-col tablet:flex',
              mobileTab === 'list' ? 'flex' : 'hidden'
            )}
          >
            <CandidateListPane
              chatId={chatId}
              title={state.title}
              list={state.list}
              expectedCount={state.peopleCount}
            />
          </section>
        )}
        <section
          aria-label="Chat"
          className={cn(
            'min-h-0 min-w-0 flex-col',
            docked
              ? cn(
                  'flex-1 tablet:flex tablet:w-[400px] tablet:flex-none tablet:border-l tablet:border-gray-200',
                  mobileTab === 'chat' ? 'flex' : 'hidden'
                )
              : 'flex flex-1'
          )}
        >
          <RecruitingChatPane state={state} variant={variant} />
        </section>
      </div>
    );
  };

  return (
    // The plan (one `access/` request) is asked for only once the tool itself shows.
    <RecruitingPassProvider>
      <div className="flex h-dvh flex-col overflow-hidden bg-white">
        <RecruitingTopBar user={user} state={state} />
        <PassReturnBanner />
        {body()}
      </div>
    </RecruitingPassProvider>
  );
}
