import { formatUsd } from '@/components/RfpLanding/liveRfp';
import { cn } from '@/utils/styles';
import { raisedPercent, type Raise, type RfpView } from '../data/rfp';

/**
 * A raise's progress, as one track in two parts: the first fills as money
 * comes in, the second (what the money then pays for) waits, hatched.
 * `labels` names the two phases under it, as in the hero's box; the bar at
 * the bottom shows the track alone.
 */
export function Track({
  rfp,
  raise,
  labels = false,
  className,
}: {
  rfp: RfpView;
  raise: Raise;
  labels?: boolean;
  className?: string;
}) {
  const pct = raisedPercent(rfp, raise);
  return (
    <div className={className}>
      <div
        role="img"
        aria-label={`Phase 1 of 2: ${Math.round(pct)}% of ${formatUsd(raise.goalUsd)} raised. Phase 2, ${raise.phaseTwo.toLowerCase()}, follows.`}
        className="flex gap-1.5"
      >
        <div
          className={cn(
            'flex-[3] overflow-hidden rounded-l-full bg-[rgb(var(--gx-text-rgb)/0.12)]',
            labels ? 'h-2' : 'h-1.5'
          )}
        >
          <span
            className="block h-full rounded-full bg-[var(--gx-mark)]"
            style={{ width: `${pct > 0 ? Math.max(pct, 1.5) : 0}%` }}
          />
        </div>
        <div className={cn('gx-track-wait flex-[2] rounded-r-full', labels ? 'h-2' : 'h-1.5')} />
      </div>
      {labels && (
        <div className="mt-2.5 flex flex-wrap gap-x-1.5 gap-y-1 whitespace-nowrap text-[12.5px] font-semibold leading-snug">
          <p className="flex flex-[3] items-center gap-2 text-[var(--gx-text)]">
            <span aria-hidden className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="gx-live-ring absolute inset-0 rounded-full bg-[var(--gx-mark)]" />
              <span className="relative h-2.5 w-2.5 rounded-full bg-[var(--gx-mark)]" />
            </span>
            Phase 1 - Raising
          </p>
          <p className="flex flex-[2] items-center gap-2 text-[var(--gx-mute)]">
            <span
              aria-hidden
              className="h-2.5 w-2.5 shrink-0 rounded-full ring-[1.5px] ring-inset ring-current"
            />
            Phase 2 - {raise.phaseTwo}
          </p>
        </div>
      )}
    </div>
  );
}
