import Link from 'next/link';
import { cn } from '@/utils/styles';
import { SEVEN, SEVEN_IDS, type SevenId } from '../art/seven';

/**
 * Design review only (`/knots?seven=<id>`): steps the seven explanations
 * through their candidate figures, in place, and says what each one does.
 */
export function SevenSwitcher({ current }: { current: SevenId }) {
  return (
    <nav
      aria-label="Options for the seven explanations figure"
      className="mt-10 rounded-[14px] border border-dashed border-[color:var(--k-line-2)] p-3 tablet:mt-12"
    >
      <div className="flex flex-wrap items-center gap-1 text-[12.5px]">
        <span className="k-mono mr-2 text-[10px] text-[var(--k-mute)]">Design review</span>
        {SEVEN_IDS.map((id) => (
          <Link
            key={id}
            href={`/knots?seven=${id}#explanations`}
            scroll={false}
            aria-current={id === current ? 'true' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 transition-colors',
              id === current
                ? 'bg-[var(--k-text)] font-semibold text-[var(--k-night)]'
                : 'text-[var(--k-soft)] hover:bg-[rgb(var(--k-text-rgb)/0.1)] hover:text-[var(--k-text)]'
            )}
          >
            <span className="font-[family-name:var(--k-mono)] text-[11px]">{SEVEN[id].letter}</span>
            {SEVEN[id].name}
          </Link>
        ))}
      </div>
      <p className="mt-2 px-1 text-[13px] leading-[1.5] text-[var(--k-mute)]">
        <span className="text-[var(--k-soft)]">{SEVEN[current].letter}.</span> {SEVEN[current].idea}
      </p>
    </nav>
  );
}
