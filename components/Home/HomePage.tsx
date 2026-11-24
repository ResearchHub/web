'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PageLayout } from '@/app/layouts/PageLayout';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/utils/styles';
import { HomeForYou } from './forYou/HomeForYou';
import type { HomeForYouView } from './forYou/homeForYouModel';
import { HomeWelcome } from './forYou/HomeWelcome';
import { HomeActivityCard } from './HomeActivityCard';
import { useHomeAnalytics } from './homeAnalytics';
import { HomeGreeting } from './HomeGreeting';
import { HOME_COLUMNS } from './homeLayout';
import { HomeVisitorHero } from './hero/HomeVisitorHero';
import { OpenFundingGrid } from './OpenFundingGrid';
import { useOpenFunding } from './useOpenFunding';
import { ProposalsSection } from './proposals/ProposalsSection';
import { useOpenProposals } from './proposals/useOpenProposals';
import { HomePreviewBar } from './preview/HomePreviewBar';
import { HOME_PREVIEWS, isHomePreviewKey } from './preview/homePreviews';

/** What the top of the page shows: the visitor's hero, or, in a preview, what is for a member. */
type HomeTop = 'visitor' | HomeForYouView;

/**
 * The landing page `/` serves a signed-out visitor, with no left sidebar: its
 * links are in the top bar. Two columns from 1024px up: the hero, the open
 * funding opportunities and proposals raising now on the left, recent
 * activity on the right, held in view as the cards scroll (under them on
 * smaller screens). Signing in here reloads `/`, which gives members the feed.
 *
 * `previewKey` (development and preview deploys) shows the top as a member
 * might see it one day, with made-up data: a brand-new user's welcome, or Up
 * next and Latest cards.
 */
export function HomePage({ previewKey }: { readonly previewKey?: string }) {
  const { user, isLoading: isUserLoading } = useUser();
  const router = useRouter();
  const analytics = useHomeAnalytics();
  const openFunding = useOpenFunding();
  const proposals = useOpenProposals();
  const previewing = isHomePreviewKey(previewKey) ? previewKey : null;
  const preview = previewing ? HOME_PREVIEWS[previewing] : null;
  const top: HomeTop = preview ? (preview.view() ?? 'visitor') : 'visitor';
  const firstName = preview?.firstName ?? '';
  const signedIn = top !== 'visitor';
  const landed = !previewing && !isUserLoading && !user;

  useEffect(() => {
    if (landed) analytics.landingPageViewed();
  }, [landed, analytics]);

  useEffect(() => {
    if (user && !previewing) router.refresh();
  }, [user, previewing, router]);

  return (
    <PageLayout navigation="topBar" contentWidth="wide" rightSidebar={false}>
      {top === 'visitor' ? null : top.kind === 'new' ? (
        <section className="-mt-6 pb-2 pt-8 tablet:!pt-10">
          <HomeWelcome firstName={firstName} />
        </section>
      ) : (
        <section
          className={cn('-mt-6 grid grid-cols-1 gap-9 pb-1.5 pt-8 tablet:!pt-10', HOME_COLUMNS)}
        >
          <div className="flex min-w-0 flex-col gap-5">
            <HomeGreeting firstName={firstName} />
            <HomeForYou nextUp={top.nextUp} update={top.update} />
          </div>
        </section>
      )}

      <section className={cn('pb-10', signedIn ? 'pt-8' : '-mt-6 pt-8 tablet:!pt-12')}>
        <div className={cn('grid grid-cols-1 items-start gap-9', HOME_COLUMNS)}>
          <div className="min-w-0">
            {top === 'visitor' && (
              <div className="mb-10 tablet:!mb-12">
                <HomeVisitorHero openFunding={openFunding} />
              </div>
            )}
            <OpenFundingGrid openFunding={openFunding} />
            <ProposalsSection proposals={proposals} />
          </div>
          <aside
            onClickCapture={(event) => {
              const link = (event.target as Element).closest('a');
              if (link) analytics.activityOpened(link.getAttribute('href') ?? '');
            }}
            className="min-w-0 lg:!sticky lg:!top-5 lg:!max-h-[calc(100dvh-var(--top-bar-height)-40px)] lg:!overflow-y-auto"
          >
            <HomeActivityCard />
          </aside>
        </div>
      </section>

      {previewing && <HomePreviewBar current={previewing} />}
    </PageLayout>
  );
}
