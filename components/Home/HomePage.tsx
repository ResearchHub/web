'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PageLayout } from '@/app/layouts/PageLayout';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/utils/styles';
import { HomeActivityCard } from './HomeActivityCard';
import { useHomeAnalytics } from './homeAnalytics';
import { HOME_COLUMNS } from './homeLayout';
import { HomeVisitorHero } from './hero/HomeVisitorHero';
import { HomeHowItWorks } from './howItWorks/HomeHowItWorks';
import { MarketSection } from './MarketSection';
import { useOpenFunding } from './useOpenFunding';

/**
 * The landing page `/` serves a signed-out visitor, with no left sidebar: its
 * links are in the top bar. Two columns from 1024px up: the hero and the open
 * RFPs and proposals raising now (a tab each) on the left; the ResearchHub
 * Process and recent activity on the right, held in view as the cards scroll.
 * On smaller screens the right column comes after the cards, so the process
 * shows under the hero instead. Signing in here reloads `/`, which gives
 * members the feed.
 */
export function HomePage() {
  const { user, isLoading: isUserLoading } = useUser();
  const router = useRouter();
  const analytics = useHomeAnalytics();
  const openFunding = useOpenFunding();
  const landed = !isUserLoading && !user;

  useEffect(() => {
    if (landed) analytics.landingPageViewed();
  }, [landed, analytics]);

  useEffect(() => {
    if (user) router.refresh();
  }, [user, router]);

  return (
    <PageLayout navigation="topBar" contentWidth="wide" rightSidebar={false}>
      <section className="-mt-6 pb-10 pt-8 tablet:!pt-12">
        <div className={cn('grid grid-cols-1 items-start gap-9', HOME_COLUMNS)}>
          <div className="min-w-0">
            <div className="mb-10 tablet:!mb-12">
              <HomeVisitorHero />
            </div>
            <HomeHowItWorks layout="row" className="mb-10 tablet:!mb-12 lg:!hidden" />
            <MarketSection openFunding={openFunding} />
          </div>
          <aside
            onClickCapture={(event) => {
              const link = (event.target as Element).closest('a');
              if (link) analytics.activityOpened(link.getAttribute('href') ?? '');
            }}
            className="min-w-0 lg:!sticky lg:!top-5 lg:!max-h-[calc(100dvh-var(--top-bar-height)-40px)] lg:!overflow-y-auto"
          >
            <HomeHowItWorks layout="stack" className="mb-9 hidden lg:!block" />
            <HomeActivityCard />
          </aside>
        </div>
      </section>
    </PageLayout>
  );
}
