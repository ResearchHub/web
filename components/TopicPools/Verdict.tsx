import { Check, MessageSquareText, X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import type { QuestionReview, ReviewVerdict } from '@/types/topicPool';
import { cn } from '@/utils/styles';

const LOOK: Record<
  ReviewVerdict,
  { label: string; panel: string; ink: string; Icon: typeof Check }
> = {
  APPROVED: { label: 'Approved', panel: 'bg-emerald-50', ink: 'text-emerald-700', Icon: Check },
  NEEDS_REWORDING: {
    label: 'Needs rewording',
    panel: 'bg-amber-50',
    ink: 'text-amber-800',
    Icon: MessageSquareText,
  },
  DECLINED: { label: 'Can’t be tested', panel: 'bg-red-50', ink: 'text-red-700', Icon: X },
};

/** Who read the question before it could get pool money, what they decided, and why. */
export function Verdict({ review }: { readonly review: QuestionReview }) {
  const { label, panel, ink, Icon } = LOOK[review.verdict];
  return (
    <div className={cn('flex gap-4 rounded-2xl p-5', panel)}>
      <Avatar
        src={review.reviewer.profileImage}
        alt={review.reviewer.fullName}
        size={44}
        disableTooltip
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <p className="text-[15px] leading-5 text-gray-700">
            <b className="block text-[16px] font-semibold text-navy">{review.reviewer.fullName}</b>
            {[review.reviewer.headline, 'question reviewer'].filter(Boolean).join(', ')}
          </p>
          <span className={cn('flex items-center gap-1.5 text-[16px] font-semibold', ink)}>
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </span>
        </div>
        <p className="mt-2 text-[17px] leading-7 text-navy">{review.note}</p>
      </div>
    </div>
  );
}

/** The same in a few words, for a card: the reviewer's face with a check on it. */
export function ApprovedBy({ review }: { readonly review: QuestionReview }) {
  return (
    <>
      <span className="relative shrink-0">
        <Avatar
          src={review.reviewer.profileImage}
          alt={review.reviewer.fullName}
          size={28}
          disableTooltip
        />
        <span
          aria-hidden
          className="absolute -bottom-0.5 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-white"
        >
          <Check className="h-2.5 w-2.5" strokeWidth={4} />
        </span>
      </span>
      Approved by {review.reviewer.fullName}
    </>
  );
}
