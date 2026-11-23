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
    <PageLayout navigation="topBar" contentWidth="wide" rightSidebar={false} className="-mb-6">
      {signedIn ? (
        <section className="-mt-6 pb-1.5 pt-[22px]">
          <HomeGreeting firstName={user.firstName} />
        </section>
      ) : (
        <section className="relative -mx-4 -mt-6 px-4 pb-[18px] pt-[22px] tablet:!-mx-8 tablet:!px-8 tablet:!pb-[26px] tablet:!pt-[34px]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[300px] bg-[radial-gradient(55%_100%_at_50%_0%,theme(colors.primary.50)_0%,transparent_70%)]"
          />
          <HomeHero />
        </section>
      )}

      <section
        className={cn(
          '-mx-4 px-4 pb-14 tablet:!-mx-8 tablet:!px-8 tablet:!pb-16',
          signedIn
            ? 'pt-[18px]'
            : 'pt-6 [border-image:linear-gradient(theme(colors.gray.100)_0_1px,theme(colors.gray.50)_1px)_fill_0//0_100vmax]'
        )}
      >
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
