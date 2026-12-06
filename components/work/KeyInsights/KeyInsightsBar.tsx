import type { CSSProperties } from 'react';
import type { KeyInsightItem, KeyInsightItemType } from '@/types/aiPeerReview';

/** Solid and pale tones for each kind; in-review segments stripe the two. */
const TONES: Record<KeyInsightItemType, { solid: string; pale: string }> = {
  strength: { solid: '#0d9488', pale: '#99f6e4' }, // teal-600, teal-200
  weakness: { solid: '#f59e0b', pale: '#fde68a' }, // amber-500, amber-200
};

export function stripes(solid: string, pale: string): string {
  return `repeating-linear-gradient(135deg, ${solid} 0 4px, ${pale} 4px 8px)`;
}

/** The striped swatch beside "N in review", in the weaknesses' tone. */
export const IN_REVIEW_SWATCH = stripes(TONES.weakness.solid, TONES.weakness.pale);

function segmentStyle(item: KeyInsightItem): CSSProperties {
  const tone = TONES[item.itemType];
  return {
    background: item.state === 'in_review' ? stripes(tone.solid, tone.pale) : tone.solid,
  };
}

interface KeyInsightsBarProps {
  strengths: KeyInsightItem[];
  inReview: KeyInsightItem[];
  weaknesses: KeyInsightItem[];
  /** What the bar shows, for screen readers. */
  label: string;
}

function Segments({ items }: { items: KeyInsightItem[] }) {
  return items.map((item) => (
    <span
      key={item.id}
      data-state={item.state}
      className="flex-1 rounded-[3px]"
      style={segmentStyle(item)}
    />
  ));
}

/**
 * The balance of the scientific points: one segment per point, strengths
 * first, then those with reviewers (striped, strengths before weaknesses),
 * then weaknesses, with a gap between groups. So the colours run solid teal,
 * striped teal, striped amber, solid amber.
 */
export function KeyInsightsBar({ strengths, inReview, weaknesses, label }: KeyInsightsBarProps) {
  const groups = [strengths, inReview, weaknesses].filter((g) => g.length > 0);
  return (
    <div role="img" aria-label={label} className="flex h-2.5 gap-[3px]">
      {groups.map((group, i) => (
        <span key={i} className="contents">
          {i > 0 && <span className="w-1.5 shrink-0" />}
          <Segments items={group} />
        </span>
      ))}
    </div>
  );
}
