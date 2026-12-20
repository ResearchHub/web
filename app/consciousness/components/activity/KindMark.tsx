import { CircleDollarSign, FileText, MessageCircle, Star } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/utils/styles';
import type { ActivityKind, ActivityView } from './activityKind';

interface Mark {
  icon: typeof FileText;
  cls: string;
}

const KIND_MARK: Record<Exclude<ActivityKind, 'other'>, Mark> = {
  money: { icon: CircleDollarSign, cls: 'bg-[var(--o-gold)] text-white' },
  proposal: { icon: FileText, cls: 'bg-[var(--o-ice)] text-white' },
  discussion: { icon: MessageCircle, cls: 'bg-[var(--o-text)] text-[var(--o-ink)]' },
};

const REVIEW_MARK: Mark = {
  icon: Star,
  cls: 'bg-[var(--o-accent)] text-[var(--o-text)] [&>svg]:fill-current',
};

/** The small mark at a face's corner saying what kind of thing happened; the face's box is `relative`. */
export function KindMark({ view, small = false }: { view: ActivityView; small?: boolean }) {
  const mark = view.isReview ? REVIEW_MARK : view.kind === 'other' ? null : KIND_MARK[view.kind];
  if (!mark) return null;
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none absolute -bottom-1 -right-1 flex items-center justify-center rounded-full ring-2 ring-[var(--o-ink)]',
        small ? 'h-4 w-4' : 'h-[18px] w-[18px]',
        mark.cls
      )}
    >
      <mark.icon className={small ? 'h-2.5 w-2.5' : 'h-[11px] w-[11px]'} strokeWidth={2.4} />
    </span>
  );
}

/** A face with its mark. */
export function KindAvatar({ view, size = 34 }: { view: ActivityView; size?: number }) {
  return (
    <span className="relative flex shrink-0">
      <Avatar src={view.actorImage} alt={view.actorName} size={size} disableTooltip />
      <KindMark view={view} />
    </span>
  );
}
