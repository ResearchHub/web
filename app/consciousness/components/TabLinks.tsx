'use client';

import { useEffect, useRef } from 'react';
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
function People({ faces, total, small }: { faces: Face[]; total: number; small?: boolean }) {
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
      size={small ? 20 : 28}
      maxItems={small ? 2 : 3}
      spacing={small ? -8 : -9}
      totalItemsCount={Math.max(total, faces.length)}
      showExtraCount={!small}
      showLabel={false}
      disableTooltip
      ringColorClass="ring-[var(--o-ink)]"
      extraCountClassName="bg-[var(--o-ink2)]"
      extraCountLabelClassName="text-[var(--o-soft)]"
    />
  );
}

/** The tabs that show the people behind them; The call does not (Kobe, 2026-12-15). */
type PeopleTab = 'theories' | 'proposals';
const hasPeople = (id: TabId): id is PeopleTab => id === 'theories' || id === 'proposals';

/**
 * The page's tabs: plain words, the open one underlined; Theories and
 * Proposals show the people behind them. They fill the bar and overlap its border by a pixel, so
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
  /** Theories (null until that tab has loaded) and proposals. */
  counts: Record<PeopleTab, number | null>;
  faces: Record<PeopleTab, Face[]>;
}) {
  // On phones the row scrolls sideways; the open tab always shows in full.
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current;
    const open = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el || !open) return;
    const left = open.offsetLeft - el.offsetLeft;
    if (left < el.scrollLeft || left + open.offsetWidth > el.scrollLeft + el.clientWidth) {
      el.scrollTo({ left: left - 20, behavior: 'smooth' });
    }
  }, [tab]);

  return (
    <div
      ref={row}
      className="-mb-px flex min-w-0 flex-1 gap-5 overflow-x-auto min-[380px]:gap-6 [scrollbar-width:none] tablet:gap-10"
    >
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
          {id === 'activity' && <LiveDot className="h-1.5 w-1.5" />}
          {hasPeople(id) && (
            <>
              {/* Padded so the row, which scrolls sideways, doesn't clip the faces' rings. */}
              <span aria-hidden className="flex py-0.5 pr-0.5 tablet:hidden">
                <People faces={faces[id]} total={counts[id] ?? 0} small />
              </span>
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
