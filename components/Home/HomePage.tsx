'use client';

import { PageLayout } from '@/app/layouts/PageLayout';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/utils/styles';
import { HomeActivityCard } from './HomeActivityCard';
import { HomeGreeting } from './HomeGreeting';
import { HomeHero } from './HomeHero';
import { OpenFundingGrid } from './OpenFundingGrid';

/**
 * The homepage, with no left sidebar: its links are in the top bar. A visitor
 * gets the question, a prompt and how it works; a signed-in user gets one
 * line with the prompt. Then the open funding opportunities, with recent
 * activity beside them (under them on smaller screens).
 */
export function HomePage() {
  const { user } = useUser();
  // Until the user is known, the visitor's hero: most people here are signed out.
  const signedIn = user != null;

  return (
    <PageLayout navigation="topBar" contentWidth="wide" rightSidebar={false}>
      {signedIn ? (
        <section className="-mt-6 pb-1.5 pt-[22px]">
          <HomeGreeting firstName={user.firstName} />
        </section>
      ) : (
        <section className="-mt-6 pb-[18px] pt-[22px] tablet:!pb-[26px] tablet:!pt-[34px]">
          <HomeHero />
        </section>
      )}

      <section className={cn('pb-10', signedIn ? 'pt-[18px]' : 'pt-6')}>
        <div className="grid grid-cols-1 items-start gap-9 lg:!grid-cols-[minmax(0,1fr)_300px] wide:!grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <OpenFundingGrid />
          </div>
          <aside className="min-w-0 lg:!sticky lg:!top-4">
            <HomeActivityCard />
          </aside>
        </div>
      </section>
    </PageLayout>
  );
}
