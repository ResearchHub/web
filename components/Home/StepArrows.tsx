import Link from 'next/link';
import { cn } from '@/utils/styles';

export interface ArrowStep {
  readonly key: string;
  readonly title: string;
  /** The title where an arrow is narrow, as on a phone; without one, the title wraps there. */
  readonly short?: string;
  readonly text: string;
  /** The step's page, which its whole arrow then opens. */
  readonly href?: string;
}

/**
 * Where an arrow has room for its text: across a tablet, and beside the
 * headline from 1280px. Between the two, and on phones, it shows its name alone.
 */
const ROOMY_LINE = 'hidden tablet:inline lg:!hidden xl:!inline';
const ROOMY_BLOCK = 'hidden tablet:block lg:!hidden xl:!block';
const TIGHT_LINE = 'tablet:hidden lg:!inline xl:!hidden';

/** The first arrow has a flat back; each one after is notched to take the point before it. */
const FIRST =
  'pl-3 [clip-path:polygon(0_0,calc(100%-14px)_0,100%_50%,calc(100%-14px)_100%,0_100%)] tablet:!pl-5 tablet:![clip-path:polygon(0_0,calc(100%-20px)_0,100%_50%,calc(100%-20px)_100%,0_100%)]';
const NEXT =
  '-ml-2.5 pl-6 [clip-path:polygon(0_0,calc(100%-14px)_0,100%_50%,calc(100%-14px)_100%,0_100%,14px_50%)] tablet:!-ml-3.5 tablet:!pl-9 tablet:![clip-path:polygon(0_0,calc(100%-20px)_0,100%_50%,calc(100%-20px)_100%,0_100%,20px_50%)]';

const COLUMNS: Record<number, string> = { 3: 'grid-cols-3', 4: 'grid-cols-4' };

/** A step's name, in its short form where the arrow is narrow. */
function StepName({ step }: { readonly step: ArrowStep }) {
  if (!step.short) return step.title;
  return (
    <>
      <span className={TIGHT_LINE}>{step.short}</span>
      <span className={ROOMY_LINE}>{step.title}</span>
    </>
  );
}

/**
 * Three or four steps as arrows in a row, each pointing at the next, for the
 * top of a page's SplitHero: the step the page is about in full blue, the
 * others in one gray.
 */
export function StepArrows({
  label,
  steps,
  current,
}: {
  readonly label: string;
  readonly steps: readonly ArrowStep[];
  /** The blue step's key. */
  readonly current: string;
}) {
  return (
    <ol aria-label={label} className={cn('grid text-navy', COLUMNS[steps.length])}>
      {steps.map((step, index) => (
        <li
          key={step.key}
          className={cn(
            'relative flex min-h-[48px] flex-col justify-center py-2 pr-3 tablet:!min-h-[76px] tablet:!pr-5 lg:!min-h-[52px] xl:!min-h-[76px]',
            index === 0 ? FIRST : NEXT,
            step.key === current ? 'bg-primary-500 text-white' : 'bg-gray-100',
            step.href && 'transition-colors hover:bg-gray-200'
          )}
        >
          <p
            className={cn(
              'text-[12.5px] font-semibold !leading-[1.25] tablet:!text-[16px] tablet:!tracking-[-0.02em]',
              step.short && 'whitespace-nowrap'
            )}
          >
            {step.href ? (
              // Stretched over the arrow, whose shape clips it.
              <Link
                href={step.href}
                className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline"
              >
                <StepName step={step} />
              </Link>
            ) : (
              <StepName step={step} />
            )}
          </p>
          <p
            className={cn(
              ROOMY_BLOCK,
              'mt-0.5 text-balance text-[13px] leading-[1.3]',
              step.key === current ? 'text-white/85' : 'text-navy/60'
            )}
          >
            {step.text}
          </p>
        </li>
      ))}
    </ol>
  );
}
