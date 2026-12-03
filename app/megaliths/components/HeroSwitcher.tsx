import Link from 'next/link';
import { cn } from '@/utils/styles';
import { HEROES, HERO_IDS, type HeroId } from '../art/heroes';

/**
 * Design review only (`/megaliths?hero=<id>`): steps the page through the
 * hero's candidate figures, and links to the sheet that shows them side by
 * side.
 */
export function HeroSwitcher({ current }: { current: HeroId }) {
  return (
    <nav
      aria-label="Hero options"
      className="fixed left-1/2 top-3 z-50 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border border-[color:var(--mg-line-2)] bg-[rgb(var(--mg-ground-rgb)/0.86)] p-1 text-[12.5px] shadow-[0_14px_40px_-16px_rgb(0_0_0/0.5)] backdrop-blur-xl"
    >
      {HERO_IDS.map((id) => (
        <Link
          key={id}
          href={`/megaliths?hero=${id}`}
          scroll={false}
          aria-current={id === current ? 'true' : undefined}
          className={cn(
            'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 transition-colors',
            id === current
              ? 'bg-[var(--mg-text)] font-semibold text-[var(--mg-ground)]'
              : 'text-[var(--mg-soft)] hover:bg-[rgb(var(--mg-text-rgb)/0.1)] hover:text-[var(--mg-text)]'
          )}
        >
          <span className="font-[family-name:var(--mg-label)] text-[11px]">
            {HEROES[id].letter}
          </span>
          {HEROES[id].name}
        </Link>
      ))}
      <Link
        href="/megaliths/heroes"
        className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[var(--mg-accent)] hover:bg-[rgb(var(--mg-text-rgb)/0.1)]"
      >
        All side by side
      </Link>
    </nav>
  );
}
