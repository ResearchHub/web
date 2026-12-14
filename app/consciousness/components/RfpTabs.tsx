'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { PROPOSALS_ANCHOR } from '@/components/RfpLanding/proposalsTheme';
import { cn } from '@/utils/styles';
import { TAB_IDS, tabFromPath, tabHref, type TabId } from '../tabs';
import { TabLinks, type Face } from './TabLinks';
import { useRfpActivity } from './activity/RfpActivity';
import { theoryActivity } from './activity/activityKind';

interface RfpTabsValue {
  tab: TabId;
  goTo: (tab: TabId, hash?: string) => void;
  /** Opens the Theories tab with the composer ready to type in. */
  startTheory: () => void;
  /** Goes up each time `startTheory` is called; the composer watches it. */
  theoryRequests: number;
  /** The theories once their tab has loaded them: how many, and who wrote them. */
  setTheories: (theories: { count: number; faces: Face[] }) => void;
  /** Activity shows on the call only, once the hero has been read. */
  showActivity: boolean;
  /** The one theory a link asked for, if any: "#comment-12". A new object each time one is followed. */
  linked: { hash: string } | null;
}

const RfpTabsContext = createContext<RfpTabsValue | null>(null);

export function useRfpTabs() {
  const ctx = useContext(RfpTabsContext);
  if (!ctx) throw new Error('useRfpTabs must be used within RfpTabs');
  return ctx;
}

const isPlainClick = (e: MouseEvent) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/**
 * The page as three tabs, always at the top of the screen. Each tab has an address
 * (`tabs.ts`), but switching only changes what is on screen: everything the
 * tabs need came with the page, so there is no request, and a tab already
 * opened keeps its state and scroll position. The call has the
 * full hero, running up behind the tabs; the other two have one line in its
 * place, so their content starts at the top.
 */
export function RfpTabs({
  hero,
  bar,
  panels,
  proposalCount,
  backerCount,
  faces,
  rfpDocumentId,
  rail,
  dock,
}: {
  hero: ReactNode;
  /** The line above the tabs. */
  bar: ReactNode;
  panels: Record<TabId, ReactNode>;
  proposalCount: number;
  backerCount: number;
  /** Who is behind the call and the proposals, shown on their tabs. */
  faces: { call: Face[]; proposals: Face[] };
  rfpDocumentId: number;
  /** The activity, docked beside the call from below the hero. */
  rail: ReactNode;
  /** The bar pinned to the bottom of the screen. */
  dock: ReactNode;
}) {
  const tab = tabFromPath(usePathname());
  const query = useSearchParams().toString();
  const [visited, setVisited] = useState<TabId[]>([tab]);
  const [theories, setTheories] = useState<{ count: number; faces: Face[] } | null>(null);
  const [theoryRequests, setTheoryRequests] = useState(0);
  const [linked, setLinked] = useState<RfpTabsValue['linked']>(null);
  // Over the hero the tabs have no ground of their own until they are pinned.
  const [pinned, setPinned] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const { closePanel, entries } = useRfpActivity();
  // Until the Theories tab has loaded them, from the activity already here, so
  // the faces need no request of their own.
  const activityFaces = useMemo(() => {
    const people = new Map<string, Face>();
    for (const entry of entries) {
      if (!theoryActivity(entry, rfpDocumentId)) continue;
      const { fullName, profileImage } = entry.content.createdBy;
      people.set(fullName, { name: fullName, avatarUrl: profileImage || null });
    }
    return [...people.values()].slice(0, 5);
  }, [entries, rfpDocumentId]);

  const hrefFor = useCallback(
    (id: TabId, hash = '') => `${tabHref(id)}${query ? `?${query}` : ''}${hash}`,
    [query]
  );

  const goTo = useCallback(
    (id: TabId, hash = '') => {
      window.history.pushState(null, '', hrefFor(id, hash));
      if (hash) setLinked({ hash });
    },
    [hrefFor]
  );

  const shownTab = useRef(tab);
  const startTheory = useCallback(() => {
    if (shownTab.current !== 'theories') goTo('theories');
    setTheoryRequests((n) => n + 1);
  }, [goTo]);

  const measure = useCallback(() => {
    setPinned(window.scrollY > 68);
    // The hero has left once the next section is most of the way up.
    const bottom = heroRef.current?.getBoundingClientRect().bottom ?? 0;
    setPastHero(bottom < window.innerHeight / 2);
  }, []);

  // Each tab keeps the place the reader left it at.
  const scrolls = useRef<Partial<Record<TabId, number>>>({});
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

  // Proposals used to be a section further down, at #proposals: the hero's
  // line still links there, and so may links already shared.
  useEffect(() => {
    const { hash } = window.location;
    if (hash === `#${PROPOSALS_ANCHOR}` && shownTab.current === 'call') {
      window.history.replaceState(null, '', hrefFor('proposals'));
    } else if (hash) {
      setLinked({ hash });
    }
  }, [hrefFor]);

  // Any link on the page to one of its tabs, such as "posted a theory" in the
  // activity, switches to it in place instead of loading the page again.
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
      const id = TAB_IDS.find((t) => tabHref(t) === url.pathname);
      if (!id || href.startsWith('#') || url.origin !== window.location.origin) return;
      e.preventDefault();
      closePanel();
      if (id !== shownTab.current || url.hash) goTo(id, url.hash);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [goTo, closePanel]);

  const showActivity = tab === 'call' && pastHero;
  const value = useMemo(
    () => ({ tab, goTo, startTheory, theoryRequests, setTheories, linked, showActivity }),
    [tab, goTo, startTheory, theoryRequests, linked, showActivity]
  );
  return (
    <RfpTabsContext.Provider value={value}>
      {/* Clipped at the end, where the hidden bar would otherwise stretch the page.
          --tabs-h: the bar's height, which the hero and the activity measure from. */}
      <div className="flex min-h-[100svh] flex-col overflow-y-clip [--tabs-h:65px] tablet:[--tabs-h:69px]">
        {bar}

        <nav
          aria-label="Parts of this call"
          className={cn(
            'sticky top-0 z-30 flex items-center gap-1.5 border-b px-5 transition-colors tablet:px-10 content-lg:px-16',
            (pinned || tab !== 'call') && 'bg-[rgb(var(--o-ink-rgb)/0.94)] backdrop-blur-md',
            pinned && tab === 'call' ? 'border-[color:var(--o-line-2)]' : 'border-transparent'
          )}
        >
          <TabLinks
            tab={tab}
            hrefFor={hrefFor}
            counts={{
              call: backerCount,
              theories: theories?.count ?? null,
              proposals: proposalCount,
            }}
            faces={{ ...faces, theories: theories?.faces ?? activityFaces }}
          />
        </nav>

        <div ref={heroRef} hidden={tab !== 'call'}>
          {(tab === 'call' || visited.includes('call')) && hero}
        </div>
        {/* Fills a short tab, so the pinned bar stays at the foot of the screen. */}
        <div className="flex flex-1">
          <div className="min-w-0 flex-1">
            {TAB_IDS.map(
              (id) =>
                (tab === id || visited.includes(id)) && (
                  <div key={id} hidden={tab !== id}>
                    {panels[id]}
                  </div>
                )
            )}
          </div>
          {rail}
        </div>
        {dock}
      </div>
    </RfpTabsContext.Provider>
  );
}
