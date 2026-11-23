'use client';

import { PageLayout } from '@/app/layouts/PageLayout';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/utils/styles';
import { HomeForYou } from './forYou/HomeForYou';
import type { HomeForYouView } from './forYou/homeForYouModel';
import { HomeWelcome } from './forYou/HomeWelcome';
import { HomeActivityCard } from './HomeActivityCard';
import { HomeGreeting } from './HomeGreeting';
import { HOME_COLUMNS } from './homeLayout';
import { DEFAULT_HOME_HERO, heroSitsInColumn, isHomeHeroKey } from './hero/homeHeroes';
import { HomeHeroVariant } from './hero/HomeHeroVariant';
import { OpenFundingGrid } from './OpenFundingGrid';
import { useOpenFunding } from './useOpenFunding';
import { HomePreviewBar } from './preview/HomePreviewBar';
import { HOME_PREVIEWS, isHomePreviewKey } from './preview/homePreviews';

/** What the top of the page shows: the visitor's hero, a member's greeting, or what is for them. */
type HomeTop = 'visitor' | 'greeting' | HomeForYouView;

/**
 * The homepage, with no left sidebar: its links are in the top bar. Two
 * columns from 1024px up. A visitor gets the question and a prompt on the
 * left and how it works on the right; a signed-in user gets one line with the
 * prompt on the left. Then the open funding opportunities, with recent
 * activity beside them, held in view as the cards scroll (under them on
 * smaller screens).
 *
 * `previewKey` (development and preview deploys) shows the top as another kind
 * of user sees it, with made-up data: a brand-new user's welcome, or a
 * member's Up next and Latest cards. `heroKey` picks a variation of the
 * visitor's hero, and on its own previews the page signed out.
 */
export function HomePage({
  previewKey,
  heroKey,
}: {
  readonly previewKey?: string;
  readonly heroKey?: string;
}) {
  const { user } = useUser();
  const openFunding = useOpenFunding();
  const hero = isHomeHeroKey(heroKey) ? heroKey : null;
  const previewing = isHomePreviewKey(previewKey) ? previewKey : hero ? 'visitor' : null;
  const preview = previewing ? HOME_PREVIEWS[previewing] : null;
  // Until the user is known, the visitor's hero: most people here are signed out.
  const top: HomeTop = preview ? (preview.view() ?? 'visitor') : user ? 'greeting' : 'visitor';
  const firstName = preview ? preview.firstName : (user?.firstName ?? '');
  const signedIn = top !== 'visitor';
  const visitorHero = hero ?? DEFAULT_HOME_HERO;
  const heroInColumn = top === 'visitor' && heroSitsInColumn(visitorHero);

  return (
    <PageLayout navigation="topBar" contentWidth="wide" rightSidebar={false}>
      {heroInColumn ? null : top === 'visitor' ? (
        <section className="-mt-6 pb-4 pt-8 tablet:!pb-6 tablet:!pt-12">
          <HomeHeroVariant hero={visitorHero} openFunding={openFunding} />
        </section>
      ) : top === 'greeting' ? (
        <section
          className={cn('-mt-6 grid grid-cols-1 gap-9 pb-1.5 pt-8 tablet:!pt-10', HOME_COLUMNS)}
        >
          <HomeGreeting firstName={firstName} />
        </section>
      ) : top.kind === 'new' ? (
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

      <section
        className={cn(
          'pb-10',
          heroInColumn ? '-mt-6 pt-8 tablet:!pt-12' : signedIn ? 'pt-8' : 'pt-10'
        )}
      >
        <div className={cn('grid grid-cols-1 items-start gap-9', HOME_COLUMNS)}>
          <div className="min-w-0">
            {heroInColumn && (
              <div className="mb-10 tablet:!mb-12">
                <HomeHeroVariant hero={visitorHero} openFunding={openFunding} />
              </div>
            )}
            <OpenFundingGrid openFunding={openFunding} />
          </div>
          <aside className="min-w-0 lg:!sticky lg:!top-5 lg:!max-h-[calc(100dvh-var(--top-bar-height)-40px)] lg:!overflow-y-auto">
            <HomeActivityCard />
          </aside>
        </div>
      </section>

      {previewing && (
        <HomePreviewBar current={previewing} hero={top === 'visitor' ? visitorHero : null} />
      )}
    </PageLayout>
  );
}
