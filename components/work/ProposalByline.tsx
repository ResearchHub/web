'use client';

import Link from 'next/link';
import { Lock, Star, Trophy } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { AuthorList } from '@/components/ui/AuthorList';
import { isAwaitingAward, isAwardMechanism } from '@/components/Funding/lib/fundingMechanism';
import { useShowProposalTab } from '@/components/work/lib/workTabs';
import { useWorkTab } from '@/components/work/WorkHeader/WorkTabContext';
import {
  BYLINE_BOX_CLASS,
  BYLINE_CHIP_CLASS,
  BYLINE_LINK_CHIP_CLASS,
} from '@/components/work/lib/bylineChip';
import { getLinkedGrantLink } from '@/components/work/lib/linkedGrant';
import { getWorkReviewScore } from '@/components/work/lib/reviewScore';
import { toAuthorListAuthors } from '@/components/work/lib/workAuthors';
import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';
import { formatCurrency } from '@/utils/currency';
import { formatTimestamp } from '@/utils/date';
import { pluralizeSuffix } from '@/utils/stringUtils';
import { cn } from '@/utils/styles';

/**
 * Over a proposal's Proposal tab: who proposes it, with the lead author's
 * face, then chips for its review score, when it was posted, the RFP it
 * answers (below lg, where the sidebar is hidden), whether it went in
 * privately, and its DOI. The other tabs open straight on their content.
 */
export function ProposalByline({ work, metadata }: { work: Work; metadata: WorkMetadata }) {
  const showTab = useShowProposalTab(work);
  const { activeTab } = useWorkTab();

  const lead = work.authors[0]?.authorProfile;
  const reviewScore = getWorkReviewScore(work, metadata);
  const reviewCount = work.peerReviews?.length ?? 0;
  const postedDate = work.publishedDate || work.createdDate;

  const { title: grantTitle, href: grantHref } = getLinkedGrantLink(work);

  if (activeTab !== 'paper') return null;

  return (
    <div className={BYLINE_BOX_CLASS}>
      {lead && (
        <div className="flex items-center gap-3">
          <Avatar src={lead.profileImage} alt={lead.fullName} size="md" authorId={lead.id} />
          <div className="min-w-0">
            <AuthorList
              authors={toAuthorListAuthors(work.authors)}
              size="base"
              className="font-semibold text-gray-900"
              delimiterClassName="text-gray-400"
              delimiter="·"
              showAbbreviatedInMobile
              mobileExpandable
            />
            {/* One author's headline; with co-authors it would read as theirs too. */}
            {work.authors.length === 1 && lead.headline && (
              <p className="truncate text-[13px] text-gray-500">{lead.headline}</p>
            )}
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {work.linkedGrant &&
          isAwardMechanism(work.linkedGrant.fundingMechanism) &&
          isAwaitingAward(metadata.fundraising) && (
            <span className={cn(BYLINE_CHIP_CLASS, 'bg-navy font-semibold text-white')}>
              <Trophy className="h-3 w-3" aria-hidden="true" />
              <span>Competing for the</span>
              <span className="font-mono">
                {formatCurrency({
                  amount: work.linkedGrant.fundingAmount,
                  showUSD: true,
                  exchangeRate: 1,
                  skipConversion: true,
                })}
              </span>
              <span>prize</span>
            </span>
          )}
        {reviewScore !== undefined && (
          <button
            type="button"
            onClick={() => showTab('reviews')}
            className={cn(
              BYLINE_CHIP_CLASS,
              'bg-amber-100 font-semibold text-amber-800 hover:bg-amber-200'
            )}
          >
            <Star className="h-3 w-3 fill-current" aria-hidden="true" />
            {reviewScore.toFixed(1)}
            {reviewCount > 0 && ` · ${reviewCount} review${pluralizeSuffix(reviewCount)}`}
          </button>
        )}
        {postedDate && (
          // Formatted in the server's time zone first; the browser's can read a day apart.
          <span suppressHydrationWarning className={BYLINE_CHIP_CLASS}>
            Posted {formatTimestamp(postedDate, false)}
          </span>
        )}
        {/* From lg up the sidebar's RFP card names it; below, the sidebar is hidden. */}
        {grantTitle &&
          (grantHref ? (
            <Link href={grantHref} className={cn(BYLINE_LINK_CHIP_CLASS, 'lg:hidden')}>
              <span className="truncate">{grantTitle}</span>
            </Link>
          ) : (
            <span className={cn(BYLINE_CHIP_CLASS, 'lg:hidden')}>
              <span className="truncate">{grantTitle}</span>
            </span>
          ))}
        {work.isPublic === false && (
          <span className={cn(BYLINE_CHIP_CLASS, 'bg-amber-50 text-amber-800')}>
            <Lock className="h-3 w-3" aria-hidden="true" />
            Submitted privately
          </span>
        )}
        {work.doi && (
          <a
            href={`https://doi.org/${work.doi}`}
            target="_blank"
            rel="noopener noreferrer"
            className={BYLINE_LINK_CHIP_CLASS}
          >
            DOI
          </a>
        )}
      </div>
    </div>
  );
}
