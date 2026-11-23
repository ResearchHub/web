import Link from 'next/link';
import { ArrowDown, FlaskConical, HandCoins, type LucideIcon } from 'lucide-react';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { cn } from '@/utils/styles';
import { HOME_SCIENTIST_STEPS, HOME_STEPS } from '../homeCopy';
import { HOME_COLUMN_LABEL } from '../homeLayout';
import type { Face } from './openFundingTotals';

interface Audience {
  readonly name: string;
  readonly icon: LucideIcon;
  /** Icon colour on its own. */
  readonly ink: string;
  /** Icon tile: tint and colour. */
  readonly tile: string;
  readonly steps: readonly { readonly title: string; readonly text: string }[];
}

/** The two sides ResearchHub brings together, each with its colour and its steps. */
export const AUDIENCES = {
  funders: {
    name: 'Funders',
    icon: HandCoins,
    ink: 'text-primary-600',
    tile: 'bg-primary-50 text-primary-600',
    steps: HOME_STEPS,
  },
  scientists: {
    name: 'Scientists',
    icon: FlaskConical,
    ink: 'text-emerald-600',
    tile: 'bg-emerald-50 text-emerald-700',
    steps: HOME_SCIENTIST_STEPS,
  },
} as const satisfies Record<string, Audience>;

export const HERO_TITLE =
  'text-balance font-serif text-[30px] font-medium leading-[1.08] tracking-tight text-gray-900 tablet:!text-[42px]';
export const HERO_LEDE =
  'mt-2 max-w-[640px] text-balance text-[14.5px] text-gray-500 tablet:!text-[15.5px]';

/** "Funders + Scientists", in a pill above the headline. */
export function AudienceEyebrow({ className }: { readonly className?: string }) {
  const { funders, scientists } = AUDIENCES;
  return (
    <p
      className={cn(
        'mb-3 inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white py-1 pl-2 pr-2.5 text-[12.5px] font-medium text-gray-600',
        className
      )}
    >
      <funders.icon className={cn('h-3.5 w-3.5', funders.ink)} aria-hidden />
      {funders.name}
      <span aria-hidden className="text-gray-300">
        +
      </span>
      <scientists.icon className={cn('h-3.5 w-3.5', scientists.ink)} aria-hidden />
      {scientists.name}
    </p>
  );
}

export function AudienceTile({
  audience,
  className,
}: {
  readonly audience: Audience;
  readonly className?: string;
}) {
  return (
    <span
      className={cn(
        'grid h-9 w-9 shrink-0 place-items-center rounded-[10px]',
        audience.tile,
        className
      )}
    >
      <audience.icon className="h-[18px] w-[18px]" aria-hidden />
    </span>
  );
}

/** How it works, once for each side: side by side under the prompt, stacked beside it from 1024px. */
export function AudienceSteps() {
  return (
    <div className="min-w-0">
      <p aria-hidden className={cn('mb-3 hidden lg:!block', HOME_COLUMN_LABEL)}>
        How it works
      </p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 lg:!grid-cols-1">
        {Object.values(AUDIENCES).map((audience) => (
          <section
            key={audience.name}
            aria-label={`How it works for ${audience.name.toLowerCase()}`}
          >
            <p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-gray-900">
              <audience.icon className={cn('h-4 w-4', audience.ink)} aria-hidden />
              {audience.name}
            </p>
            <ol className="space-y-2 border-l border-gray-200 pl-3">
              {audience.steps.map((step) => (
                <li key={step.title} className="leading-snug">
                  <span className="block text-[13px] font-medium text-gray-900">{step.title}</span>
                  <span className="hidden text-[12.5px] text-gray-500 tablet:!block">
                    {step.text}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

export function Faces({ faces }: { readonly faces: readonly Face[] }) {
  return (
    <AvatarStack
      items={faces.map((face) => ({ ...face }))}
      size="xs"
      maxItems={faces.length}
      spacing={-8}
      showLabel={false}
      disableTooltip
    />
  );
}

/** The scientist's way in, as one quiet line: down to the open funding. */
export function ScientistLink({ className }: { readonly className?: string }) {
  return (
    <p className={cn('text-[13.5px] text-gray-500', className)}>
      Scientist?{' '}
      <Link
        href="#open"
        className="inline-flex items-center gap-0.5 font-medium text-primary-600 hover:underline"
      >
        See open funding
        <ArrowDown className="h-3.5 w-3.5" aria-hidden />
      </Link>
    </p>
  );
}
