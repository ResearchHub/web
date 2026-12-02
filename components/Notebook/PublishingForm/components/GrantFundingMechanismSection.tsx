import { useFormContext } from 'react-hook-form';
import { HandCoins, Lock, Trophy, type LucideIcon } from 'lucide-react';
import type { FundingMechanism } from '@/types/grant';
import { cn } from '@/utils/styles';
import type { SectionProps } from './SectionProps';
import type { PublishingFormData } from '../schema';

/** What the setting decides; shared with the workspace's publish dialog. */
export const GRANT_FUNDING_MECHANISM_HELP =
  'Both take proposals. The difference is when researchers get paid.';

/** The step of an option's timeline where the money moves. */
const PAID_STEP = 'Paid';

const OPTIONS: {
  value: FundingMechanism;
  label: string;
  description: string;
  icon: LucideIcon;
  /** The order things happen in, which is all that sets the two apart. */
  steps: string[];
}[] = [
  {
    value: 'FUNDING',
    label: 'Standard',
    description: 'Pay up front. Pick proposals and fund the work before it starts.',
    icon: HandCoins,
    steps: ['Proposal', PAID_STEP, 'Work'],
  },
  {
    value: 'AWARD',
    label: 'Prize',
    description: 'Pay for results. Researchers compete and you award the best work.',
    icon: Trophy,
    steps: ['Work', 'Results', PAID_STEP],
  },
];

/**
 * Standard or Prize, chosen once when an RFP is opened. A published RFP shows
 * the choice and does not send it again.
 */
export function GrantFundingMechanismSection({ className }: SectionProps) {
  const { watch, setValue } = useFormContext<PublishingFormData>();
  const value = watch('fundingMechanism') ?? 'FUNDING';
  const locked = Boolean(watch('workId'));

  return (
    <div className={cn('px-6 py-3', className)}>
      <h3 className="text-[15px] font-semibold tracking-tight text-gray-900">Funding type</h3>
      <p className="mb-2 text-sm text-gray-500">{GRANT_FUNDING_MECHANISM_HELP}</p>
      <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Funding type">
        {OPTIONS.map((option) => {
          const selected = value === option.value;
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={locked}
              onClick={() =>
                setValue('fundingMechanism', option.value, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              className={cn(
                'flex flex-col rounded-xl border p-3 text-left transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600/40',
                selected
                  ? 'border-primary-600 bg-primary-50'
                  : 'border-gray-200 bg-white hover:border-gray-300',
                locked && 'cursor-default hover:border-gray-200'
              )}
            >
              <span className="flex items-start justify-between gap-2">
                <span
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-lg',
                    selected ? 'bg-navy text-white' : 'bg-gray-100 text-gray-500'
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span
                  className={cn(
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                    selected ? 'border-primary-600 bg-primary-600' : 'border-gray-300 bg-white'
                  )}
                >
                  {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                </span>
              </span>
              <span className="mt-3 block text-sm font-semibold text-gray-900">{option.label}</span>
              <span className="mb-3 mt-0.5 block text-xs font-normal leading-snug text-gray-500">
                {option.description}
              </span>
              <span
                className={cn(
                  'relative mt-auto grid grid-cols-3 border-t pt-3',
                  selected ? 'border-primary-200' : 'border-gray-200'
                )}
              >
                {/* The rail between the first step's dot and the last's. */}
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute inset-x-[16.6%] top-5 h-0.5',
                    selected ? 'bg-primary-200' : 'bg-gray-200'
                  )}
                />
                {option.steps.map((step) => {
                  const isPaid = step === PAID_STEP;
                  return (
                    <span key={step} className="relative flex flex-col items-center gap-1">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'relative flex h-[18px] w-[18px] items-center justify-center rounded-full',
                          isPaid
                            ? 'bg-emerald-700 font-mono text-[11px] font-bold text-white'
                            : 'border-2 border-gray-400 bg-white'
                        )}
                      >
                        {isPaid && selected && (
                          <span className="absolute inset-0 rounded-full bg-emerald-600 opacity-50 motion-safe:animate-ping" />
                        )}
                        {isPaid && <span className="relative">$</span>}
                      </span>
                      <span
                        className={cn(
                          'text-[11px]',
                          isPaid ? 'font-bold text-emerald-800' : 'font-medium text-gray-600'
                        )}
                      >
                        {step}
                      </span>
                    </span>
                  );
                })}
              </span>
            </button>
          );
        })}
      </div>
      {locked ? (
        <p className="mt-2 text-xs text-gray-500">Chosen when this RFP was opened.</p>
      ) : (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
          <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
          Set once. It can&apos;t be changed after the RFP is published.
        </p>
      )}
    </div>
  );
}
