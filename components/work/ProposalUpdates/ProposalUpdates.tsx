'use client';

import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CommentEditor } from '@/components/Comment/CommentEditor';
import { useAuthorPostComposer } from '@/components/Comment/components/useAuthorPostComposer';
import { Avatar } from '@/components/ui/Avatar';
import { useProposalDiscussion } from '@/components/work/ProposalActivity/ProposalDiscussion';
import { useWorkTab } from '@/components/work/WorkHeader/WorkTabContext';
import { isWorkAuthor } from '@/components/work/lib/workAuthors';
import { useUser } from '@/contexts/UserContext';
import type { Comment } from '@/types/comment';
import type { Fundraise } from '@/types/funding';
import type { Work } from '@/types/work';
import { formatDate, isWithinDays } from '@/utils/date';
import { isPubliclyShareable } from '@/utils/share';
import { cn } from '@/utils/styles';
import { buildWorkUrl } from '@/utils/url';
import { AskForUpdateCard } from './AskForUpdateCard';
import { UpdateCard } from './UpdateCard';

/** Cards side by side from tablet up. A phone's row, which swipes, holds one more. */
const COLUMNS = 3;

/** An author who has just posted isn't asked again for this long. */
const QUIET_DAYS = 14;

/** "What's new since Aug 7?", with the year once it isn't this one. */
function updateQuestion(lastUpdate: Comment | undefined): string {
  if (!lastUpdate) return 'Share your first update';
  const isThisYear = new Date(lastUpdate.createdDate).getFullYear() === new Date().getFullYear();
  return `What’s new since ${formatDate(lastUpdate.createdDate, isThisYear ? 'MMM D' : 'MMM D, YYYY')}?`;
}

/**
 * Over the proposal, on its tab: the authors' newest updates as a row of cards,
 * which the layout already loaded, each opening on the Updates tab. An author
 * who has been quiet finds a card of their own first in the row, asking what is
 * new; its composer opens in place of the row.
 */
export function ProposalUpdates({
  work,
  fundraise,
  updates: loadedUpdates,
}: {
  work: Work;
  fundraise?: Fundraise;
  /** All of the authors' updates, newest first. */
  updates: Comment[];
}) {
  const { activeTab } = useWorkTab();
  const { openDiscussion } = useProposalDiscussion();
  const { user } = useUser();

  // Shown at once; the page's own data brings it on the refresh that follows.
  const [posted, setPosted] = useState<Comment | null>(null);
  const updates = useMemo(
    () =>
      posted && !loadedUpdates.some(({ id }) => id === posted.id)
        ? [posted, ...loadedUpdates]
        : loadedUpdates,
    [posted, loadedUpdates]
  );
  const composer = useAuthorPostComposer({
    documentId: work.id,
    contentType: work.contentType,
    onPosted: setPosted,
  });

  const lastUpdate = updates.at(0);
  const isCreator = user != null && work.createdByUserId === user.id;
  const isAuthor = isCreator || isWorkAuthor(work.authors, user?.authorProfile?.id);
  const isAsking =
    isAuthor &&
    isPubliclyShareable(work) &&
    // Closed without paying out: there is no funded work to report on.
    fundraise?.status !== 'CLOSED' &&
    !(lastUpdate && isWithinDays(lastUpdate.createdDate, QUIET_DAYS));

  // On the Activity tab, a phone's own, wider screens show the proposal.
  const isOnProposal = activeTab === 'paper' || activeTab === 'activity';
  if (!isOnProposal || (updates.length === 0 && !isAsking)) return null;

  const question = updateQuestion(lastUpdate);
  const cards = updates.slice(0, isAsking ? COLUMNS : COLUMNS + 1);
  const cardCount = cards.length + (isAsking ? 1 : 0);
  const isAlone = cardCount === 1;
  const hasMore = updates.length > (isAsking ? COLUMNS - 1 : COLUMNS);
  const cellClass = cn(!isAlone && 'w-[272px] shrink-0 snap-start tablet:!w-auto');

  return (
    <section
      aria-label="Updates"
      className={cn('mt-6', activeTab === 'activity' && 'hidden lg:block')}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-baseline gap-2 text-xl font-semibold tracking-tight text-gray-900">
          Updates
          {updates.length > 1 && (
            <span className="text-sm font-medium tracking-normal text-gray-500">
              {updates.length}
            </span>
          )}
        </h2>
        {hasMore && (
          <button
            type="button"
            onClick={() => openDiscussion({ kind: 'update' })}
            className="group inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:text-primary-800"
          >
            See all
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        )}
      </div>

      {composer.isOpen ? (
        <div className="mt-3.5">
          <CommentEditor
            autoFocus
            isSimple
            commentType="AUTHOR_UPDATE"
            storageKey={`author-post-composer-${work.id}`}
            header={
              <div className="flex items-center gap-2.5 px-4 pt-4 text-sm font-semibold text-gray-900">
                <Avatar
                  src={user?.authorProfile?.profileImage}
                  alt={user?.fullName || 'You'}
                  size="sm"
                  disableTooltip
                />
                {question}
              </div>
            }
            placeholder="A result, a photo from the lab, a delay, what’s next…"
            submitLabel="Post"
            className="rounded-xl border-primary-500 ring-[3px] ring-primary-100 focus-within:border-primary-500 focus-within:ring-primary-100"
            onSubmit={composer.onSubmit}
            onCancel={composer.onClose}
          />
        </div>
      ) : (
        <ul
          // The author's card joins once their account has loaded. A phone's row
          // would stay snapped to the update it was on, leaving the card off
          // screen: a new row starts at its beginning.
          key={isAsking ? 'asking' : 'updates'}
          className={cn(
            'mt-3.5',
            !isAlone && [
              // Swipes on a phone, to the screen's edges.
              'scrollbar-hide -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4',
              'tablet:!mx-0 tablet:!grid tablet:!gap-3 tablet:!overflow-visible tablet:!px-0',
              cardCount === 2 ? 'tablet:!grid-cols-2' : 'tablet:!grid-cols-3',
            ]
          )}
        >
          {isAsking && (
            <li className={cellClass}>
              <AskForUpdateCard
                question={question}
                isEmailed={isCreator}
                isAlone={isAlone}
                onAnswer={composer.open}
              />
            </li>
          )}
          {cards.map((update, index) => (
            <li
              key={update.id}
              className={cn(cellClass, index + (isAsking ? 1 : 0) >= COLUMNS && 'tablet:!hidden')}
            >
              <UpdateCard
                update={update}
                href={`${buildWorkUrl({
                  id: work.id,
                  slug: work.slug,
                  contentType: work.contentType,
                  tab: 'updates',
                })}#comment-${update.id}`}
                onOpen={() => openDiscussion({ kind: 'update', commentId: update.id })}
                isAlone={isAlone}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
