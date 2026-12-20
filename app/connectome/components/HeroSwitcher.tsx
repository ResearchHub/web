'use client';

import Link from 'next/link';
import { cn } from '@/utils/styles';
import { HEROES, HERO_IDS, type HeroId } from '../art/heroes';

/**
 * Design review only (`/connectome?hero=<id>`): steps the page through the
 * hero's candidate figures, including the original dark studies.
 */
export function HeroSwitcher({ current }: { current: HeroId }) {
  return (
    <nav
      aria-label="Hero options"
      className="relative z-50 mx-auto mt-2 flex max-w-[calc(100vw-24px)] items-center gap-1 overflow-x-auto rounded-full border border-[color:var(--cn-line-2)] bg-[rgb(var(--cn-ground-rgb)/0.86)] p-1 text-[12.5px] shadow-[0_14px_40px_-14px_rgb(var(--cn-text-rgb)/0.3)] backdrop-blur-xl tablet:fixed tablet:left-1/2 tablet:top-3 tablet:mt-0 tablet:max-w-[calc(100vw-460px)] tablet:-translate-x-1/2"
    >
      {HERO_IDS.map((id) => (
        <Link
          key={id}
          ref={(link) => {
            if (link && id === current) link.scrollIntoView({ block: 'nearest', inline: 'center' });
          }}
          href={`/connectome?hero=${id}`}
          scroll={false}
          aria-current={id === current ? 'true' : undefined}
          className={cn(
            'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 transition-colors',
            id === current
              ? 'bg-[var(--cn-text)] font-semibold text-[var(--cn-ground)]'
              : 'text-[var(--cn-soft)] hover:bg-[rgb(var(--cn-text-rgb)/0.1)] hover:text-[var(--cn-text)]'
          )}
        >
          <span className="font-[family-name:var(--cn-label)] text-[11px]">
            {HEROES[id].letter}
          </span>
          {HEROES[id].name}
        </Link>
      ))}
    </nav>
  );
}
