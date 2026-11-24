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
import { HomeVisitorHero } from './hero/HomeVisitorHero';
import { OpenFundingGrid } from './OpenFundingGrid';
import { useOpenFunding } from './useOpenFunding';
import { OpenFundingList, OpenFundingListSkeleton } from '@/components/Funding/OpenFundingList';
import { FundingTabs } from './proposals/FundingTabs';
import { isProposalReveal } from './proposals/proposalReveals';
import { ProposalsSection } from './proposals/ProposalsSection';
import { useOpenProposals } from './proposals/useOpenProposals';
import { HomePreviewBar } from './preview/HomePreviewBar';
import { HOME_PREVIEWS, isHomePreviewKey } from './preview/homePreviews';

/** What the top of the page shows: the visitor's hero, a member's greeting, or what is for them. */
type HomeTop = 'visitor' | 'greeting' | HomeForYouView;

/**
 * The homepage, with no left sidebar: its links are in the top bar. Two
 * columns from 1024px up: the open funding opportunities on the left, recent
 * activity on the right, held in view as the cards scroll (under them on
 * smaller screens). A visitor's hero sits in the left column over the open
 * funding, with Activity beside it from the top; a signed-in user gets a
 * greeting with the prompt across the top.
 *
 * `previewKey` (development and preview deploys) shows the top as another kind
 * of user sees it, with made-up data: a brand-new user's welcome, or a
 * member's Up next and Latest cards.
 */
export function HomePage({
  previewKey,
  proposalReveal,
}: {
  readonly previewKey?: string;
  readonly proposalReveal?: string;
}) {
  const { user } = useUser();
  const openFunding = useOpenFunding();
  const reveal = isProposalReveal(proposalReveal) ? proposalReveal : 'none';
  const proposals = useOpenProposals({ enabled: reveal !== 'none' && reveal !== 'nested' });
  const previewing = isHomePreviewKey(previewKey) ? previewKey : null;
  const preview = previewing ? HOME_PREVIEWS[previewing] : null;
  // Until the user is known, the visitor's hero: most people here are signed out.
  const top: HomeTop = preview ? (preview.view() ?? 'visitor') : user ? 'greeting' : 'visitor';
  const firstName = preview ? preview.firstName : (user?.firstName ?? '');
  const signedIn = top !== 'visitor';

  return (
    <PageLayout navigation="topBar" contentWidth="wide" rightSidebar={false}>
      {top === 'visitor' ? null : top === 'greeting' ? (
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

      <section className={cn('pb-10', signedIn ? 'pt-8' : '-mt-6 pt-8 tablet:!pt-12')}>
        <div className={cn('grid grid-cols-1 items-start gap-9', HOME_COLUMNS)}>
          <div className="min-w-0">
            {top === 'visitor' && (
              <div className="mb-10 tablet:!mb-12">
                <HomeVisitorHero openFunding={openFunding} />
              </div>
            )}
            {reveal === 'tabs' ? (
              <FundingTabs openFunding={openFunding} proposals={proposals} />
            ) : (
              <OpenFundingGrid openFunding={openFunding} showProposals={reveal === 'nested'} />
            )}
            {reveal === 'below' && <ProposalsSection proposals={proposals} />}
          </div>
          <aside className="min-w-0 lg:!sticky lg:!top-5 lg:!max-h-[calc(100dvh-var(--top-bar-height)-40px)] lg:!overflow-y-auto">
            {reveal === 'aside' &&
              (proposals.isLoading ? (
                <OpenFundingListSkeleton rows={4} className="mb-8" />
              ) : (
                <OpenFundingList
                  title="Proposals raising now"
                  href="/fund/proposals"
                  entries={proposals.entries.slice(0, 4)}
                  className="mb-8"
                />
              ))}
            <HomeActivityCard />
          </aside>
        </div>
      </section>

      {(previewing || reveal !== 'none') && (
        <HomePreviewBar current={previewing ?? 'visitor'} reveal={reveal} />
      )}
    </PageLayout>
  );
}
