'use client';

import type { ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowDownLeft, faArrowUpRight } from '@fortawesome/pro-light-svg-icons';
import { BaseMenuItem } from '@/components/ui/form/BaseMenu';
import { cn } from '@/utils/styles';
import type { FundingIntent } from './fundingDirection';

export interface FundingDraftOption {
  readonly id: string;
  /** What the user sets out to do, in their words. */
  readonly title: string;
  /** The kind of post it makes, shown as a small tag beside the title. */
  readonly kind: string;
  /** The kind spelled out, for a tag that abbreviates it. */
  readonly kindFull?: string;
  readonly description: string;
  readonly icon: ReactNode;
  /** Which side of the money the option starts: an RFP funds, a proposal needs funding. */
  readonly intent: FundingIntent;
}

/**
 * Each side's colour, as on the homepage hero: blue for money going out (an
 * RFP), green for money coming in (a proposal).
 */
export const SIDE_TILE: Record<FundingIntent, string> = {
  fund: 'bg-primary-50 text-primary-600',
  need_funding: 'bg-emerald-50 text-emerald-700',
};

const TAG: Record<FundingIntent, string> = {
  fund: 'bg-primary-50 text-primary-700',
  need_funding: 'bg-emerald-50 text-emerald-700',
};

/** The two things a user can start drafting: wherever a new draft is offered, these are the choices. */
export const FUNDING_DRAFT_OPTIONS: readonly FundingDraftOption[] = [
  {
    id: 'give-funding',
    title: 'Fund research',
    kind: 'RFP',
    kindFull: 'Request for Proposal',
    description: 'Say what you want studied. Scientists send proposals.',
    icon: <FontAwesomeIcon icon={faArrowUpRight} className="h-[18px] w-[18px]" />,
    intent: 'fund',
  },
  {
    id: 'request-funding',
    title: 'Get funding',
    kind: 'Proposal',
    description: 'Pitch your project to funders, or answer an open RFP.',
    icon: <FontAwesomeIcon icon={faArrowDownLeft} className="h-[18px] w-[18px]" />,
    intent: 'need_funding',
  },
];

/**
 * One option's face: an arrow for which way the money goes, the goal with the
 * kind of post as a tag, and what happens next.
 */
export function FundingDraftOptionContent({ option }: { readonly option: FundingDraftOption }) {
  return (
    <div className="flex w-full items-center gap-3">
      <div className="flex-shrink-0">
        <div
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-lg',
            SIDE_TILE[option.intent]
          )}
        >
          {option.icon}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold tracking-[0.01em] text-gray-900">
            {option.title}
          </span>
          <span
            title={option.kindFull}
            className={cn(
              'rounded-[6px] px-1.5 py-px text-[11px] font-medium leading-4',
              TAG[option.intent]
            )}
          >
            {option.kind}
          </span>
        </div>
        <div className="text-balance text-xs text-gray-600">{option.description}</div>
      </div>
    </div>
  );
}

/** The options as items of a `BaseMenu`. */
export function FundingDraftMenuItems({
  onSelect,
}: {
  readonly onSelect: (option: FundingDraftOption) => void;
}) {
  return (
    <div className="space-y-1">
      {FUNDING_DRAFT_OPTIONS.map((option) => (
        <BaseMenuItem
          key={option.id}
          onClick={() => onSelect(option)}
          className="group w-full cursor-pointer rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-gray-100 focus:bg-gray-100"
        >
          <FundingDraftOptionContent option={option} />
        </BaseMenuItem>
      ))}
    </div>
  );
}
