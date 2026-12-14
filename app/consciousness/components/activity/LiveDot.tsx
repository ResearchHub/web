import { cn } from '@/utils/styles';

/** A pulsing dot: things are happening here now. */
export function LiveDot({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('relative flex h-2.5 w-2.5 shrink-0', className)}>
      <span className="o-live-ring absolute inset-0 rounded-full bg-[var(--o-open)]" />
      <span className="relative h-full w-full rounded-full bg-[var(--o-open)]" />
    </span>
  );
}
