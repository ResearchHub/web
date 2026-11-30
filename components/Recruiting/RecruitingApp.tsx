'use client';

import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { MessageSquare, PanelRightClose } from 'lucide-react';
import { FiltersSheet } from '@/components/modals/Recruiting/FiltersSheet';
import { Tabs } from '@/components/ui/Tabs';
import { useUser } from '@/contexts/UserContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { RECRUITING_REFUSAL_CODES } from '@/types/recruiting';
import type { User } from '@/types/user';
import { cn } from '@/utils/styles';
import { CandidateListPane } from './CandidateListPane';
import { FilterPanel } from './filters/FilterPanel';
import { FilterSummaryBar, focusNextFrame } from './filters/FilterSummaryBar';
import { useRecruitingFilters } from './filters/useRecruitingFilters';
import { PassReturnBanner } from './pass/PassReturnBanner';
import { RecruitingPassProvider, useRecruitingPass } from './pass/RecruitingPassContext';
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
import { usePanelLayout } from './usePanelLayout';
import { useRecruitingChat, type RecruitingChatState } from './useRecruitingChat';

/**
 * Scientist Finder, the tool: its own bar, then a new search's box, or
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
  const { searches } = state;
  const { chat } = state.session;

  // Every page asks for the listing, and a refused one says why: an account
  // that may use Scientist Finder but has not onboarded goes to onboarding, and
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

  return (
    // The plan (one `access/` request) is asked for only once the tool itself shows.
    <RecruitingPassProvider>
      <div className="flex h-dvh flex-col overflow-hidden bg-white">
        <RecruitingTopBar user={user} state={state} />
        <PassReturnBanner />
        <SearchBody state={state} route={route} />
      </div>
    </RecruitingPassProvider>
  );
}

/**
 * The page under the bar: a new search's box, a chat with no list yet in
 * the middle, or, once a list exists, the filter rail, the list and the
 * chat side by side (two tabs on a phone, with the filters as a sheet).
 */
function SearchBody({
  state,
  route,
}: {
  readonly state: RecruitingChatState;
  readonly route: ReturnType<typeof parseSearchPath>;
}) {
  const { session, chatId } = state;
  const { chat } = session;
  const panels = usePanelLayout();
  const filters = useRecruitingFilters(state);
  usePlanFollowing(state);
  const isTablet = useMediaQuery(TABLET_QUERY) ?? true;

  // On a phone the list and the chat are two tabs.
  const [mobileTab, setMobileTab] = useState<'list' | 'chat'>('list');
  const [sheetOpen, setSheetOpen] = useState(false);
  // Focus goes back to what opened the rail, the sheet or the chat when it closes.
  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const chatStripRef = useRef<HTMLButtonElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    focusNextFrame(filtersButtonRef);
  }, []);

  /** The filters' "Change in chat": the chat, with the cursor in its box. */
  const changeInChat = () => {
    if (isTablet) {
      panels.setChatOpen(true);
      focusNextFrame(composerRef);
      return;
    }
    setMobileTab('chat');
    setSheetOpen(false);
    // Once the sheet has gone: until then it keeps focus to itself.
    setTimeout(() => composerRef.current?.focus(), SHEET_CLOSE_MS);
  };

  const loaded = chatId != null && chat.chat != null;
  const docked = useDocked(state, loaded, filters.turnRunning);
  const chatNews = useChatNews(state, loaded, panels.chatOpen, filters.turnRunning);

  if (route.kind === 'invalid' || chat.access === 'not_found') {
    return <SearchNotFound onNewSearch={state.newSearch} />;
  }
  if (chatId != null && chat.chat == null && chat.access === 'error') {
    return <SearchLoadFailed onRetry={chat.refetch} />;
  }

  const variant = chatPaneVariant(state, loaded, docked);

  // While the chat is out of sight, the list says when the agent is at work.
  // A refill job shows nowhere but here, so it is said either way.
  const chatHidden = isTablet ? !panels.chatOpen : mobileTab !== 'chat';
  const updating = filters.refilling || (filters.listWorking && chatHidden);

  return (
    // The chat keeps its place in the tree as the list docks beside it, so
    // the composer is not torn down when the first people arrive; collapsing
    // it only hides it, so its draft and scroll stay too. A person's panel is
    // placed against this box, to cover the cards and the chat.
    <div className="relative flex min-h-0 flex-1 flex-col tablet:flex-row">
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
      {docked && panels.railOpen && (
        <aside className="hidden min-h-0 w-[260px] flex-none border-r border-gray-200 tablet:flex tablet:flex-col">
          <FilterPanel
            controller={filters}
            variant="rail"
            onClose={() => {
              panels.setRailOpen(false);
              focusNextFrame(filtersButtonRef);
            }}
            onChangeInChat={changeInChat}
          />
        </aside>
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
            list={state.list}
            expectedCount={state.peopleCount}
            updating={updating}
            working={filters.listWorking}
            refilling={filters.refilling}
            refillRetry={
              filters.refillFailed
                ? {
                    onRetry: filters.retryRefill,
                    retrying: filters.retrying,
                    note: filters.retryNote,
                  }
                : null
            }
            current={state.listIsCurrent}
            filterBar={
              <FilterSummaryBar
                buttonRef={filtersButtonRef}
                filters={filters.saved}
                locked={filters.saved != null && !filters.editable}
                onOpen={isTablet ? () => panels.setRailOpen(true) : () => setSheetOpen(true)}
                // A phone has no rail: the bar is always there.
                className={panels.railOpen ? 'tablet:hidden' : undefined}
              />
            }
          />
        </section>
      )}
      <section
        aria-label="Chat"
        className={chatSectionClass(docked, mobileTab === 'chat', panels.chatOpen)}
      >
        {docked && (
          <ChatHeader
            onCollapse={() => {
              panels.setChatOpen(false);
              focusNextFrame(chatStripRef);
            }}
          />
        )}
        <div className="flex min-h-0 flex-1 flex-col">
          <RecruitingChatPane state={state} variant={variant} composerRef={composerRef} />
        </div>
      </section>
      {docked && !panels.chatOpen && (
        <ChatStrip ref={chatStripRef} news={chatNews} onOpen={() => panels.setChatOpen(true)} />
      )}
      {docked && (
        <FiltersSheet
          open={sheetOpen && !isTablet}
          onClose={closeSheet}
          controller={filters}
          onChangeInChat={changeInChat}
        />
      )}
    </div>
  );
}

/** Longer than the filters sheet takes to close. */
const SHEET_CLOSE_MS = 350;

const TABLET_QUERY = '(min-width: 768px)';

/**
 * Whether the list docks beside the chat (with the filter rail). It docks
 * once the search has people, and stays docked for the rest of the visit, so
 * a filter that leaves nobody (until the refill) does not swap the page back
 * to the centred chat. A saved list with nobody on it docks too once no turn
 * is running, so a search whose filters left nobody can still have them
 * relaxed after a reload. (While the first turn runs the list may exist
 * before anyone is on it; the centred chat shows that turn.)
 */
function useDocked(state: RecruitingChatState, loaded: boolean, turnRunning: boolean): boolean {
  const { chatId } = state;
  const [dockedChat, setDockedChat] = useState<number | null>(null);
  const hasPeople = loaded && state.peopleCount > 0;
  useEffect(() => {
    if (hasPeople && chatId != null) setDockedChat(chatId);
  }, [hasPeople, chatId]);
  const savedEmptyList = state.list.list != null && !turnRunning;
  return loaded && (hasPeople || dockedChat === chatId || savedEmptyList);
}

/**
 * The collapsed chat's dot: the agent is working, or has replied since the
 * chat was collapsed.
 */
function useChatNews(
  state: RecruitingChatState,
  loaded: boolean,
  chatOpen: boolean,
  turnRunning: boolean
): boolean {
  const { chatId } = state;
  const messagesNow = loaded ? (state.session.chat.chat?.messages.length ?? 0) : null;
  const [seen, setSeen] = useState<{ chatId: number; messages: number } | null>(null);
  useEffect(() => {
    if (chatOpen) {
      setSeen(null);
    } else if (chatId != null && messagesNow != null && seen?.chatId !== chatId) {
      setSeen({ chatId, messages: messagesNow });
    }
  }, [chatOpen, chatId, messagesNow, seen]);
  if (turnRunning) return true;
  return seen?.chatId === chatId && messagesNow != null && messagesNow > seen.messages;
}

/** Docked beside the list; a new search's box; or a chat with no list yet, centred. */
function chatPaneVariant(
  state: RecruitingChatState,
  loaded: boolean,
  docked: boolean
): ChatPaneVariant {
  if (docked) return 'docked';
  const { chatId, session } = state;
  const { chat } = session;
  const hasMessages =
    chat.pendingSend != null ||
    session.messagePending ||
    (loaded && ((chat.chat?.messages.length ?? 0) > 0 || (chat.chat?.executions.length ?? 0) > 0));
  return chatId == null || (loaded && !hasMessages) ? 'start' : 'centred';
}

/**
 * The chat section's classes. Docked: a tab of its own on a phone, and from
 * the tablet width a 400px column, hidden while collapsed. Otherwise it fills
 * the page.
 */
function chatSectionClass(docked: boolean, chatTab: boolean, chatOpen: boolean): string {
  if (!docked) return 'min-h-0 min-w-0 flex-col flex flex-1';
  return cn(
    'min-h-0 min-w-0 flex-col flex-1',
    chatTab ? 'flex' : 'hidden',
    chatOpen
      ? 'tablet:flex tablet:w-[400px] tablet:flex-none tablet:border-l tablet:border-gray-200'
      : 'tablet:hidden'
  );
}

/**
 * Keeps the open search in step with the plan. When the plan changes (a
 * pass bought and activated on the way back from checkout, or one that
 * ended), the chat, the list and the searches are read again, so hidden
 * people, the composer and the filter rail follow without a reload; a
 * limit notice from before goes.
 */
function usePlanFollowing(state: RecruitingChatState) {
  const { plan, recheckPlan } = useRecruitingPass();
  const { session, list, searches, chatId } = state;
  const refetchChat = session.chat.refetch;
  const { clearNotice } = session;
  const reloadList = list.retry;
  const refreshSearches = searches.refresh;
  // Only a list that exists is read again (a chat without one has nothing to fetch).
  const hasListRef = useRef(false);
  hasListRef.current = list.list != null;

  const extended = plan?.extended ?? null;
  const prevExtendedRef = useRef(extended);
  useEffect(() => {
    const before = prevExtendedRef.current;
    prevExtendedRef.current = extended;
    if (before == null || extended == null || before === extended) return;
    clearNotice();
    void refetchChat();
    if (hasListRef.current) reloadList();
    void refreshSearches();
  }, [extended, clearNotice, refetchChat, reloadList, refreshSearches]);

  // Each search a free account starts uses up one of its free searches: on
  // the way to a new one, ask how many are left (another tab may have used one).
  const freeAccount = plan != null && !plan.extended;
  const prevChatIdRef = useRef(chatId);
  useEffect(() => {
    const before = prevChatIdRef.current;
    prevChatIdRef.current = chatId;
    if (before != null && chatId == null && freeAccount) void recheckPlan();
  }, [chatId, freeAccount, recheckPlan]);
}

/** The docked chat's own bar, from the tablet width up, with the control that collapses it. */
function ChatHeader({ onCollapse }: { readonly onCollapse: () => void }) {
  return (
    <div className="hidden h-[57px] shrink-0 items-center gap-2 border-b border-gray-200 px-4 tablet:flex">
      <h2 className="flex-1 text-sm font-semibold text-gray-900">Chat</h2>
      <button
        type="button"
        onClick={onCollapse}
        aria-label="Hide chat"
        title="Hide chat"
        className="-mr-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        <PanelRightClose className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * The collapsed chat: a strip on the right edge that reopens it. Its dot says
 * the agent is working or has replied since the chat was collapsed; the chat
 * never reopens by itself.
 */
const ChatStrip = forwardRef<
  HTMLButtonElement,
  { readonly news: boolean; readonly onOpen: () => void }
>(function ChatStrip({ news, onOpen }, ref) {
  return (
    <div className="hidden w-12 flex-none flex-col items-center border-l border-gray-200 bg-gray-50 pt-3 tablet:flex">
      <button
        ref={ref}
        type="button"
        onClick={onOpen}
        aria-label={news ? 'Show chat (new activity)' : 'Show chat'}
        title="Show chat"
        className="relative flex flex-col items-center gap-1.5 rounded-lg px-1.5 py-2 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      >
        <MessageSquare className="h-5 w-5" aria-hidden="true" />
        <span className="text-[11px] font-medium">Chat</span>
        {news && (
          <span
            className="absolute right-1 top-1.5 h-2 w-2 rounded-full bg-primary-600 ring-2 ring-gray-50"
            aria-hidden="true"
          />
        )}
      </button>
    </div>
  );
});
