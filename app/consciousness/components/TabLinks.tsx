'use client';

import { Plus } from 'lucide-react';
import { LiveDot } from './activity/LiveDot';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { cn } from '@/utils/styles';
import { TAB_IDS, TAB_LABELS, type TabId } from '../tabs';

export interface Face {
  name: string;
  avatarUrl: string | null;
}

/** The people behind a tab, and how many there are; with nobody yet, an open place for the first. */
function People({ faces, total }: { faces: Face[]; total: number }) {
  if (faces.length === 0) {
    return (
      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-dashed border-current tablet:h-7 tablet:w-7">
        <Plus className="h-3 w-3 tablet:h-4 tablet:w-4" strokeWidth={2.2} />
      </span>
    );
  }
  return (
    <AvatarStack
      items={faces.map((f) => ({ src: f.avatarUrl ?? '', alt: f.name }))}
      size={28}
      maxItems={3}
      spacing={-9}
      totalItemsCount={Math.max(total, faces.length)}
      showExtraCount
      showLabel={false}
      disableTooltip
      ringColorClass="ring-[var(--o-ink)]"
      extraCountClassName="bg-[var(--o-ink2)]"
      extraCountLabelClassName="text-[var(--o-soft)]"
    />
  );
}

/**
 * The page's tabs: plain words, the open one underlined, each with the
 * people behind it. They fill the bar and overlap its border by a pixel, so
 * the open one's line lies on that border.
 */
export function TabLinks({
  tab,
  hrefFor,
  counts,
  faces,
}: {
  tab: TabId;
  hrefFor: (id: TabId) => string;
  /** Backers, theories (null until that tab has loaded) and proposals. */
  counts: Record<Exclude<TabId, 'activity'>, number | null>;
  faces: Record<Exclude<TabId, 'activity'>, Face[]>;
}) {
  return (
    <div className="-mb-px flex min-w-0 flex-1 gap-5 overflow-x-auto min-[380px]:gap-6 [scrollbar-width:none] tablet:gap-10">
      {TAB_IDS.map((id) => (
        <a
          key={id}
          href={hrefFor(id)}
          aria-current={tab === id ? 'page' : undefined}
          className={cn(
            id === 'activity' && 'tablet:hidden',
            'flex h-[65px] shrink-0 items-center border-t-[3px] border-t-transparent gap-1.5 border-b-[3px] text-[14px] font-semibold transition-colors tablet:h-[69px] tablet:gap-3 tablet:text-[18px]',
            tab === id
              ? 'border-b-[var(--o-text)] text-[var(--o-text)]'
              : 'border-b-transparent text-[var(--o-soft)] hover:text-[var(--o-text)]'
          )}
        >
          {TAB_LABELS[id]}
          {id === 'activity' ? (
            <LiveDot className="h-1.5 w-1.5" />
          ) : (
            <>
              {/* Phones, with a fourth tab, have room for the words only.
                  Padded so the row doesn't clip the faces' rings. */}
              <span aria-hidden className="hidden py-0.5 pr-0.5 tablet:flex">
                <People faces={faces[id]} total={counts[id] ?? 0} />
              </span>
            </>
          )}
        </a>
      ))}
    </div>
  );
}
