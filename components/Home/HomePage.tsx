'use client';

import { PageLayout } from '@/app/layouts/PageLayout';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/utils/styles';
import { HomeActivityCard } from './HomeActivityCard';
import { HomeGreeting } from './HomeGreeting';
import { HomeHero } from './HomeHero';
import { HOME_COLUMNS } from './homeLayout';
import { OpenFundingGrid } from './OpenFundingGrid';

/**
 * The homepage, with no left sidebar: its links are in the top bar. Two
 * columns from 1024px up. A visitor gets the question and a prompt on the
 * left and how it works on the right; a signed-in user gets one line with the
 * prompt on the left. Then the open funding opportunities, with recent
 * activity beside them, held in view as the cards scroll (under them on
 * smaller screens).
 */
export function HomePage() {
  const { user } = useUser();
  // Until the user is known, the visitor's hero: most people here are signed out.
  const signedIn = user != null;

  return (
    <PageLayout navigation="topBar" contentWidth="wide" rightSidebar={false}>
      {signedIn ? (
        <section
          className={cn('-mt-6 grid grid-cols-1 gap-9 pb-1.5 pt-8 tablet:!pt-10', HOME_COLUMNS)}
        >
          <HomeGreeting firstName={user.firstName} />
        </section>
      ) : (
        <section className="-mt-6 pb-4 pt-8 tablet:!pb-6 tablet:!pt-12">
          <HomeHero />
        </section>
      )}

      <section className={cn('pb-10', signedIn ? 'pt-8' : 'pt-10')}>
        <div className={cn('grid grid-cols-1 items-start gap-9', HOME_COLUMNS)}>
          <div className="min-w-0">
            <OpenFundingGrid />
          </div>
          <aside className="min-w-0 lg:!sticky lg:!top-5 lg:!max-h-[calc(100dvh-var(--top-bar-height)-40px)] lg:!overflow-y-auto">
            <HomeActivityCard />
          </aside>
        </div>
      </section>
    </PageLayout>
  );
}
