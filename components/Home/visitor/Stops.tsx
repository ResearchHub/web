import { STEP_COUNT } from './content';
import { restAt } from './useSteps';

/**
 * A place for each step where a swipe or a key has to come to rest going down,
 * so none is skipped. Going up, `useSteps` turns them off.
 */
export function Stops() {
  return Array.from({ length: STEP_COUNT }, (_, step) => (
    <span
      key={step}
      aria-hidden
      style={{ top: restAt(step) }}
      className="pointer-events-none absolute left-0 h-px w-px snap-start snap-always"
    />
  ));
}
