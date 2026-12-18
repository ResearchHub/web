'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageLayout } from '@/app/layouts/PageLayout';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/utils/styles';
import { HomeActivityCard } from './HomeActivityCard';
import { HomeClosingBand } from './HomeClosingBand';
import { HomeFooter } from './HomeFooter';
import { HomeAudienceContext, useHomeAnalytics } from './homeAnalytics';
import { HOME_COLUMNS, type HomeAudience } from './homeLayout';
import { HomeHeroBand } from './hero/HomeHeroBand';
import { heroHiddenHere, rememberHeroHidden } from './hero/heroHidden';
import { MarketSection } from './MarketSection';
import { useOpenFunding } from './useOpenFunding';

/**
 * The homepage `/`, under the top bar's `home` variant. From 1024px up, two
 * columns: on the left, the hero on a pale blue panel (Fund research / Get
 * funding, each with its own prompt), then open RFPs and proposals raising
 * now (a section each); on the right, Latest activity, from the top of the
 * page, stuck there while the lists scroll. A member can close the hero for
 * good (`heroHidden`: the server found it closed). On smaller screens Latest
 * activity comes after the cards. A row of footer links ends the page, under
 * a dark band with one line about ResearchHub and Sign up for a visitor.
 */
export function HomePage({
  audience,
  heroHidden = false,
}: {
  readonly audience: HomeAudience;
  readonly heroHidden?: boolean;
}) {
  const { user, isLoading: isUserLoading } = useUser();
  const router = useRouter();
  const analytics = useHomeAnalytics(audience);
  const openFunding = useOpenFunding();
  const visitor = audience === 'visitor';
  const viewSent = useRef(false);
  const [heroClosed, setHeroClosed] = useState(() => !visitor && (heroHidden || heroHiddenHere()));
  const closeHero = () => {
    rememberHeroHidden();
    setHeroClosed(true);
    analytics.heroClosed();
  };

  // The page view, once a load, when it is known whether someone is signed in
  // (a refetch of the user makes that unknown again for a moment). A visitor
  // who signs in here is about to get the members' homepage, which sends its own.
  useEffect(() => {
    if (viewSent.current || isUserLoading || (visitor && user)) return;
    viewSent.current = true;
    if (visitor) analytics.landingPageViewed();
    else analytics.memberPageViewed();
  }, [isUserLoading, visitor, user, analytics]);

  // Signing in on the landing page reloads `/`, which gives members their homepage.
  useEffect(() => {
    if (visitor && user) router.refresh();
  }, [visitor, user, router]);

  return (
    <HomeAudienceContext.Provider value={audience}>
      <PageLayout
        topBar="home"
        bottomBanner={
          <>
            {/* An invitation to join, with Sign up: not for members. */}
            {visitor && <HomeClosingBand />}
            <HomeFooter />
          </>
        }
      >
        <section className="pb-4 tablet:!pb-6">
          {/* From 1024px up the hero and Latest activity start on one line. */}
          <div className={cn('grid grid-cols-1 items-start gap-x-9', HOME_COLUMNS)}>
            <div className="min-w-0">
              {!heroClosed && <HomeHeroBand onClose={visitor ? undefined : closeHero} />}
              <div className={cn(!heroClosed && 'mt-10 tablet:!mt-12')}>
                <MarketSection openFunding={openFunding} />
              </div>
            </div>
            <aside
              onClickCapture={(event) => {
                const link = (event.target as Element).closest('a');
                if (link) analytics.activityOpened(link.getAttribute('href') ?? '');
              }}
              className="mt-9 min-w-0 lg:!mt-0 lg:!self-stretch"
            >
              {/* Stuck at the top while the lists scroll, at most the view's
                  height less 24px over and under it. */}
              <div className="lg:!sticky lg:!top-6 lg:!flex lg:!max-h-[calc(100dvh-var(--top-bar-height)-48px)] lg:!flex-col">
                <HomeActivityCard />
              </div>
            </aside>
          </div>
        </section>
      </PageLayout>
    </HomeAudienceContext.Provider>
  );
}
