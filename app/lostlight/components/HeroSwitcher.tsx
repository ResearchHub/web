import Link from 'next/link';
import { cn } from '@/utils/styles';
import { HEROES, HERO_IDS, type HeroId } from '../art/heroes';

/**
 * Design review only (`/lostlight?design=1`): steps the page through the
 * hero's candidate figures, and links to the sheet that shows them side by
 * side.
 */
export function HeroSwitcher({ current }: { current: HeroId }) {
  return (
    <nav
      aria-label="Hero options"
      className="ll-night fixed bottom-24 left-1/2 z-50 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border border-[color:var(--ll-line-2)] !bg-[rgb(var(--ll-ground-rgb)/0.88)] p-1 text-[12.5px] shadow-[0_14px_40px_-14px_rgb(0_0_0/0.9)] backdrop-blur-xl"
    >
      {HERO_IDS.map((id) => (
        <Link
          key={id}
          href={`/lostlight?design=1&hero=${id}`}
          scroll={false}
          aria-current={id === current ? 'true' : undefined}
          className={cn(
            'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 transition-colors',
            id === current
              ? 'bg-[var(--ll-text)] font-semibold text-[var(--ll-ground)]'
              : 'text-[var(--ll-soft)] hover:bg-[rgb(var(--ll-text-rgb)/0.1)] hover:text-[var(--ll-text)]'
          )}
        >
          <span className="ll-label text-[11px]">{HEROES[id].letter}</span>
          {HEROES[id].name}
        </Link>
      ))}
      <Link
        href="/lostlight/heroes"
        className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[var(--ll-accent)] hover:bg-[rgb(var(--ll-text-rgb)/0.1)]"
      >
        All side by side
      </Link>
    </nav>
  );
}
