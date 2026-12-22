import { useState } from 'react';
import { Star } from 'lucide-react';

// Common ReviewStars component used by both overall and section ratings
export const ReviewStars = ({
  rating,
  onRatingChange,
  isRequired = false,
  isReadOnly = false,
  label = 'Overall rating:',
}: {
  rating: number;
  onRatingChange: (rating: number) => void;
  isRequired?: boolean;
  isReadOnly?: boolean;
  label?: string;
}) => {
  const [hoverRating, setHoverRating] = useState(0);

  return (
    <div className="flex items-center space-x-1">
      {label && <div className="text-sm text-gray-700 mr-2 flex items-center">{label}</div>}
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            disabled={isReadOnly}
            onClick={() => !isReadOnly && onRatingChange(star)}
            onMouseEnter={() => !isReadOnly && setHoverRating(star)}
            onMouseLeave={() => !isReadOnly && setHoverRating(0)}
            className={`${
              isReadOnly ? 'cursor-default' : 'cursor-pointer hover:text-yellow-500'
            } transition-colors ${
              star <= (hoverRating || rating) ? 'text-yellow-400' : 'text-gray-300'
            }`}
          >
            <Star className="h-5 w-5 fill-current" />
          </button>
        ))}
      </div>
    </div>
  );
};
