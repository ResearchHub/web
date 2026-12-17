'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@/utils/styles';
import { PROPOSALS_ANCHOR } from '../proposalsTheme';
import { ActivityRail, ActivityTab } from './activity/ActivityRail';
import { discussionActivity } from './activity/activityKind';
import { RfpActivityProvider, useRfpActivity } from './activity/RfpActivity';
import { Discussion } from './discussion/Discussion';
import { DISCUSSION_COPY, type DiscussionCopy } from './discussion/copy';
import { RfpTabsContext, type Face, type RfpTabsLook, type RfpTabsValue } from './RfpTabsContext';
import { TabLinks } from './TabLinks';
import { tabsThemeStyle, type RfpTabsTheme } from './theme';
import { rfpTabFromPath, rfpTabHref, rfpTabIds, type RfpTabId, type RfpTabsConfig } from './tabs';

const isPlainClick = (e: MouseEvent) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

interface RfpTabsProps {
  config: RfpTabsConfig;
  /** The page's CSS prefix, or a map of its colours (`theme.ts`). */
  theme: string | RfpTabsTheme;
  /**
   * The page's root class, where its colour variables live ("bpc157"); none
   * when `theme` is a map of the colours themselves.
   */
  scopeClass?: string;
  /** The whole page is dark. */
  dark?: boolean;
  /** The hero is dark where the page is not: the class that redraws its colours for it. */
  heroClassName?: string;
  grantId: number | string;
  /** The RFP's post. */
  rfpDocumentId: number;
  proposalCount: number;
  /** Who sent the newest proposals, shown on their tab. */
  proposalFaces: Face[];
  /** The discussion tab's words; the plain "Discussion" by default. */
  discussionCopy?: DiscussionCopy;
  /** The page's display face, for the discussion's headline. */
  displayClass: string;
  /** The line above the tabs (`RfpTabsBar`). */
  bar: ReactNode;
  /** The call's hero, set `underTabs`: the bar and tabs lie over its top. */
  hero: ReactNode;
  /** The rest of the call, below the hero. */
  call: ReactNode;
  /** The proposals tab (`RfpProposalsSection asTab`). */
  proposals: ReactNode;
  /** The bar pinned to the bottom of the screen. */
  dock: ReactNode;
}

/**
 * An RFP landing page as tabs, always at the top of the screen: the call,
 * the discussion (when the page has one), the proposals and, on phones, the
 * activity. Each tab has an address (`tabs.ts`), but switching only changes
 * what is on screen: everything the tabs need came with the page, so there is
 * no request, and a tab already opened keeps its state and scroll position.
 * The call has the full hero, running up behind the tabs; the others start at
 * the top. The RFP's activity is docked beside the call below the hero.
 */
export function RfpTabs(props: RfpTabsProps) {
  const { config, theme, scopeClass, dark = false, heroClassName, discussionCopy } = props;
  const look = useMemo(
    (): RfpTabsLook => ({ style: tabsThemeStyle(theme), scopeClass, dark, heroClassName }),
    [theme, scopeClass, dark, heroClassName]
  );
  const copy = discussionCopy ?? DISCUSSION_COPY;
  const discussion = useMemo(
    () => (config.discussion ? { href: rfpTabHref(config, 'discussion'), noun: copy.noun } : null),
    [config, copy.noun]
  );
  return (
    <RfpActivityProvider
      grantId={props.grantId}
      rfpDocumentId={props.rfpDocumentId}
      discussion={discussion}
      look={look}
    >
      <Tabs {...props} look={look} copy={copy} />
    </RfpActivityProvider>
  );
}

function Tabs({
  config,
  look,
  copy,
  rfpDocumentId,
  proposalCount,
  proposalFaces,
  displayClass,
  bar,
  hero,
  call,
  proposals,
  dock,
}: RfpTabsProps & { look: RfpTabsLook; copy: DiscussionCopy }) {
  const tab = rfpTabFromPath(config, usePathname());
  const query = useSearchParams().toString();
  const [visited, setVisited] = useState<RfpTabId[]>([tab]);
  const [discussion, setDiscussion] = useState<{ count: number; faces: Face[] } | null>(null);
  const [discussionRequests, setDiscussionRequests] = useState(0);
  const [linked, setLinked] = useState<RfpTabsValue['linked']>(null);
  // Over the hero the tabs have no ground of their own until they are pinned.
  const [pinned, setPinned] = useState(false);
  const { closePanel, entries } = useRfpActivity();

  // Until the discussion tab has loaded them, the commenters come from the
  // activity already here, so the faces need no request of their own.
  const discussionHref = config.discussion ? rfpTabHref(config, 'discussion') : null;
  const activityFaces = useMemo(() => {
    const people = new Map<string, Face>();
    for (const entry of entries) {
      if (!discussionActivity(entry, rfpDocumentId, discussionHref)) continue;
      const { fullName, profileImage } = entry.content.createdBy;
      people.set(fullName, { name: fullName, avatarUrl: profileImage || null });
    }
    return [...people.values()].slice(0, 5);
  }, [entries, rfpDocumentId, discussionHref]);

  const hrefFor = useCallback(
    (id: RfpTabId, hash = '') => `${rfpTabHref(config, id)}${query ? `?${query}` : ''}${hash}`,
    [config, query]
  );

  const goTo = useCallback(
    (id: RfpTabId, hash = '') => {
      window.history.pushState(null, '', hrefFor(id, hash));
      if (hash) setLinked({ hash });
    },
    [hrefFor]
  );

  const shownTab = useRef(tab);
  const startDiscussion = useCallback(() => {
    if (!config.discussion) return;
    if (shownTab.current !== 'discussion') goTo('discussion');
    setDiscussionRequests((n) => n + 1);
  }, [config.discussion, goTo]);

  // Scroll events only touch React state when the bar pins or unpins.
  const pinnedNow = useRef(false);
  const measure = useCallback(() => {
    const next = window.scrollY > 68;
    if (next === pinnedNow.current) return;
    pinnedNow.current = next;
    setPinned(next);
  }, []);

  // Each tab keeps the place the reader left it at.
  const scrolls = useRef<Partial<Record<RfpTabId, number>>>({});
  useEffect(() => {
    const onScroll = () => {
      scrolls.current[shownTab.current] = window.scrollY;
      measure();
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [measure]);
  useLayoutEffect(() => {
    if (shownTab.current === tab) return;
    shownTab.current = tab;
    setVisited((v) => (v.includes(tab) ? v : [...v, tab]));
    window.scrollTo({ top: scrolls.current[tab] ?? 0, behavior: 'instant' });
    measure();
  }, [tab, measure]);

  // The hero's proposals line links to #proposals, as may links already shared.
  useEffect(() => {
    const { hash } = window.location;
    if (hash === `#${PROPOSALS_ANCHOR}` && shownTab.current === 'call') {
      window.history.replaceState(null, '', hrefFor('proposals'));
    } else if (hash) {
      setLinked({ hash });
    }
  }, [hrefFor]);

  // Any link on the page to one of its tabs, such as "posted a comment" in
  // the activity, switches to it in place instead of loading the page again.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a');
      const href = link?.getAttribute('href');
      if (!href || link?.target === '_blank' || !isPlainClick(e)) return;
      if (href === `#${PROPOSALS_ANCHOR}`) {
        e.preventDefault();
        goTo('proposals');
        return;
      }
      const url = new URL(href, window.location.href);
      const id = rfpTabIds(config).find((t) => rfpTabHref(config, t) === url.pathname);
      if (!id || href.startsWith('#') || url.origin !== window.location.origin) return;
      e.preventDefault();
      closePanel();
      if (id !== shownTab.current || url.hash) goTo(id, url.hash);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [config, goTo, closePanel]);

  const value = useMemo(
    (): RfpTabsValue => ({
      config,
      look,
      tab,
      hrefFor,
      goTo,
      startDiscussion,
      discussionRequests,
      setDiscussion,
      linked,
    }),
    [config, look, tab, hrefFor, goTo, startDiscussion, discussionRequests, linked]
  );

  const panels: Record<RfpTabId, ReactNode> = {
    call,
    discussion: config.discussion ? (
      <Discussion documentId={rfpDocumentId} copy={copy} displayClass={displayClass} />
    ) : null,
    proposals,
    activity: <ActivityTab />,
  };
  // Over the hero, on a page whose hero is dark and the rest is not, the
  // tabs take the hero's colours until they pin.
  const overDarkHero = tab === 'call' && !pinned && look.heroClassName;

  return (
    <RfpTabsContext.Provider value={value}>
      {/* Clipped at the end, where the hidden bar would otherwise stretch the page.
          --tabs-h: the bar's height, which the hero and the activity measure from. */}
      <div
        style={look.style}
        className="flex min-h-[100svh] flex-col overflow-y-clip [--tabs-h:65px] tablet:[--tabs-h:69px]"
      >
        {bar}

        <nav
          aria-label="Parts of this call"
          style={overDarkHero ? look.style : undefined}
          className={cn(
            'sticky top-0 z-30 flex items-center gap-1.5 border-b px-5 transition-colors tablet:px-10 content-lg:px-16',
            // Solid, not frosted: a blur behind a pinned bar repaints on every
            // scrolled frame, which phones feel.
            (pinned || tab !== 'call') && 'bg-[var(--rt-ground)]',
            pinned || tab !== 'call' ? 'border-[color:var(--rt-line-2)]' : 'border-transparent',
            // Over a dark hero, its colours: see-through where the hero lies
            // under the tabs (tablet up), the hero's own ground above it on phones.
            overDarkHero && cn(look.heroClassName, 'bg-[var(--rt-ground)] tablet:!bg-transparent')
          )}
        >
          <TabLinks
            config={config}
            tab={tab}
            hrefFor={hrefFor}
            counts={{ discussion: discussion?.count ?? null, proposals: proposalCount }}
            faces={{ discussion: discussion?.faces ?? activityFaces, proposals: proposalFaces }}
          />
        </nav>

        <div hidden={tab !== 'call'}>{(tab === 'call' || visited.includes('call')) && hero}</div>
        {/* Fills a short tab, so the pinned bar stays at the foot of the screen. */}
        <div className="flex flex-1">
          <div className="min-w-0 flex-1">
            {rfpTabIds(config).map(
              (id) =>
                (tab === id || visited.includes(id)) && (
                  <div key={id} hidden={tab !== id}>
                    {panels[id]}
                  </div>
                )
            )}
          </div>
          <ActivityRail />
        </div>
        {dock}
      </div>
    </RfpTabsContext.Provider>
  );
}
