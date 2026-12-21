import { formatUsd } from '@/components/RfpLanding/liveRfp';
import { cn } from '@/utils/styles';
import { raisedPercent, type Raise, type RfpView } from '../data/rfp';

/**
 * A raise's progress. With `phases`, as in the hero's box, it is one track
 * in two parts with the phases named under it: the first fills as money
 * comes in, the second (what the money then pays for) waits, hatched.
 * Without, as in the bar at the bottom, it is the raise alone, toward the
 * goal.
 */
export function Track({
  rfp,
  raise,
  phases = false,
  className,
}: {
  rfp: RfpView;
  raise: Raise;
  phases?: boolean;
  className?: string;
}) {
  const pct = raisedPercent(rfp, raise);
  const raised = `${Math.round(pct)}% of ${formatUsd(raise.goalUsd)} raised`;
  return (
    <div className={className}>
      <div
        role="img"
        aria-label={
          phases
            ? `Phase 1 of 2: ${raised}. Phase 2, ${raise.phaseTwo.toLowerCase()}, follows.`
            : raised
        }
        className="flex gap-1.5"
      >
        <div
          className={cn(
            'flex-[3] overflow-hidden bg-[rgb(var(--gx-text-rgb)/0.12)]',
            phases ? 'h-2 rounded-l-full' : 'h-1.5 rounded-full'
          )}
        >
          <span
            className="block h-full rounded-full bg-[var(--gx-mark)]"
            style={{ width: `${pct > 0 ? Math.max(pct, 1.5) : 0}%` }}
          />
        </div>
        {phases && <div className="gx-track-wait h-2 flex-[2] rounded-r-full" />}
      </div>
      {phases && (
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
