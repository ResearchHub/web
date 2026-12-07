'use client';

import { FC } from 'react';
import { Star } from 'lucide-react';
import { formatReviewScore } from '@/utils/number';
import { cn } from '@/utils/styles';

interface ReviewScoreStarsProps {
  score: number;
  size?: 'sm' | 'md';
  /** One filled star and the score, e.g. "4.0" or "3.25", where five is too much. */
  compact?: boolean;
  className?: string;
}

const SIZES = {
  sm: 13,
  md: 14,
} as const;

/** Five-star score display; filled up to the rounded score. */
export const ReviewScoreStars: FC<ReviewScoreStarsProps> = ({
  score,
  size = 'sm',
  compact = false,
  className,
}) => {
  const rounded = Math.round(score);

  if (compact) {
    return (
      <span
        className={cn('inline-flex items-center gap-0.5 font-semibold text-gray-700', className)}
        aria-label={`Score: ${formatReviewScore(score)} out of 5`}
      >
        <Star size={SIZES[size]} className="fill-amber-400 text-amber-400" aria-hidden />
        {formatReviewScore(score)}
      </span>
    );
  }

  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      aria-label={`Score: ${score.toFixed(1)} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={SIZES[size]}
          className={cn(
            i <= rounded ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-200'
          )}
        />
      ))}
    </span>
  );
};
