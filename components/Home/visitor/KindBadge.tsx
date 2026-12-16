import { cn } from '@/utils/styles';
import { RFP_KINDS, type RfpKind } from './content';

/**
 * Which of the two kinds an RFP is, wherever one is shown: an open call,
 * which funds proposals, or a prize, which pays the best results. The same
 * icon and word as the choice on a funder's Plan step. A prize is filled; an
 * open call is outlined.
 */
export function KindBadge({
  kind,
  onDark = false,
  className,
}: {
  readonly kind: RfpKind;
  /** On a cover or a colour rather than on white. */
  readonly onDark?: boolean;
  readonly className?: string;
}) {
  const { label, icon: Icon } = RFP_KINDS.find(({ id }) => id === kind) ?? RFP_KINDS[0];
  const prize = kind === 'prize';
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 px-1.5 py-px align-middle text-[11px] font-semibold uppercase leading-[1.5] tracking-[0.06em]',
        prize
          ? onDark
            ? 'bg-white text-navy'
            : 'bg-navy text-white'
          : onDark
            ? 'text-white ring-1 ring-inset ring-white'
            : 'bg-white text-navy ring-1 ring-inset ring-navy',
        className
      )}
    >
      {Icon && <Icon aria-hidden className="h-3 w-3" strokeWidth={2.25} />}
      {label}
    </span>
  );
}
