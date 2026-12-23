'use client';

import { FC, useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { CountBadge } from '@/components/ui/CountBadge';
import { AiPeerReviewVerdictBadge } from '@/components/work/AiPeerReviewCard/AiPeerReviewVerdictBadge';
import { hasInsightsTab } from '@/components/work/lib/insightsTab';
import type { KeyInsightItem, KeyInsightItemType, ProposalReview } from '@/types/aiPeerReview';
import { cn } from '@/utils/styles';

interface AiPeerReviewSectionProps {
  aiPeerReview: ProposalReview | null | undefined;
  className?: string;
}

/**
 * The AI's read of the proposal, as the AI insights tab: the verdict and
 * summary, the facts (how long it runs, what it tests), then every strength
 * and concern with what it said about each.
 */
export const AiPeerReviewSection: FC<AiPeerReviewSectionProps> = ({ aiPeerReview, className }) => {
  const { keyInsight, overallRating } = aiPeerReview ?? {};

  const { strengths, weaknesses } = useMemo(() => {
    const items = keyInsight?.items ?? [];
    const byOrder = (a: KeyInsightItem, b: KeyInsightItem) => a.order - b.order || a.id - b.id;
    return {
      strengths: items.filter((i) => i.itemType === 'strength').sort(byOrder),
      weaknesses: items.filter((i) => i.itemType === 'weakness').sort(byOrder),
    };
  }, [keyInsight]);

  if (!keyInsight || !hasInsightsTab(aiPeerReview)) return null;

  const tldr = keyInsight.tldr ?? '';
  const { facts } = keyInsight;

  return (
    <section aria-label="Insights" className={className}>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[13px] font-medium text-gray-500">Written by AI</p>
        <BetaChip />
        <span className="ml-auto">
          <AiPeerReviewVerdictBadge rating={overallRating ?? null} />
        </span>
      </div>
      {tldr && <p className="mt-3 text-[16px] leading-7 text-gray-900">{tldr}</p>}
      {facts.length > 0 && (
        <dl className="mt-5 divide-y divide-gray-100 border-y border-gray-200 text-[14px] leading-5">
          {facts.map((fact) => (
            <div key={fact.label} className="flex gap-4 py-2.5">
              <dt className="w-20 shrink-0 text-gray-500">{fact.label}</dt>
              <dd className="min-w-0 text-gray-900">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-6 grid gap-x-10 gap-y-8 tablet:grid-cols-2">
        <InsightList heading="Strengths" items={strengths} />
        <InsightList heading="Concerns" items={weaknesses} />
      </div>
    </section>
  );
};

/** That the insights are an early feature, as a muted chip beside their title. */
function BetaChip() {
  return (
    <span className="inline-flex items-center rounded-md bg-gray-100 px-1.5 text-xs font-medium leading-5 text-gray-500">
      Beta
    </span>
  );
}

function InsightIcon({
  kind,
  size,
  className,
}: {
  kind: KeyInsightItemType;
  size: number;
  className?: string;
}) {
  const isStrength = kind === 'strength';
  const Icon = isStrength ? ArrowUpRight : ArrowDownRight;
  return (
    <Icon
      role="img"
      aria-label={isStrength ? 'Strength' : 'Concern'}
      size={size}
      className={cn('shrink-0', isStrength ? 'text-green-600' : 'text-red-600', className)}
    />
  );
}

/** One kind of insight, each with what the AI said about it. */
function InsightList({ heading, items }: { heading: string; items: KeyInsightItem[] }) {
  if (items.length === 0) return null;

  return (
    <section>
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
        {heading}
        <CountBadge count={items.length} />
      </h3>
      <ul className="mt-3 space-y-4">
        {items.map((item) => {
          const label = item.label.trim();
          const description = item.description !== item.label ? item.description : '';
          return (
            <li key={`${item.itemType}-${item.id}`} className="flex items-start gap-2">
              <InsightIcon kind={item.itemType} size={16} className="mt-1" />
              <div className="min-w-0 text-sm leading-6">
                {label && <p className="font-semibold text-gray-900">{label}</p>}
                {description && (
                  <p className={label ? 'text-gray-700' : 'text-gray-900'}>{description}</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
