'use client';

import { ArrowRight } from 'lucide-react';
import { CommentReadOnly } from '@/components/Comment/CommentReadOnly';
import type { Comment } from '@/types/comment';
import type { Work } from '@/types/work';
import { formatTimestamp } from '@/utils/date';
import { useWorkTab } from './WorkHeader/WorkTabContext';
import { useShowProposalTab } from './lib/workTabs';

/**
 * After the proposal, on its tab: the authors' newest updates, which the
 * layout already loaded, and a link to the rest on the Updates tab.
 */
export function ProposalLatestUpdates({
  work,
  updates,
  updatesCount = 0,
}: {
  work: Work;
  /** The newest few of the authors' updates. */
  updates: Comment[];
  updatesCount?: number;
}) {
  const { activeTab } = useWorkTab();
  const showTab = useShowProposalTab(work);
  if (activeTab !== 'paper' || updates.length === 0) return null;

  return (
    <section aria-label="Updates" className="mt-10 border-t border-gray-200 pt-8">
      <h2 className="text-2xl font-semibold tracking-tight text-gray-900">Updates</h2>
      <ul className="mt-4 divide-y divide-gray-100">
        {updates.map((update) => (
          <li key={update.id} className="py-5 first:pt-1">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-gray-500">
              <span suppressHydrationWarning>{formatTimestamp(update.createdDate, false)}</span>
              {update.createdBy?.authorProfile?.fullName && (
                <span className="font-normal">· {update.createdBy.authorProfile.fullName}</span>
              )}
            </p>
            <div className="mt-2 text-[15px] leading-relaxed text-gray-800">
              <CommentReadOnly
                content={update.content}
                contentFormat={update.contentFormat}
                maxLength={360}
                showReadMoreButton
              />
            </div>
          </li>
        ))}
      </ul>
      {updatesCount > updates.length && (
        <button
          type="button"
          onClick={() => showTab('updates')}
          className="group mt-1 inline-flex items-center gap-1 text-[14px] font-semibold text-primary-700 hover:text-primary-800"
        >
          See all {updatesCount} updates
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      )}
    </section>
  );
}
