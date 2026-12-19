'use client';

import { useEffect, useRef } from 'react';
import { Plus } from 'lucide-react';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { cn } from '@/utils/styles';
import { LiveDot } from './activity/LiveDot';
import type { Face } from './RfpTabsContext';
import { rfpTabIds, rfpTabLabel, type RfpTabId, type RfpTabsConfig } from './tabs';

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
      ringColorClass="ring-[var(--rt-ground)]"
      extraCountClassName="bg-[var(--rt-panel)]"
      extraCountLabelClassName="text-[var(--rt-soft)]"
    />
  );
}

/** The tabs that show the people behind them; The call does not (Kobe, 2026-12-15). */
type PeopleTab = 'discussion' | 'proposals';
const hasPeople = (id: RfpTabId): id is PeopleTab => id === 'discussion' || id === 'proposals';

/**
 * The page's tabs: plain words, the open one underlined; the discussion and
 * the proposals show the people behind them. They fill the bar and overlap
 * its border by a pixel, so the open one's line lies on that border.
 */
export function TabLinks({
  config,
  tab,
  hrefFor,
  counts,
  faces,
}: {
  config: RfpTabsConfig;
  tab: RfpTabId;
  hrefFor: (id: RfpTabId) => string;
  /** The discussion (null until its tab has loaded it) and the proposals. */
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
      {rfpTabIds(config).map((id) => (
        <a
          key={id}
          href={hrefFor(id)}
          aria-current={tab === id ? 'page' : undefined}
          className={cn(
            id === 'activity' && 'tablet:hidden',
            'flex h-[65px] shrink-0 items-center gap-1.5 border-b-[3px] border-t-[3px] border-t-transparent text-[14px] font-semibold transition-colors tablet:h-[69px] tablet:gap-3 tablet:text-[18px]',
            tab === id
              ? 'border-b-[var(--rt-text)] text-[var(--rt-text)]'
              : 'border-b-transparent text-[var(--rt-soft)] hover:text-[var(--rt-text)]'
          )}
        >
          {rfpTabLabel(config, id)}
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
