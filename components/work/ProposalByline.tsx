'use client';

import { Lock, Star } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { AuthorList } from '@/components/ui/AuthorList';
import { useProposalDiscussion } from '@/components/work/ProposalActivity/ProposalDiscussion';
import { BYLINE_CHIP_CLASS, BYLINE_LINK_CHIP_CLASS } from '@/components/work/lib/bylineChip';
import {
  getAssessedReviewScore,
  isAiScore,
  splitReviewsByAssessment,
} from '@/components/work/lib/reviewScore';
import { NonprofitSection } from '@/components/work/components/NonprofitSection';
import { toAuthorListAuthors } from '@/components/work/lib/workAuthors';
import type { WorkMetadata } from '@/services/metadata.service';
import type { Work } from '@/types/work';
import { formatTimestamp } from '@/utils/date';
import { formatReviewScore } from '@/utils/number';
import { pluralizeSuffix } from '@/utils/stringUtils';
import { cn } from '@/utils/styles';

/**
 * Under a proposal's title: who proposes it, with the lead author's face, then
 * chips for the nonprofit the money goes to, its review score, which opens
 * the reviews, when it was posted, whether it went in privately, and its DOI.
 */
export function ProposalByline({
  work,
  metadata,
  inHero = false,
  className,
}: {
  work: Work;
  metadata: WorkMetadata;
  /**
   * In the hero across the page (ProposalHero). The column's own byline shows
   * on phones only, where there is no hero.
   */
  inHero?: boolean;
  className?: string;
}) {
  const { openDiscussion } = useProposalDiscussion();

  const lead = work.authors[0]?.authorProfile;
  // Only assessed reviews count; pending ones wait on the Reviews tab.
  const reviewScore = getAssessedReviewScore(work);
  const reviewCount = splitReviewsByAssessment(work).assessed.length;
  const showsAiScore = isAiScore(work);
  const postedDate = work.publishedDate || work.createdDate;

  return (
    <div className={cn('mt-4', !inHero && 'tablet:hidden', className)}>
      {lead && (
        <div className="flex items-center gap-3">
          {/* The tooltip and link around the avatar are the flex item, and they
              shrink under a long headline unless held to the avatar's width. */}
          <div className="shrink-0">
            <Avatar src={lead.profileImage} alt={lead.fullName} size="md" authorId={lead.id} />
          </div>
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
        {/* Where the money goes, when a nonprofit receives it; opens its details. */}
        {metadata.fundraising && <NonprofitSection fundraiseId={metadata.fundraising.id} asChip />}
        {reviewScore !== undefined && (
          <button
            type="button"
            onClick={() => openDiscussion({ kind: 'review' })}
            className={cn(
              BYLINE_CHIP_CLASS,
              'bg-amber-100 font-semibold text-amber-800 hover:bg-amber-200'
            )}
          >
            <Star className="h-3 w-3 fill-current" aria-hidden="true" />
            {formatReviewScore(reviewScore)}
            {/* Shorter on phones, so the chips keep to one line. */}
            {showsAiScore && <span className="font-medium">AI score</span>}
            {!showsAiScore && reviewCount > 0 && (
              <>
                <span className="tablet:hidden"> ({reviewCount})</span>
                <span className="hidden tablet:inline">
                  {` · ${reviewCount} review${pluralizeSuffix(reviewCount)}`}
                </span>
              </>
            )}
          </button>
        )}
        {postedDate && (
          // Formatted in the server's time zone first; the browser's can read a day apart.
          <span suppressHydrationWarning className={BYLINE_CHIP_CLASS}>
            <span className="hidden tablet:inline">Posted </span>
            {formatTimestamp(postedDate, false)}
          </span>
        )}
        {work.isPublic === false && (
          <span className={BYLINE_CHIP_CLASS}>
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
