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
 * The homepage `/`, with no left sidebar: its links are in the top bar. A band
 * of color holds the hero: the question and the prompt, with the ResearchHub
 * Process beside them for a signed-out visitor (the landing page) and alone,
 * with a one-line prompt, for a member, who can close the band for good
 * (`heroHidden`: the server found it closed). Under it, from 1024px up, open RFPs
 * and proposals raising now (a section each) on the left, and Latest activity
 * on the right, which reaches the top as the lists do and stays there until
 * they end. On smaller screens Latest activity comes after the cards. A row
 * of footer links ends the page, under a dark band with one line about
 * ResearchHub and Sign up for a visitor.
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
        navigation="topBar"
        contentWidth="wide"
        rightSidebar={false}
        bottomBanner={
          <>
            {/* An invitation to join, with Sign up: not for members. */}
            {visitor && <HomeClosingBand />}
            <HomeFooter />
          </>
        }
      >
        {!heroClosed && (
          <HomeHeroBand audience={audience} onClose={visitor ? undefined : closeHero} />
        )}
        {/* As much space under the lists as over them, with the page's own 24px.
            Without the band, the page's 24px alone is over them. */}
        <section className={cn('pb-4 tablet:!pb-6', !heroClosed && 'pt-10 tablet:!pt-12')}>
          {/* From 1024px up the lists and Latest activity start on one line. */}
          <div className={cn('grid grid-cols-1 items-start gap-x-9', HOME_COLUMNS)}>
            <div className="min-w-0">
              <MarketSection openFunding={openFunding} />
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
