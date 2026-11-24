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
  weaknesses: KeyInsightItem[];
  /** What the bar shows, for screen readers. */
  label: string;
}

/**
 * The balance of strengths to weaknesses: one segment per insight, strengths
 * first, a gap, then weaknesses. Segments still with reviewers are striped.
 */
export function KeyInsightsBar({ strengths, weaknesses, label }: KeyInsightsBarProps) {
  return (
    <div role="img" aria-label={label} className="flex h-2.5 gap-[3px]">
      {strengths.map((item) => (
        <span
          key={item.id}
          data-state={item.state}
          className="flex-1 rounded-[3px]"
          style={segmentStyle(item)}
        />
      ))}
      {strengths.length > 0 && weaknesses.length > 0 && <span className="w-1.5 shrink-0" />}
      {weaknesses.map((item) => (
        <span
          key={item.id}
          data-state={item.state}
          className="flex-1 rounded-[3px]"
          style={segmentStyle(item)}
        />
      ))}
    </div>
  );
}
