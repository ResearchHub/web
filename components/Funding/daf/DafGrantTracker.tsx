'use client';

import { useState } from 'react';
import { Check, ChevronDown, Send } from 'lucide-react';
import { cn } from '@/utils/styles';
import type { DafPledge } from '@/types/dafPledge';
import { formatCents } from './formatCents';
import { getDafProvider } from './dafProviders';
import { DafGrantDetails } from './DafGrantSteps';

type StepState = 'done' | 'now' | 'next';

function formatDay(date: string | null): string | null {
  if (!date) return null;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Where a DAF grant is, from the donor's recommendation to the proposal's
 * total: recommended, approved by the provider, received by Endaoment, added.
 * We only learn of the last two, so the provider's approval stays current
 * until the grant arrives.
 */
export function DafGrantTracker({ pledge }: { pledge: DafPledge }) {
  const [showDetails, setShowDetails] = useState(false);
  const provider = getDafProvider(pledge.provider);
  const isReceived = pledge.status === 'RECEIVED';

  const steps: { title: string; note: string; state: StepState }[] = [
    {
      title: `You recommended ${formatCents(pledge.grantAmountCents)}`,
      note: [pledge.providerLabel, formatDay(pledge.confirmedDate)].filter(Boolean).join(' · '),
      state: 'done',
    },
    {
      title: `${provider.id === 'OTHER' ? 'Your provider' : provider.shortName} approves the grant`,
      note: 'Usually 2–10 business days',
      state: isReceived ? 'done' : 'now',
    },
    {
      title: 'Endaoment receives it',
      note: `For the ${pledge.fundName}`,
      state: isReceived ? 'done' : 'next',
    },
    {
      title: 'Added to this proposal',
      note: 'Counted in the total everyone sees',
      state: isReceived ? 'done' : 'next',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50">
          <Send className="h-6 w-6 text-primary-600" aria-hidden="true" />
        </span>
        <h2 className="text-xl font-semibold text-gray-900">
          {isReceived
            ? `Your ${formatCents(pledge.amountCents)} was added`
            : `Your ${formatCents(pledge.amountCents)} is on its way`}
        </h2>
        <p className="text-sm leading-relaxed text-gray-600">
          {isReceived
            ? 'Endaoment received your grant. It now counts toward this proposal for everyone.'
            : "Only you can see it for now. Once Endaoment receives it, it's added to the proposal for everyone."}{' '}
          Ref {pledge.referenceCode}.
        </p>
      </div>

      <ol className="flex flex-col">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-3.5">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'flex h-6 w-6 flex-none items-center justify-center rounded-full',
                  step.state === 'done' && 'bg-primary-600',
                  step.state === 'now' && 'border-[6px] border-primary-600 bg-white',
                  step.state === 'next' && 'border-2 border-gray-300 bg-white'
                )}
              >
                {step.state === 'done' && (
                  <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} aria-hidden="true" />
                )}
              </span>
              {i < steps.length - 1 && <span className="min-h-[26px] w-0.5 flex-1 bg-gray-200" />}
            </div>
            <div className="flex flex-col gap-0.5 pb-[18px]">
              <span
                className={cn(
                  'text-sm',
                  step.state === 'next'
                    ? 'font-medium text-gray-600'
                    : 'font-semibold text-gray-900'
                )}
              >
                {step.title}
              </span>
              <span className="text-[13px] text-gray-600">{step.note}</span>
            </div>
          </li>
        ))}
      </ol>

      {!isReceived && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-expanded={showDetails}
            onClick={() => setShowDetails((shown) => !shown)}
            className="flex items-center justify-between rounded-xl border border-gray-200 px-3.5 py-3 text-sm text-gray-900 hover:bg-gray-50"
          >
            <span>Grant details · ref {pledge.referenceCode}</span>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-gray-500 transition-transform',
                showDetails && 'rotate-180'
              )}
              aria-hidden="true"
            />
          </button>
          {showDetails && <DafGrantDetails pledge={pledge} />}
        </div>
      )}
    </div>
  );
}
