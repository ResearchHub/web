'use client';

import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { OpenFundingGrid } from '@/components/Home/OpenFundingGrid';
import { ShowMoreButton } from '@/components/Home/ListControls';
import { useFeedPages } from '@/components/Home/useFeedPages';
import { ProposalGrid } from '@/components/Home/proposals/ProposalGrid';
import { useUser } from '@/contexts/UserContext';
import { useActivityFeed } from '@/hooks/useActivityFeed';
import type { AuthorProfile } from '@/types/authorProfile';
import type { AuthorProfileSummary } from '@/types/authorProfileSummary';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/styles';
import { useAuthorFundingGiven } from './hooks/useAuthorFundingGiven';
import { ProfileFundingList } from './ProfileFundingList';
import { OnlyYouCanSeeThis } from './ProfileFundingPrivacy';
import { ProfileCommentList } from './ProfileCommentList';
import { nameToUse, ProfileEmpty } from './ProfileEmpty';
import { plural, type ProfileSection, type ProfileTab, sectionCount } from './profileSections';

/** How many of each kind the overview shows before its link to the rest. */
const OVERVIEW_SHOWS: Record<ProfileSection, number> = {
  proposals: 2,
  funding: 4,
  rfps: 2,
  reviews: 3,
  comments: 3,
};

const HEADINGS: Record<ProfileSection, string> = {
  proposals: 'Proposals',
  funding: 'Funding given',
  rfps: 'RFPs posted',
  reviews: 'Reviews',
  comments: 'Comments',
};

const NOUNS: Record<ProfileSection, string> = {
  proposals: 'proposal',
  funding: 'project',
  rfps: 'RFP',
  reviews: 'review',
  comments: 'comment',
};

/**
 * What the person has done, under the tabs: the overview's few of each kind,
 * or one kind in full. Each list loads the first time it shows, and only for
 * a kind the person has.
 */
export function ProfileWork({
  author,
  summary,
  sections,
  tab,
  onOpen,
}: {
  readonly author: AuthorProfile;
  readonly summary: AuthorProfileSummary;
  readonly sections: readonly ProfileSection[];
  readonly tab: ProfileTab;
  readonly onOpen: (section: ProfileSection) => void;
}) {
  const { user: currentUser } = useUser();
  const isGivingPrivate =
    currentUser?.authorProfile?.id === author.id && !summary.isFundingGivenPublic;
  const userId = author.userId;
  const shows = (section: ProfileSection) =>
    userId != null && sections.includes(section) && (tab === 'overview' || tab === section);

  const proposals = useFeedPages(
    { endpoint: 'funding_feed', createdBy: userId },
    shows('proposals')
  );
  const rfps = useFeedPages({ endpoint: 'grant_feed', createdBy: userId }, shows('rfps'));
  const funding = useAuthorFundingGiven(author.id, shows('funding'));
  const reviews = useActivityFeed({
    authorId: author.id,
    scope: 'peer_reviews',
    enabled: shows('reviews'),
  });
  const comments = useActivityFeed({
    authorId: author.id,
    scope: 'comments',
    enabled: shows('comments'),
  });

  const list = (section: ProfileSection, overview: boolean): ReactNode => {
    const limit = overview ? OVERVIEW_SHOWS[section] : undefined;
    switch (section) {
      case 'proposals':
        return (
          <>
            <ProposalGrid
              proposals={
                overview ? { ...proposals, entries: proposals.entries.slice(0, limit) } : proposals
              }
              page="profile"
              empty="No proposals yet."
            />
            {!overview && (
              <ShowMoreButton
                hasMore={proposals.hasMore}
                isLoadingMore={proposals.isLoadingMore}
                onClick={proposals.loadMore}
              />
            )}
          </>
        );
      case 'rfps':
        return (
          <>
            <OpenFundingGrid
              openFunding={{
                entries: overview ? rfps.entries.slice(0, limit) : rfps.entries,
                isLoading: rfps.isLoading,
              }}
              sort="newest"
              page="profile"
              empty="No RFPs yet."
              coversFirst={false}
            />
            {!overview && (
              <ShowMoreButton
                hasMore={rfps.hasMore}
                isLoadingMore={rfps.isLoadingMore}
                onClick={rfps.loadMore}
              />
            )}
          </>
        );
      case 'funding':
        return (
          <>
            {isGivingPrivate && <OnlyYouCanSeeThis />}
            <ProfileFundingList
              rows={overview ? funding.rows.slice(0, limit) : funding.rows}
              isLoading={funding.isLoading}
            />
            {!overview && (
              <ShowMoreButton
                hasMore={funding.hasMore}
                isLoadingMore={funding.isLoadingMore}
                onClick={funding.loadMore}
              />
            )}
          </>
        );
      case 'reviews':
      case 'comments': {
        const feed = section === 'reviews' ? reviews : comments;
        return (
          <>
            <ProfileCommentList
              author={author}
              entries={feed.entries}
              isLoading={feed.isLoading}
              limit={limit}
            />
            {!overview && (
              <ShowMoreButton
                hasMore={feed.hasMore}
                isLoadingMore={feed.isLoadingMore}
                onClick={feed.loadMore}
              />
            )}
          </>
        );
      }
    }
  };

  if (sections.length === 0) return <ProfileEmpty author={author} />;

  if (tab !== 'overview') {
    const section = tab as ProfileSection;
    return <section aria-label={HEADINGS[section]}>{list(section, false)}</section>;
  }

  // When the overview already holds all of it, say so, so a short page reads
  // as new rather than unfinished.
  const isLoading: Record<ProfileSection, boolean> = {
    proposals: proposals.isLoading,
    funding: funding.isLoading,
    rfps: rfps.isLoading,
    reviews: reviews.isLoading,
    comments: comments.isLoading,
  };
  const showsEverything = sections.every(
    (section) => !isLoading[section] && sectionCount(summary, section) <= OVERVIEW_SHOWS[section]
  );
  const name = nameToUse(author);

  return (
    <div className="flex flex-col">
      {sections.map((section, index) => {
        const count = sectionCount(summary, section);
        const hasMore = count > OVERVIEW_SHOWS[section];
        return (
          <section
            key={section}
            aria-labelledby={`profile-${section}`}
            className={cn(index > 0 && 'mt-7 border-t border-gray-100 pt-7')}
          >
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2
                id={`profile-${section}`}
                className="text-lg font-semibold tracking-tight text-navy tablet:!text-xl"
              >
                {HEADINGS[section]}
              </h2>
              {hasMore && (
                <button
                  type="button"
                  onClick={() => onOpen(section)}
                  className="group inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold text-primary-600"
                >
                  <span className="group-hover:underline">All {plural(count, NOUNS[section])}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
            {list(section, true)}
          </section>
        );
      })}
      {showsEverything && (
        <p className="mt-8 text-[13.5px] text-gray-400">
          That&apos;s everything so far.
          {name && author.createdDate && (
            <> {`${name} joined on ${formatDate(author.createdDate, 'MMM D, YYYY')}.`}</>
          )}
        </p>
      )}
    </div>
  );
}
