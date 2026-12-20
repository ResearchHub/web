import { ArrowRight } from 'lucide-react';
import { TIMELINE } from '../../data/content';
import { Sequence, TimelineScroller } from '../Motion';
import { MomentRow } from './MomentRow';

/** Moments with a photo of their author; those without are left out (Kobe, 2026-11-17). */
const MOMENTS = TIMELINE.filter((m) => m.person.photo);

/**
 * Consciousness science so far, oldest on the left, newest on the right:
 * one sideways row with round arrows on its edges and the year reached large
 * behind it (picked 2026-12-15 over a pinned, a vertical and a lanes
 * layout). Phones say to swipe under the title; larger screens say nothing
 * there, the arrows show it.
 */
export function Timeline() {
  const first = MOMENTS[0].year;
  const last = MOMENTS[MOMENTS.length - 1].year;
  return (
    <section aria-labelledby="timeline-title" className="o-rule border-t py-24 tablet:py-32">
      <Sequence>
        <TimelineScroller
          header={
            <h2
              id="timeline-title"
              className="o-reveal o-serif max-w-[16em] text-[clamp(32px,4vw,56px)] leading-[1.06]"
            >
              Consciousness science, so far
            </h2>
          }
          hint={
            <p className="mt-4 flex items-center gap-2 text-[13px] text-[var(--o-mute)] tablet:hidden">
              Swipe through time, {first} to {last}
              <ArrowRight aria-hidden className="o-hint-arrow h-3.5 w-3.5" />
            </p>
          }
        >
          <div className="o-tl-pad w-max pb-2">
            <MomentRow moments={MOMENTS} />
          </div>
        </TimelineScroller>
      </Sequence>
    </section>
  );
}
