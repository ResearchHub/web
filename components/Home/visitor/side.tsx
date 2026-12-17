'use client';

import { createContext, useContext } from 'react';
import type { RfpKind, Side } from './content';
import type { FeedEntry } from '@/types/feed';
import type { RealRfp } from './examples';

/** The classes for one side's colour: blue for funders, green for scientists, as in the workspace. */
export interface Tone {
  /** The square. */
  readonly fill: string;
  readonly fillHover: string;
  /** The square's pale parts: the field, the scientists' half of the review. */
  readonly pale: string;
  /** Words on the pale parts. */
  readonly onPale: string;
  /** Words in the colour, on white. */
  readonly ink: string;
  /** An example in the prompt, on the colour. */
  readonly faint: string;
  readonly border: string;
  /** A line drawn in the colour. */
  readonly stroke: string;
  readonly ring: string;
  /** A white button on the colour. */
  readonly plain: string;
}

export const TONES: Record<Side, Tone> = {
  fund: {
    fill: 'bg-primary-500',
    fillHover: 'hover:bg-primary-600',
    pale: 'bg-primary-100',
    onPale: 'text-primary-700',
    ink: 'text-primary-600',
    faint: 'text-primary-200',
    border: 'border-primary-500',
    stroke: 'stroke-primary-500',
    ring: 'focus-visible:ring-primary-300',
    plain:
      'rounded-none bg-white text-primary-600 hover:bg-primary-50 focus-visible:ring-white focus-visible:ring-offset-primary-500',
  },
  need_funding: {
    fill: 'bg-emerald-600',
    fillHover: 'hover:bg-emerald-700',
    pale: 'bg-emerald-100',
    onPale: 'text-emerald-800',
    ink: 'text-emerald-700',
    faint: 'text-emerald-200',
    border: 'border-emerald-600',
    stroke: 'stroke-emerald-600',
    ring: 'focus-visible:ring-emerald-300',
    plain:
      'rounded-none bg-white text-emerald-700 hover:bg-emerald-50 focus-visible:ring-white focus-visible:ring-offset-emerald-600',
  },
};

export interface Visitor {
  /** Who the page speaks to: a funder or a scientist. */
  readonly side: Side;
  readonly tone: Tone;
  /** The real RFP the steps follow. */
  readonly rfp: RealRfp;
  /** The kind of RFP a funder picked on the Plan step. */
  readonly kind: RfpKind;
  /** The RFPs open now, from the live feed: a scientist's other matches. */
  readonly open: readonly FeedEntry[];
}

export const VisitorContext = createContext<Visitor | null>(null);

export function useVisitor(): Visitor {
  const visitor = useContext(VisitorContext);
  if (!visitor) throw new Error('useVisitor must be used within VisitorHome');
  return visitor;
}
