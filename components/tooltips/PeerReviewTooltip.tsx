'use client';

import React from 'react';
import { countsTowardScore } from '@/components/work/lib/reviewScore';
import { Sparkles, Star } from 'lucide-react';
import { Review } from '@/types/feed';
import { Avatar } from '@/components/ui/Avatar';
import Link from 'next/link';
import { formatReviewScore } from '@/utils/number';

interface PeerReviewTooltipProps {
  reviews: Review[];
  averageScore: number;
  href?: string;
}

const MAX_VISIBLE_REVIEWERS = 3;

/** The account that posts the AI's peer reviews. */
const AI_REVIEW_USER_ID = process.env.NEXT_PUBLIC_AI_REVIEW_USER_ID;

/** A review by the AI reviewer rather than a person. */
const isAiReview = (review: Review) =>
  Boolean(AI_REVIEW_USER_ID) && String(review.author.user?.id ?? '') === AI_REVIEW_USER_ID;

/**
 * The reviews behind a score, the ones it averages: each reviewer's face, name
 * and score, a person's headline under their name and "AI peer review" under
 * the AI's, then a link to all the reviews.
 */
export function PeerReviewTooltip({ reviews, averageScore, href }: PeerReviewTooltipProps) {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const assessedReviews = reviews.filter(countsTowardScore);
  const visibleReviews = assessedReviews.slice(0, MAX_VISIBLE_REVIEWERS);
  const reviewsHref = href ? (href.endsWith('/reviews') ? href : `${href}/reviews`) : undefined;

  return (
    <div className="space-y-3 text-left" onClick={handleClick}>
      {/* Header with average score */}
      <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
        <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
        <span className="font-semibold text-gray-900">Peer Reviews</span>
        <span className="ml-auto text-lg font-bold text-amber-600">
          {formatReviewScore(averageScore)}
        </span>
      </div>

      {/* Reviewers list - show max 3 */}
      <div className="space-y-2">
        {visibleReviews.map((review) => {
          const ai = isAiReview(review);
          return (
            <div key={review.id} className="flex items-center gap-3">
              {/* The AI's face is not a profile to open. */}
              <Avatar
                src={review.author.profileImage}
                alt={review.author.fullName}
                size="sm"
                authorId={ai ? undefined : review.author.id}
                disableTooltip={true}
              />
              <div className="flex-1 min-w-0 text-left">
                <p className="text-sm font-medium text-gray-900 truncate text-left">
                  {review.author.fullName}
                </p>
                {ai ? (
                  <p className="flex items-center gap-1 text-xs font-medium text-violet-600">
                    <Sparkles className="h-3 w-3 shrink-0" aria-hidden />
                    AI peer review
                  </p>
                ) : (
                  review.author.headline && (
                    <p className="text-xs text-gray-500 truncate text-left">
                      {review.author.headline}
                    </p>
                  )
                )}
              </div>
              <div className="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-full flex-shrink-0">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                <span className="text-sm font-semibold text-amber-700">
                  {formatReviewScore(review.score)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* CTA */}
      <div className="pt-2 border-t border-gray-200 text-center">
        {reviewsHref ? (
          <Link
            href={reviewsHref}
            className="text-sm text-primary-600 hover:text-primary-700 cursor-pointer font-medium"
          >
            View all reviews
          </Link>
        ) : (
          <p className="text-sm text-primary-600 hover:text-primary-700 cursor-pointer font-medium">
            View all reviews
          </p>
        )}
      </div>
    </div>
  );
}
