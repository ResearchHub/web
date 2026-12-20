'use client';

import { FC, useState } from 'react';
import Link from 'next/link';
import { ActivityCommentPanel } from '@/components/modals/ActivityCommentPanel';
import { AuthorBadge } from '@/components/ui/AuthorBadge';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useExchangeRate } from '@/contexts/ExchangeRateContext';
import { ActivityActionText } from './ActivityActionText';
import { ActivityAuthorSummary } from './ActivityAuthorSummary';
import { ActivityCardMenu } from './ActivityCardMenu';
import { ActivityCardShell } from './ActivityCardShell';
import { ACTIVITY_POST_SHELL_CLASS, ActivityPostLayout, PostTime } from './ActivityPostLayout';
import { ReviewScoreStars } from '../amounts/ReviewScoreStars';
import { ActivityWorkChip } from '../work/ActivityWorkChip';
import {
  getActivityActionLine,
  getActivityComment,
  getActivityHeaderMessage,
  getCommentExcerpt,
  getReviewScore,
  isDocumentPublication,
  withoutVerdictScore,
} from '../lib/activityDisplay.utils';
import {
  getActivityCta,
  getActivityWork,
  getWorkCoverPresentation,
  getWorkHrefForComment,
  shouldShowAuthorBadge,
} from '../lib/activityWork.utils';
import type { AuthorProfile } from '@/types/authorProfile';
import type { FeedEntry } from '@/types/feed';

const WORDS_CLASS =
  'mt-0.5 line-clamp-2 text-left text-[14.5px] leading-[21px] text-gray-800 transition-colors hover:text-gray-950';

interface ActivityPostProps {
  entry: FeedEntry;
  /** Author whose profile the post appears on. */
  profileAuthor?: AuthorProfile;
  /** How the work box shows its cover: across the top, or as a thumbnail beside the title. */
  workLayout?: 'cover' | 'thumbnail';
}

/**
 * One activity as a compact post: who did what and when on one line, their words
 * cut to two lines, and the work in a small box with the one thing to do about it.
 * A reply names whose words it answers in the byline rather than quoting them.
 */
export const ActivityPost: FC<ActivityPostProps> = ({
  entry,
  profileAuthor,
  workLayout = 'cover',
}) => {
  const work = getActivityWork(entry);
  const { showUSD } = useCurrencyPreference();
  const { exchangeRate } = useExchangeRate();
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  // The panel shows the post's own words, or the comment they reply to.
  const [panelShowsParent, setPanelShowsParent] = useState(false);

  if (!work) return null;

  const entryId = String(entry.id);
  const message = getActivityHeaderMessage(entry, profileAuthor);
  // A co-authored document is credited to all of its authors at once.
  const isCoAuthored = isDocumentPublication(entry) && (work.authors?.length ?? 0) > 1;
  const people = isCoAuthored && work.authors ? work.authors : [message.actor];
  const comment = getActivityComment(entry);
  const cover = getWorkCoverPresentation(entry, work, {
    showUSD,
    exchangeRate,
    isReview: comment?.kind === 'review',
  });
  // The feed lets an RFP's card speak for a comment on it, but on the person's
  // own profile their words are the point, so they always show.
  const showsWords = cover.showComment || Boolean(profileAuthor);
  const fullExcerpt = showsWords && comment ? getCommentExcerpt(comment) : '';
  // The stars say the score, so a review's words start after its heading's.
  const excerpt = comment?.kind === 'review' ? withoutVerdictScore(fullExcerpt) : fullExcerpt;
  // A review's stars sit with its words, so the byline drops them.
  const action = getActivityActionLine(entry, work);
  const line = action.value?.kind === 'score' ? { ...action, value: undefined } : action;
  const score = comment?.score ?? getReviewScore(entry);
  const cta = getActivityCta(entry, work);

  const openPanel = (showParent: boolean) => {
    setPanelShowsParent(showParent);
    setIsPanelOpen(true);
  };
  // Reviews and updates open in place; other words lead to their conversation.
  const opensInPanel = cta.kind === 'panel';
  const openComment = comment ? () => openPanel(false) : undefined;
  const openParent = comment?.parent ? () => openPanel(true) : undefined;
  const panelComment = panelShowsParent && comment?.parent ? comment.parent : comment;

  const words = excerpt && (
    <>
      {score != null && score > 0 && (
        <ReviewScoreStars score={score} size="sm" className="mr-1.5 align-[-2px]" />
      )}
      {excerpt}
    </>
  );

  return (
    <ActivityCardShell entryId={entryId} className={ACTIVITY_POST_SHELL_CLASS}>
      <ActivityPostLayout
        people={people}
        byline={
          <>
            <ActivityAuthorSummary authors={people} />
            {!isCoAuthored && shouldShowAuthorBadge(entry, message.actor.id) && (
              <AuthorBadge size="sm" className="ml-1 inline-flex align-[-3px]" />
            )}{' '}
            <ActivityActionText
              line={line}
              inline
              suffix={<PostTime timestamp={entry.timestamp} />}
            />
          </>
        }
        menu={<ActivityCardMenu work={work} hideableEntries={[entry]} />}
      >
        {words &&
          (opensInPanel && openComment ? (
            <button type="button" onClick={openComment} className={WORDS_CLASS}>
              {words}
            </button>
          ) : (
            <Link
              href={getWorkHrefForComment(work, comment?.threadKind ?? comment?.kind ?? 'comment')}
              className={WORDS_CLASS}
            >
              {words}
            </Link>
          ))}

        <ActivityWorkChip
          work={work}
          cover={cover}
          cta={cta}
          onOpenComment={openComment}
          layout={workLayout}
          className={words ? 'mt-2' : 'mt-1.5'}
        />
      </ActivityPostLayout>

      {panelComment && (
        <ActivityCommentPanel
          isOpen={isPanelOpen}
          onClose={() => setIsPanelOpen(false)}
          comment={panelComment}
          work={work}
          onOpenParent={panelShowsParent ? undefined : openParent}
        />
      )}
    </ActivityCardShell>
  );
};
