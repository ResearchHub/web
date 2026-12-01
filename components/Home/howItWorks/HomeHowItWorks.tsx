import { ChevronRight } from 'lucide-react';
import { cn } from '@/utils/styles';
import { HOME_STEPS, HOME_STEPS_TITLE } from '../homeCopy';
import { HOME_COLUMN_LABEL } from '../homeLayout';
import { STEP_ART } from './StepArt';

/** The round plate behind each step's drawing. */
const PLATE =
  'flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-50 p-1.5 ring-1 ring-inset ring-primary-100';

/**
 * The ResearchHub Process: what happens on ResearchHub, in four drawn steps
 * joined by a dashed track: an idea, proposals, peer review, funding. `stack`
 * keeps them one under another, for the narrow column over Activity; `row` lays
 * them across under the prompt from 768px up (one under another on phones).
 * They rise in one after another, once.
 */
export function HomeHowItWorks({
  layout,
  className,
}: {
  readonly layout: 'row' | 'stack';
  readonly className?: string;
}) {
  const row = layout === 'row';
  const headingId = `home-how-${layout}`;

  return (
    <section aria-labelledby={headingId} className={className}>
      <h2 id={headingId} className={HOME_COLUMN_LABEL}>
        {HOME_STEPS_TITLE}
      </h2>
      <ol className={cn('mt-4 grid grid-cols-1 gap-4', row && 'tablet:!grid-cols-4 tablet:!gap-6')}>
        {HOME_STEPS.map(({ id, title, text }, i) => {
          const Art = STEP_ART[id];
          const hasNext = i < HOME_STEPS.length - 1;
          return (
            <li
              key={id}
              style={{ animationDelay: `${i * 90}ms` }}
              className={cn(
                'relative flex animate-rise-in items-start gap-3.5 motion-reduce:animate-none',
                row && 'tablet:!flex-col tablet:!gap-3'
              )}
            >
              {hasNext && (
                <span
                  aria-hidden
                  className={cn(
                    'absolute -bottom-3 left-[27px] top-[61px] border-l-2 border-dashed border-gray-200',
                    row && 'tablet:!hidden'
                  )}
                />
              )}
              {hasNext && row && (
                <span
                  aria-hidden
                  className="absolute -right-3.5 left-[74px] top-[25px] hidden h-3.5 items-center tablet:!flex"
                >
                  <span className="flex-1 border-t-2 border-dashed border-gray-200" />
                  <ChevronRight className="-ml-1 h-3.5 w-3.5 text-gray-300" />
                </span>
              )}
              <span
                aria-hidden
                className={cn(PLATE, row && 'tablet:!h-16 tablet:!w-16 tablet:!p-2.5')}
              >
                <Art />
              </span>
              <div className={cn('min-w-0 pt-1', row && 'tablet:!pt-0')}>
                <h3
                  className={cn(
                    'font-serif text-[16px] font-medium leading-tight text-gray-900',
                    row && 'tablet:!text-[18px]'
                  )}
                >
                  <span
                    aria-hidden
                    className="mr-1.5 font-sans text-[12px] font-semibold tabular-nums text-primary-600"
                  >
                    {i + 1}
                  </span>
                  {title}
                </h3>
                <p className="mt-1 text-pretty text-[13.5px] leading-[1.45] text-gray-500">
                  {text}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
