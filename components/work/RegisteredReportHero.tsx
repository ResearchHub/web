'use client';

import Link from 'next/link';
import { ArrowUpRight, Star } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { AuthorList } from '@/components/ui/AuthorList';
import { ReportStageBadge } from '@/components/work/ReportStageBadge';
import { WorkHeader } from '@/components/work/WorkHeader/WorkHeader';
import { WorkHero } from '@/components/work/WorkHero';
import { BYLINE_CHIP_CLASS, BYLINE_LINK_CHIP_CLASS } from '@/components/work/lib/bylineChip';
import { splitReportStage } from '@/components/work/lib/reportStage';
import { countsTowardScore } from '@/components/work/lib/reviewScore';
import { toAuthorListAuthors } from '@/components/work/lib/workAuthors';
import type { WorkMetadata } from '@/services/metadata.service';
import type { RegisteredReportWork } from '@/types/registeredReport';
import type { PeerReview } from '@/types/work';
import { formatTimestamp } from '@/utils/date';
import { formatReviewScore } from '@/utils/number';
import { pluralizeSuffix } from '@/utils/stringUtils';
import { cn } from '@/utils/styles';

interface RegisteredReportHeroProps {
  work: RegisteredReportWork;
  metadata: WorkMetadata;
  /** The funded proposal's assessed reviews. */
  peerReviews: PeerReview[];
  /** The Reviews tab, when the reader can open the proposal. */
  reviewsUrl?: string;
  /** The funded proposal, when the reader can open it. */
  proposalUrl?: string | null;
}

/** The average of the reviews that count, or undefined while none does. */
function averageScore(scored: PeerReview[]): number | undefined {
  if (scored.length === 0) return undefined;
  return scored.reduce((total, review) => total + review.score, 0) / scored.length;
}

/**
 * A registered report's hero across the page, as a proposal's (WorkHero): its
 * stage as a blue tag and the journal it is in over the title, which drops the
 * "(Stage 1 Registered Report)" the tag already says; who wrote it; and chips for its review
 * score, which opens the Reviews tab, when it was published, the funded
 * proposal it came from and its DOI.
 */
export function RegisteredReportHero({
  work,
  metadata,
  peerReviews,
  reviewsUrl,
  proposalUrl,
}: Readonly<RegisteredReportHeroProps>) {
  const { title, stage } = splitReportStage(work.title);
  const lead = work.authors[0]?.authorProfile;
  const scored = peerReviews.filter(countsTowardScore);
  const score = averageScore(scored);
  const reviewCount = scored.length;
  const publishedDate = work.publishedDate || work.createdDate;

  const scoreChip =
    score !== undefined ? (
      <>
        <Star className="h-3 w-3 fill-current" aria-hidden="true" />
        {formatReviewScore(score)}
        {reviewCount > 0 && ` · ${reviewCount} review${pluralizeSuffix(reviewCount)}`}
      </>
    ) : null;
  const scoreChipClass = cn(BYLINE_CHIP_CLASS, 'bg-amber-100 font-semibold text-amber-800');

  const byline = (
    <div className="mt-3">
      {lead && (
        <div className="flex items-center gap-3">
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
        {scoreChip &&
          (reviewsUrl ? (
            <Link
              href={reviewsUrl}
              scroll={false}
              className={cn(scoreChipClass, 'transition-colors hover:bg-amber-200')}
            >
              {scoreChip}
            </Link>
          ) : (
            <span className={scoreChipClass}>{scoreChip}</span>
          ))}
        {publishedDate && (
          // Formatted in the server's time zone first; the browser's can read a day apart.
          <span suppressHydrationWarning className={BYLINE_CHIP_CLASS}>
            Published {formatTimestamp(publishedDate, false)}
          </span>
        )}
        {proposalUrl && (
          <Link href={proposalUrl} className={BYLINE_LINK_CHIP_CLASS}>
            Funded proposal
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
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

  return (
    <section aria-label="Registered report">
      <WorkHeader
        work={work}
        metadata={metadata}
        hideInsightsButton
        renderHeader={({ actions, badges }) => (
          <WorkHero
            lead={
              <>
                <ReportStageBadge stage={stage} className="lg:my-1" />
                <Link
                  href="/journal"
                  className="text-[13.5px] font-medium leading-5 text-gray-900 underline decoration-gray-300 decoration-dotted underline-offset-[3px] hover:text-primary-700 hover:decoration-primary-400"
                >
                  ResearchHub Journal
                </Link>
              </>
            }
            badges={badges}
            actions={actions}
            title={title}
            byline={byline}
            image={work.image}
            imageAlt={title}
          />
        )}
      />
    </section>
  );
}
